import { storyCatalogue } from './story-catalogue';
import {
  createSave,
  exportSaveFile,
  MAX_SAVE_FILE_LENGTH,
  MAX_SAVE_NAME_LENGTH,
  SaveError,
  type AdventureSave,
  type SaveListEntry,
  type SaveStore,
} from './saves';

/** Shown when a typed save name can't be used. */
export const saveNameMessage = `Give your save a name of 1 to ${MAX_SAVE_NAME_LENGTH} characters on one line.`;

/** Shown on the saves screen when there are no saves yet. */
export const noSavesMessage = 'You have no saves yet. Save during an adventure to see it here.';

// Names are single lines; tabs and other control characters can sneak in by pasting.
const controlCharacterPattern = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;

/**
 * Turns an ISO save time, such as last played or last saved, into a short,
 * readable local date and time, such as "12 Oct 2026, 3:40 pm".
 */
export function formatSaveTime(isoTime: string): string {
  return new Intl.DateTimeFormat('en-AU', { dateStyle: 'medium', timeStyle: 'short' })
    .format(new Date(isoTime));
}

/** The part of the browser's Web Locks API that saves use, so tabs take turns changing saves. */
export type SaveLocks = Pick<LockManager, 'request'>;

/** The Web Locks name shared by every tab that updates or deletes saves. */
export const SAVE_LOCK_NAME = 'textquest:saves';

// Without Web Locks the task runs straight away, and callers must not update in place.
function withSaveLock(locks: SaveLocks | undefined, task: () => void, onFailure: () => void): void {
  if (locks) {
    try {
      void locks.request(SAVE_LOCK_NAME, () => task()).catch(onFailure);
    } catch {
      onFailure();
    }
  } else {
    task();
  }
}

const lockFailureMessage = 'Your browser could not lock save storage. Nothing was changed. Please try again.';

function browserLocks(): SaveLocks | undefined {
  return globalThis.navigator?.locks ?? undefined;
}

/** Options for {@link recordPlayed}. */
export interface RecordPlayedOptions {
  /** When the save was played. Defaults to the clock when called, not when the lock arrives. */
  readonly now?: Date;
  /** Locks shared between tabs. Defaults to the browser's Web Locks, if it has them. */
  readonly locks?: SaveLocks;
  /** Checks that this play still belongs to the save when its lock is granted. */
  readonly isCurrent?: () => boolean;
  /** Called after recording, or when the save is missing or tracking fails. */
  readonly onResult?: (result: RecordPlayedResult) => void;
}

/** The result of trying to record a save's Last played time. */
export type RecordPlayedResult = 'recorded' | 'missing' | 'failed';

/**
 * Records that the save with this ID was just played, so the saves list can
 * show its Last played time.
 *
 * @remarks
 * The time is written under the lock that saves and deletes already share
 * across tabs, so two tabs can't both read the old time and then move it
 * backwards, and a save deleted at the same moment never keeps a time.
 * Browsers without Web Locks record nothing. Failures do not stop play; the
 * caller is told so it can explain that Last played is unavailable. A queued
 * write checks `isCurrent` again when its lock is granted.
 *
 * @param store - Where saves are kept.
 * @param id - The ID of the save being played.
 * @param options - The play time and locks to use.
 * @returns Nothing; `onResult` reports whether it recorded, found the save
 * missing or could not track the time.
 */
export function recordPlayed(store: SaveStore, id: string, options: RecordPlayedOptions = {}): void {
  const time = options.now ?? new Date();
  const locks = 'locks' in options ? options.locks : browserLocks();
  if (!locks) {
    options.onResult?.('failed');
    return;
  }
  withSaveLock(locks, () => {
    if (options.isCurrent && !options.isCurrent()) return;
    let exists: boolean;
    try {
      exists = store.markPlayed(id, time);
    } catch {
      options.onResult?.('failed');
      return;
    }
    options.onResult?.(exists ? 'recorded' : 'missing');
  }, () => options.onResult?.('failed'));
}

/** A save the player is playing, and the ID it is stored under. */
export interface StoredSave {
  readonly id: string;
  readonly save: AdventureSave;
}

/** Options for {@link buildSaveForm}. */
export interface SaveFormOptions {
  /** Where saves are kept. */
  readonly store: SaveStore;
  /** The private stable ID for the story being saved. */
  readonly storyId: `story-${string}`;
  /** Every command typed so far, oldest first. */
  readonly commands: () => readonly string[];
  /** The save this adventure was resumed from, so saving updates it. */
  readonly resumed?: StoredSave;
  /** Hides manual controls and shows only automatic save progress. */
  readonly automatic?: boolean;
  /** The name to suggest for a new save. */
  readonly suggestedName: string;
  /** The current time. Defaults to the clock. */
  readonly now?: () => Date;
  /** Locks shared between tabs. Defaults to the browser's Web Locks, if it has them. */
  readonly locks?: SaveLocks;
  /** Keeps navigation in play while any submitted save is waiting or being written. */
  readonly onPendingChange?: (pending: boolean) => void;
  /**
   * Told which stored save this adventure now belongs to after each successful
   * save, or `undefined` after a conflict, so play time goes to the right save.
   */
  readonly onStoredChange?: (saved: StoredSave | undefined) => void;
}

/**
 * Builds the form that saves the current adventure. The first save adds a
 * new save; later saves, or saves of a resumed adventure, update that one
 * and keep its created time.
 *
 * @remarks
 * An update happens under a lock shared by every tab, and only if the stored
 * save is still exactly the snapshot this form last loaded or wrote. If
 * another tab or window changed or deleted it, nothing is overwritten or
 * brought back; the player is told and can save again as a new save.
 * Submissions queued before that warning cannot create the retry's new save.
 * Browsers without Web Locks always save as a new save instead of updating.
 * Results and problems go to a polite status message as plain text.
 * A failed save leaves the stored save as it was.
 * Pending changes let the caller keep this form visible until all requests finish.
 * Success is announced only when no other save is waiting; errors remain visible.
 * Name errors and unacknowledged save failures remain visible together until
 * corrected and explicitly retried after the queue finishes.
 */
export function buildSaveForm(options: SaveFormOptions): HTMLFormElement {
  const now = options.now ?? (() => new Date());
  const locks = 'locks' in options ? options.locks : browserLocks();
  let current = options.resumed;
  let conflictCount = 0;
  let pending = 0;
  let validationCount = 0;
  let nameProblem = '';
  let failures: string[] = [];
  let savedMessage = '';

  const input = options.automatic ? undefined : create('input', {
    type: 'text', id: 'save-name', className: 'save-name-input',
    maxLength: MAX_SAVE_NAME_LENGTH, autocomplete: 'off',
    value: current?.save.name ?? options.suggestedName,
  });
  const status = create('p', { className: 'save-status', id: 'save-status' });
  status.setAttribute('role', 'status');
  input?.setAttribute('aria-describedby', status.id);
  const saveIcon = options.automatic ? undefined
    : create('span', { className: 'save-icon' }, '↓');
  saveIcon?.setAttribute('aria-hidden', 'true');
  const saveButton = options.automatic ? undefined
    : create('button', { type: 'submit', className: 'save-submit-button' }, saveIcon!,
      document.createTextNode('Save adventure'));
  saveButton?.setAttribute('aria-label', 'Save adventure');
  const form = create('form', {
    className: options.automatic ? 'autosave-status' : 'save-form save-form-vertical',
    noValidate: true,
  },
    ...(options.automatic
      ? [status]
      : [create('label', { htmlFor: input!.id }, 'Save name'), input!, saveButton!, status]));
  const showStatus = (): void => {
    const problems = [nameProblem, ...failures].filter(Boolean);
    status.textContent = problems.length ? problems.join(' ')
      : pending > 0 ? options.automatic ? ''
        : 'Saving the commands from when Save was pressed. Stay here until saving finishes.'
        : options.automatic ? '' : savedMessage;
  };
  const reportFailure = (message: string): void => {
    const visible = options.automatic
      ? message.replace(
        /Choose Save adventure again to keep this progress as a new save\.$/,
        'Turn Autosave off and on to keep this progress as a new save.',
      )
      : message;
    if (!failures.includes(visible)) failures.push(visible);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = input?.value.trim() ?? current?.save.name ?? options.suggestedName;
    if (!name || name.length > MAX_SAVE_NAME_LENGTH || controlCharacterPattern.test(name)) {
      validationCount += 1;
      nameProblem = saveNameMessage;
      showStatus();
      input?.setAttribute('aria-invalid', 'true');
      input?.focus();
      return;
    }
    input?.removeAttribute('aria-invalid');
    nameProblem = '';
    if (pending === 0) failures = [];
    savedMessage = '';
    // Take the commands now, so a save matches the moment the player chose.
    const commands = [...options.commands()];
    const time = now();
    const conflictsAtSubmit = conflictCount;
    const validationAtSubmit = validationCount;
    pending += 1;
    options.onPendingChange?.(true);
    showStatus();
    let finished = false;
    const finish = (): void => {
      if (finished) return;
      finished = true;
      pending -= 1;
      options.onPendingChange?.(pending > 0);
      showStatus();
    };
    withSaveLock(locks, () => {
      try {
        if (conflictsAtSubmit !== conflictCount) return;
        const fresh = createSave(name, options.storyId, commands, time);
        if (current && locks) {
          // A clock set backwards must not make the update look older than the save.
          const createdAt = current.save.createdAt;
          const updatedAt = current.save.updatedAt;
          const save = { ...fresh, createdAt, updatedAt: fresh.updatedAt < updatedAt ? updatedAt : fresh.updatedAt };
          options.store.replace(current.id, current.save, save);
          current = { id: current.id, save };
          options.onStoredChange?.(current);
          if (pending === 1 && validationAtSubmit === validationCount) savedMessage = `Saved “${name}”.`;
        } else {
          const copied = current !== undefined;
          current = { id: options.store.add(fresh), save: fresh };
          options.onStoredChange?.(current);
          if (pending === 1 && validationAtSubmit === validationCount) {
            savedMessage = copied ? `Saved “${name}” as a new save. ${noLocksMessage}` : `Saved “${name}”.`;
          }
        }
      } catch (error) {
        const conflict = conflictMessage(error);
        if (conflict) {
          current = undefined;
          conflictCount += 1;
          options.onStoredChange?.(undefined);
        }
        reportFailure(conflict ?? messageFor(error));
      } finally {
        finish();
      }
    }, () => {
      if (conflictsAtSubmit === conflictCount) {
        reportFailure(lockFailureMessage);
      }
      finish();
    });
  });
  return form;
}

/** Shown when a browser without Web Locks saves a resumed adventure as a new save. */
export const noLocksMessage = 'This browser can’t safely update a save that may be open in another tab.';

function conflictMessage(error: unknown): string | undefined {
  if (!(error instanceof SaveError) || (error.problem !== 'changed' && error.problem !== 'not-found')) {
    return undefined;
  }
  const what = error.problem === 'changed' ? 'changed' : 'deleted';
  return `This save was ${what} in another tab or window, so it was not overwritten. Saves queued before this warning will not be written. Choose Save adventure again to keep this progress as a new save.`;
}

/** Options for {@link renderSavesScreen}. */
export interface SavesScreenOptions {
  /** Where saves are kept. */
  readonly store: SaveStore;
  /** Opens play for a loaded save. */
  readonly onResume: (saved: StoredSave) => void;
  /** Returns to the start screen. */
  readonly onBack: () => void;
  /** Locks shared between tabs. Defaults to the browser's Web Locks, if it has them. */
  readonly locks?: SaveLocks;
}

/**
 * Replaces the contents of `target` with the list of saves, most recently
 * played first. Each save shows its name, genre, length, last played time and
 * last saved time, with Resume, Export and Delete. Unrecorded play times are
 * labelled "Not recorded"; unreadable play-time metadata is shown as
 * unavailable, not shown as saved times.
 *
 * @remarks
 * Delete confirms the exact listed save under a shared lock; changed saves
 * stay stored and need fresh confirmation. Without a lock, deletion is refused.
 * Keep cancels deletion even while it is waiting for the lock.
 * Refresh preserves live confirmations and focus. Pending deletes keep Back and Resume
 * unavailable, so failures remain visible until completion or cancellation.
 * Saves that can't be read are listed with the reason and kept; only the
 * player can delete them. All text goes in through `textContent`. Focus moves
 * to the heading. Export downloads JSON; import validates files and adds new
 * saves without changing existing ones. Results use separate status regions.
 *
 * @param target - The element to render into.
 * @param options - The save store and navigation actions.
 * @returns A focus-preserving refresh function for later metadata updates.
 */
export function renderSavesScreen(target: HTMLElement, options: SavesScreenOptions): () => void {
  const locks = 'locks' in options ? options.locks : browserLocks();
  const heading = create('h1', { tabIndex: -1, id: 'saves-heading' }, 'Your saves');
  const status = create('p', { className: 'saves-status', id: 'saves-status', tabIndex: -1 });
  status.setAttribute('role', 'status');
  const exportStatus = create('p', { className: 'saves-status', id: 'export-status' });
  exportStatus.setAttribute('role', 'status');
  const list = create('ul', { className: 'saves-list' });
  list.setAttribute('aria-label', 'Saved adventures');
  const back = create('button', { type: 'button' }, 'Back to start');
  back.addEventListener('click', options.onBack);
  const fileInput = create('input', {
    type: 'file', id: 'import-save', accept: '.json,application/json',
  });
  const importStatus = create('p', { className: 'saves-status', id: 'import-status', tabIndex: -1 });
  importStatus.setAttribute('role', 'status');
  fileInput.setAttribute('aria-describedby', importStatus.id);
  const importButton = create('button', { type: 'submit' }, 'Import save');
  const importForm = create('form', { className: 'save-form' },
    create('label', { htmlFor: fileInput.id }, 'Save file'), fileInput, importButton, importStatus);
  const importHeading = create('h2', { id: 'save-import-heading' }, 'Bring in a save');
  const saveImport = create('section', { className: 'save-import' }, importHeading, importForm);
  saveImport.setAttribute('aria-labelledby', importHeading.id);
  let importing = false;
  importForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (importing) return;
    const file = fileInput.files?.[0];
    if (!file) {
      importStatus.textContent = 'Choose a textQuest save file, then select Import save.';
      fileInput.focus();
      return;
    }
    importing = true;
    fileInput.disabled = importButton.disabled = true;
    let focusMoved = false;
    const trackFocus = () => { focusMoved = true; };
    target.ownerDocument.addEventListener('focusin', trackFocus);
    importStatus.textContent = 'Reading your save file…';
    try {
      // UTF-8 can use three bytes per UTF-16 character. Keep valid non-ASCII saves.
      if (file.size > MAX_SAVE_FILE_LENGTH * 3) {
        throw new SaveError('too-large', 'This save file is too large for textQuest. Choose a smaller save file.');
      }
      let text: string;
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      } catch {
        throw new SaveError(
          'malformed',
          'This save file could not be read, or its text is damaged. Choose a textQuest save file and try again.',
        );
      }
      // Navigation while reading must not import into a screen the player left.
      if (!target.contains(importForm)) return;
      options.store.importSave(text);
      fileInput.value = '';
      importStatus.textContent = refresh(document.activeElement, importStatus)
        ? 'Imported the save as a new save.'
        : `The save was imported, but the list could not be refreshed. ${importStatus.textContent}`;
    } catch (error) {
      importStatus.textContent = messageFor(error);
    } finally {
      target.ownerDocument.removeEventListener('focusin', trackFocus);
      importing = false;
      fileInput.disabled = importButton.disabled = false;
      if (target.contains(importForm) && !focusMoved) importStatus.focus();
    }
  });

  const confirmations = new Map<string, HTMLLIElement>();
  let pendingDeletes = 0;
  let deletionOutcomes: string[] = [];
  const reportDeletion = (message: string): void => {
    deletionOutcomes.push(message);
    status.textContent = deletionOutcomes.join(' ');
  };
  const updateNavigation = (): void => {
    back.disabled = pendingDeletes > 0;
    for (const resume of list.querySelectorAll<HTMLButtonElement>('button[aria-label^="Resume:"]')) {
      resume.disabled = pendingDeletes > 0;
    }
  };

  const refresh = (
    focused: Element | null = document.activeElement, errorStatus = status,
  ): boolean => {
    const focusId = focused instanceof HTMLElement ? focused.closest('.save-item')?.getAttribute('aria-labelledby') : null;
    const focusLabel = focused?.getAttribute('aria-label');
    const focusText = focused?.textContent;
    let entries: SaveListEntry[];
    try {
      entries = options.store.list();
    } catch (error) {
      if (errorStatus === status) reportDeletion(messageFor(error));
      else errorStatus.textContent = messageFor(error);
      // Rows restored before this refresh need Resume to match pending deletes.
      updateNavigation();
      if (focused instanceof HTMLElement && !focused.isConnected) status.focus();
      return false;
    }
    const items = entries.map((entry) => confirmations.get(entry.id) ?? saveItem(entry));
    for (const [id, item] of confirmations) {
      if (!entries.some((entry) => entry.id === id)) items.push(item);
    }
    if (!items.length) items.push(create('li', {}, noSavesMessage));
    const deleteAllConfirmation = screen.querySelector('.delete-all-confirmation');
    const bulkControl = deleteAllConfirmation ?? deleteAll;
    if (entries.length) {
      if (!bulkControl.isConnected) list.after(bulkControl);
    } else bulkControl.remove();
    for (const old of [...list.children]) {
      if (!items.some((item) => item === old)) old.remove();
    }
    items.forEach((item, index) => {
      if (list.children[index] !== item) list.insertBefore(item, list.children[index] ?? null);
    });
    updateNavigation();
    if (focused instanceof HTMLElement) {
      if (focused.isConnected) {
        if (document.activeElement !== focused) focused.focus();
      } else {
        const replacement = [...list.querySelectorAll<HTMLElement>('.save-item')]
          .find((item) => item.getAttribute('aria-labelledby') === focusId)
          ?.querySelectorAll<HTMLElement>('[aria-label]');
        const control = [...replacement ?? []].find((node) =>
          node.getAttribute('aria-label') === focusLabel || node.textContent === focusText);
        if (control instanceof HTMLButtonElement && !control.disabled) control.focus();
        else status.focus();
      }
    }
    return true;
  };

  const saveItem = (entry: SaveListEntry): HTMLLIElement => {
    const name = entry.status === 'ready' ? entry.name : 'Unreadable save';
    const titleId = `save-${entry.id}`;
    const item = create('li', { className: 'save-item' }, create('h2', { id: titleId }, name));
    item.setAttribute('aria-labelledby', titleId);
    const actions = create('div', { className: 'save-actions' });

    if (entry.status === 'ready') {
      const story = storyCatalogue.selectById(entry.storyId);
      item.append(details([
        ['Story', story.metadata.title],
        ['Genre', story.metadata.genre],
        ['Length', story.metadata.qualitativeLength],
        [
          'Last played',
          entry.lastPlayedUnavailable
            ? 'Unavailable (could not read)'
            : entry.lastPlayedAt ? formatSaveTime(entry.lastPlayedAt) : 'Not recorded',
        ],
        ['Last saved', formatSaveTime(entry.updatedAt)],
      ]));
      actions.append(button('Resume', name, () => {
        let save: AdventureSave;
        try {
          save = options.store.load(entry.id);
        } catch (error) {
          status.textContent = messageFor(error);
          return;
        }
        // Problems starting play are not save problems, so they are not caught here.
        options.onResume({ id: entry.id, save });
      }));
      actions.append(button('Export', name, () => {
        try {
          const save = options.store.load(entry.id);
          downloadSave(exportSaveFile(save), save.name);
          exportStatus.textContent = `Save file download started for “${save.name}”.`;
        } catch (error) {
          exportStatus.textContent = messageFor(error);
        }
      }));
    } else {
      item.append(create('p', { className: 'error' }, entry.message),
        create('p', { className: 'hint' },         'It has been kept without replacing the saved data.'));
    }

    const remove = button('Delete', name, () => {
      let cancelled = false;
      let pending = false;
      const cancel = (): void => {
        cancelled = true;
        confirmations.delete(entry.id);
        if (pending) {
          pending = false;
          pendingDeletes -= 1;
          updateNavigation();
        }
      };
      confirmations.set(entry.id, item);
      const keep = button('Keep', name, () => {
        cancel();
        confirmation.replaceWith(actions);
        updateNavigation();
        remove.focus();
        refresh();
      });
      // Delete waits for any save in progress in another tab, so that save can't bring it back.
      const confirm = button('Yes, delete', name, () => {
        if (!locks) {
          status.textContent = 'This browser can’t safely delete saves without Web Locks. Your save has been kept.';
          status.focus();
          return;
        }
        if (pending || cancelled) return;
        if (pendingDeletes === 0) deletionOutcomes = [];
        pending = true;
        pendingDeletes += 1;
        updateNavigation();
        withSaveLock(locks, () => {
          if (cancelled) return;
          const focused = document.activeElement;
          cancel();
          confirmation.replaceWith(actions);
          try {
            options.store.remove(entry.id, entry.snapshot);
            item.remove();
            reportDeletion(`Deleted “${name}”.`);
          } catch (error) {
            const message = error instanceof SaveError && error.problem === 'metadata-cleanup'
              ? `Deleted “${name}”, but its Last played time could not be removed. The leftover time is ignored.`
              : messageFor(error);
            if (error instanceof SaveError && error.problem === 'metadata-cleanup') item.remove();
            reportDeletion(message);
          }
          refresh(focused);
        }, () => {
          if (cancelled) return;
          const focused = document.activeElement;
          cancel();
          confirmation.replaceWith(actions);
          reportDeletion(lockFailureMessage);
          refresh(focused);
        });
      });
      const question = create('p', { id: `delete-question-${entry.id}` }, `Delete “${name}”? This can’t be undone.`);
      // Screen readers hear the question along with whichever button has focus.
      for (const choice of [confirm, keep]) choice.setAttribute('aria-describedby', question.id);
      const confirmation = create('div', { className: 'save-actions' }, question, confirm, keep);
      actions.replaceWith(confirmation);
      keep.focus();
    });
    actions.append(remove);
    item.append(actions);
    return item;
  };

  const screen = create('section', { className: 'saves-screen' },
    heading, status, exportStatus, saveImport, list, back);
  const deleteAll = create('button', { type: 'button', className: 'delete-all-saves' },
    'Delete all saves');
  deleteAll.addEventListener('click', () => {
    const question = create(
      'p',
      { id: 'delete-all-question' },
      'Delete every save? This can’t be undone.',
    );
    const confirm = create('button', { type: 'button' }, 'Yes, delete all');
    const keep = create('button', { type: 'button' }, 'Keep saves');
    for (const choice of [confirm, keep]) {
      choice.setAttribute('aria-describedby', question.id);
    }
    const confirmation = create(
      'div',
      { className: 'save-actions delete-all-confirmation' },
      question, confirm, keep,
    );
    let pending = false;
    keep.addEventListener('click', () => {
      if (pending) return;
      confirmation.replaceWith(deleteAll);
      deleteAll.focus();
    });
    confirm.addEventListener('click', () => {
      if (pending) return;
      if (!locks) {
        status.textContent = 'This browser can’t safely delete saves without Web Locks. Your saves have been kept.';
        status.focus();
        return;
      }
      let entries: SaveListEntry[];
      try {
        entries = options.store.list();
      } catch (error) {
        reportDeletion(`Deleted 0 saves before this error. ${messageFor(error)}`);
        confirmation.replaceWith(deleteAll);
        refresh();
        return;
      }
      pending = true;
      confirm.disabled = keep.disabled = true;
      pendingDeletes += 1;
      updateNavigation();
      withSaveLock(locks, () => {
        let deleted = 0;
        try {
          for (const entry of entries) {
            options.store.remove(entry.id, entry.status === 'ready' || entry.status === 'unreadable'
              ? entry.snapshot : undefined);
            deleted += 1;
          }
          reportDeletion(`Deleted ${deleted} ${deleted === 1 ? 'save' : 'saves'}.`);
        } catch (error) {
          reportDeletion(`Deleted ${deleted} saves before this error. ${messageFor(error)}`);
        } finally {
          pending = false;
          pendingDeletes -= 1;
          confirmation.replaceWith(deleteAll);
          refresh();
        }
      }, () => {
        pending = false;
        pendingDeletes -= 1;
        confirm.disabled = keep.disabled = false;
        reportDeletion(lockFailureMessage);
        refresh();
      });
    });
    deleteAll.replaceWith(confirmation);
    keep.focus();
  });
  list.after(deleteAll);
  screen.setAttribute('aria-labelledby', heading.id);
  target.replaceChildren(screen);
  heading.focus();
  refresh();
  return () => refresh();
}

function downloadSave(text: string, name: string): void {
  const fileName = name.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'save';
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = create('a', { href: url, download: `textquest-${fileName}.json` });
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    // Let the browser begin the download before releasing the file.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

function messageFor(error: unknown): string {
  return error instanceof SaveError ? error.message : 'Something went wrong with your saves. Please try again.';
}

function details(rows: readonly (readonly [string, string])[]): HTMLDListElement {
  return create('dl', {}, ...rows.flatMap(([term, value]) => [create('dt', {}, term), create('dd', {}, value)]));
}

// The visible label stays short; the accessible name says which save it acts on.
function button(label: string, saveName: string, onClick: () => void): HTMLButtonElement {
  const node = create('button', { type: 'button' }, label);
  node.setAttribute('aria-label', `${label}: ${saveName}`);
  node.addEventListener('click', onClick);
  return node;
}

// Text always goes in as text nodes, never as markup.
function create<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  properties: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: Node[] | [string]
): HTMLElementTagNameMap[K] {
  const element = Object.assign(document.createElement(tag), properties);
  if (typeof children[0] === 'string') {
    element.textContent = children[0];
  } else {
    element.append(...children);
  }
  return element;
}
