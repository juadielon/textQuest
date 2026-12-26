import './style.css';
import { renderStartScreen } from './start-screen';
import { renderPlayScreen } from './play-screen';
import {
  buildSaveForm,
  recordPlayed,
  renderSavesScreen,
  type StoredSave,
} from './saves-screen';
import { createSaveStore, type StorageLike } from './saves';
import { solutionModeEnabled } from './solution';
import { storyCatalogue, type PrivateStory } from './story-catalogue';

const app = document.querySelector<HTMLElement>('#app');

const browserStorage: StorageLike = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: (key) => localStorage.removeItem(key),
  key: (index) => localStorage.key(index),
  get length() {
    return localStorage.length;
  },
};

if (app) {
  const store = createSaveStore(browserStorage);
  let refreshSaves: (() => void) | undefined;
  const trackingStatus = document.createElement('p');
  trackingStatus.id = 'play-tracking-status';
  trackingStatus.className = 'app-message';
  trackingStatus.setAttribute('role', 'status');
  const trackingWarnings = new Map<string, string>();
  const deletedSaveWarning = 'This save was deleted in another tab. Last played was not recorded; save this adventure again to keep your current progress.';
  const showTrackingWarnings = (): void => {
    trackingStatus.textContent = [...new Set(trackingWarnings.values())].join(' ');
  };

  const showStart = (): void => {
    renderStartScreen(app, {
      onStart: (title) => showPlay(storyCatalogue.select(title)),
      onOpenSaves: showSaves,
    });
    app.append(trackingStatus);
  };

  const backToStart = (): void => {
    refreshSaves = undefined;
    showStart();
  };

  const showSaves = (): void => {
    refreshSaves = renderSavesScreen(app, {
      store,
      onBack: backToStart,
      onResume: (saved) =>
        showPlay(storyCatalogue.selectById(saved.save.storyId), saved),
    });
    app.append(trackingStatus);
  };

  const showPlay = (story: PrivateStory, resumed?: StoredSave): void => {
    refreshSaves = undefined;
    let commands: readonly string[] = resumed?.save.commands ?? [];
    let playing = resumed?.id;
    let pendingPlayTime: Date | undefined;
    let latestPlayTime: Date | undefined;
    let detachedSaveId: string | undefined;
    let autosave: (() => void) | undefined;
    const record = (id: string, time: Date): void => {
      recordPlayed(store, id, {
        now: time,
        isCurrent: () => playing === id,
        onResult: (result) => {
          if (result === 'recorded') {
            trackingWarnings.delete(id);
            showTrackingWarnings();
            refreshSaves?.();
          } else if (result === 'missing') {
            trackingWarnings.set(id, deletedSaveWarning);
            showTrackingWarnings();
            refreshSaves?.();
          } else {
            trackingWarnings.set(
              id,
              'Last played time could not be recorded. Your saved progress was not changed, and you can keep playing.',
            );
            showTrackingWarnings();
          }
        },
      });
    };
    const markPlayed = (): void => {
      const time = new Date();
      latestPlayTime = time;
      if (playing === undefined) pendingPlayTime = time;
      else record(playing, time);
    };
    const playable = renderPlayScreen(app, story, {
      commands,
      onCommand: (latest) => {
        commands = latest;
        markPlayed();
        autosave?.();
      },
    });
    const header = document.createElement('header');
    header.className = 'play-masthead';
    const heading = app.querySelector('h1')!;
    heading.classList.add('play-title');
    const details = document.createElement('dl');
    details.className = 'play-story-details';
    for (const [label, value] of [
      ['Story', story.metadata.title],
      ['Genre', story.metadata.genre],
      ['Length', story.metadata.qualitativeLength],
    ]) {
      const term = document.createElement('dt');
      term.textContent = label;
      const description = document.createElement('dd');
      description.textContent = value;
      details.append(term, description);
    }
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = 'Back to start';
    back.addEventListener('click', backToStart);
    const notice = document.createElement('p');
    notice.className = 'hint';
    notice.textContent = 'Progress saves after each successful command. Going back ends this play session.';
    const navigation = document.createElement('nav');
    navigation.className = 'play-navigation';
    navigation.setAttribute('aria-label', 'Play navigation');
    navigation.append(back);
    header.append(details, navigation, notice, trackingStatus);
    if (playable && solutionModeEnabled()) {
      notice.textContent = 'Solution mode is development-only. Progress in this screen is not saved.';
    } else if (playable) {
      const saveForm = buildSaveForm({
        store,
        storyId: story.id,
        resumed,
        suggestedName: story.metadata.title,
        commands: () => commands,
        onPendingChange: (pending) => { back.disabled = pending; },
        onStoredChange: (saved) => {
          const previousId = playing;
          playing = saved?.id;
          if (!saved) {
            detachedSaveId = previousId;
            pendingPlayTime = latestPlayTime;
            return;
          }
          if (pendingPlayTime) record(saved.id, pendingPlayTime);
          pendingPlayTime = undefined;
          if (detachedSaveId
            && trackingWarnings.get(detachedSaveId) === deletedSaveWarning) {
            trackingWarnings.delete(detachedSaveId);
            showTrackingWarnings();
          }
          detachedSaveId = undefined;
        },
      });
      autosave = () => saveForm.requestSubmit();
      const savePanel = document.createElement('section');
      savePanel.className = 'play-save-panel';
      savePanel.setAttribute('aria-label', 'Save this adventure');
      savePanel.append(saveForm);
      const saveDrawer = document.createElement('details');
      saveDrawer.className = 'play-drawer play-save-drawer';
      const saveSummary = document.createElement('summary');
      saveSummary.className = 'play-drawer-summary';
      saveSummary.textContent = 'Save adventure';
      saveDrawer.append(saveSummary, savePanel);
      app.querySelector('.play-field-notes')?.append(saveDrawer);
    }
    heading.after(header);
    if (playable) markPlayed();
    heading.focus();
  };

  showStart();
}
