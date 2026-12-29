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
import { renderReleaseFooter } from './release';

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
  renderReleaseFooter(document.body);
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
    const autosaveKey = 'textquest:autosave-enabled';
    let autosaveEnabled = true;
    let autosavePreferenceWarning = '';
    try {
      autosaveEnabled = localStorage.getItem(autosaveKey) !== 'false';
    } catch {
      autosavePreferenceWarning =
        'Autosave preference could not be read. Autosave remains on for this session.';
    }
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
        if (autosaveEnabled) autosave?.();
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
    back.className = 'play-header-action play-navigation';
    back.setAttribute('aria-label', 'Back to start');
    const backArrow = document.createElement('span');
    backArrow.className = 'play-navigation-arrow';
    backArrow.setAttribute('aria-hidden', 'true');
    backArrow.textContent = '←';
    const backLong = document.createElement('span');
    backLong.className = 'play-navigation-long';
    backLong.textContent = 'Back to start';
    const backShort = document.createElement('span');
    backShort.className = 'play-navigation-short';
    backShort.textContent = 'Back';
    backShort.setAttribute('aria-hidden', 'true');
    back.append(backArrow, backLong, backShort);
    back.addEventListener('click', backToStart);
    const notice = document.createElement('p');
    notice.className = 'hint';
    notice.setAttribute('role', 'status');
    notice.textContent = '';
    const actions = document.createElement('div');
    actions.className = 'play-header-actions';
    actions.append(back);
    header.append(details, actions, notice, trackingStatus);
    if (playable && solutionModeEnabled()) {
      notice.textContent = 'Solution mode is development-only. Progress in this screen is not saved.';
    } else if (playable) {
      const saveForm = buildSaveForm({
        store,
        automatic: true,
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
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'autosave-toggle play-header-action';
      toggle.setAttribute('role', 'switch');
      const switchTrack = document.createElement('span');
      switchTrack.className = 'autosave-switch';
      switchTrack.setAttribute('aria-hidden', 'true');
      const toggleLabel = document.createElement('span');
      toggleLabel.className = 'autosave-label';
      toggleLabel.textContent = 'Autosave';
      const showAutosaveState = (): void => {
        toggle.setAttribute('aria-checked', String(autosaveEnabled));
        toggle.setAttribute(
          'aria-label',
          autosaveEnabled ? 'Autosave on' : 'Autosave off',
        );
      };
      showAutosaveState();
      toggle.append(switchTrack, toggleLabel);
      const saveStatus = saveForm.querySelector<HTMLElement>('#save-status')!;
      toggle.addEventListener('click', () => {
        autosaveEnabled = !autosaveEnabled;
        try {
          localStorage.setItem(autosaveKey, String(autosaveEnabled));
          autosavePreferenceWarning = '';
        } catch {
          autosavePreferenceWarning =
            'Autosave preference could not be saved. This change applies to this session only.';
        }
        showAutosaveState();
        saveStatus.textContent = '';
        notice.textContent = autosavePreferenceWarning;
        if (autosaveEnabled) autosave?.();
      });
      if (!autosaveEnabled) {
        saveStatus.textContent = '';
      }
      actions.prepend(toggle);
      header.append(saveStatus);
    }
    heading.after(header);
    if (playable && !solutionModeEnabled()) {
      notice.textContent = autosavePreferenceWarning;
    }
    if (playable) markPlayed();
    heading.focus();
  };

  showStart();
}
