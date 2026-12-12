import {
  adventureLengths,
  adventureGenres,
  createNewAdventureSettings,
  isAdventureGenre,
  type AdventureSettings,
  type RandomValueSource,
} from './adventure-settings';
import {
  defaultLength,
  isAdventureLength,
  lengthLabels,
  readShareWord,
} from './start-screen-model';
import { genreLabels } from './start-screen-model';

/** The game's name, shown as the page heading. */
export const gameTitle = 'textQuest';

/** Options for {@link renderStartScreen}. */
export interface StartScreenOptions {
  /** Opens play with the chosen or shared adventure's settings. */
  readonly onStart: (settings: AdventureSettings) => void;
  /** A word from an incoming link, checked just like a typed word, including blank input. */
  readonly shareWord?: string;
  /** Where catalogue choices get random numbers. Defaults to browser cryptographic randomness. */
  readonly randomSource?: RandomValueSource;
  /** The immediately previous fixed Adventure to avoid for a random genre. */
  readonly previousCatalogueId?: string;
  /** Opens the saves screen. When missing, no saves button is shown. */
  readonly onOpenSaves?: () => void;
}

function create<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  properties: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
}

function buildNewAdventureForm(): HTMLFormElement {
  const options = adventureLengths.map((length) => {
    const input = create('input', {
      type: 'radio',
      name: 'length',
      value: length,
      id: `length-${length}`,
      checked: length === defaultLength,
    });
    return create('div', { className: 'choice' }, input, create('label', { htmlFor: input.id }, lengthLabels[length]));
  });

  const genreOptions = [
    ...adventureGenres.map((genre) => {
      const input = create('input', {
        type: 'radio',
        name: 'genre',
        value: genre,
        id: `genre-${genre}`,
        checked: false,
        disabled: genre !== 'cosy-mystery',
      });
      const label = genre === 'cosy-mystery'
        ? genreLabels[genre]
        : `${genreLabels[genre]} — Deferred`;
      return create('div', { className: 'choice' }, input,
        create('label', { htmlFor: input.id }, label));
    }),
  ];
  const random = create('input', {
    type: 'radio',
    name: 'genre',
    value: 'random',
    id: 'genre-random',
    checked: true,
  });
  genreOptions.push(create('div', { className: 'choice' }, random,
    create('label', { htmlFor: random.id }, 'Random genre')));

  return create(
    'form',
    { className: 'panel', id: 'new-adventure' },
    create('h2', {}, 'Start a new adventure'),
    create('fieldset', {}, create('legend', {}, 'Adventure length'), ...options),
    create('fieldset', {}, create('legend', {}, 'Adventure genre'), ...genreOptions),
    create('button', { type: 'submit' }, 'Start new adventure'),
  );
}

function buildShareWordForm(): HTMLFormElement {
  const input = create('input', {
    type: 'text',
    name: 'share-word',
    id: 'share-word',
    autocomplete: 'off',
    spellcheck: false,
  });
  input.setAttribute('autocapitalize', 'none');
  input.setAttribute('aria-describedby', 'share-word-hint share-word-error');

  // role="alert" makes screen readers announce a new message straight away.
  const error = create('p', { className: 'error', id: 'share-word-error' });
  error.setAttribute('role', 'alert');

  return create(
    'form',
    { className: 'panel', id: 'open-share-word', noValidate: true },
    create('h2', {}, 'Open a shared adventure'),
    create('label', { htmlFor: input.id }, 'Share word'),
    create('p', { className: 'hint', id: 'share-word-hint' }, 'For example, silverteapot-short. Capitals, spaces and hyphens are fine.'),
    input,
    error,
    create('button', { type: 'submit' }, 'Open adventure'),
  );
}

/**
 * Replaces the contents of `target` with the start screen. Players can start
 * a new adventure of a chosen length or open a share word through `onStart`.
 *
 * @remarks
 * Focus moves to the heading. Invalid share words stay on this screen with
 * a plain-text error; typed text is never inserted as HTML. An incoming
 * `shareWord` opens play immediately if valid, or focuses the field with its error.
 * When `onOpenSaves` is provided, a button opens the saves screen.
 *
 * @param target - The element to render into, usually `#app`.
 * @param options - The navigation callback and optional fixed random source.
 */
export function renderStartScreen(target: HTMLElement, options: StartScreenOptions): void {
  const newForm = buildNewAdventureForm();
  const shareForm = buildShareWordForm();
  const shareInput = shareForm.querySelector<HTMLInputElement>('#share-word')!;
  const shareError = shareForm.querySelector<HTMLElement>('#share-word-error')!;

  const clearError = (): void => {
    shareError.textContent = '';
    shareInput.removeAttribute('aria-invalid');
  };

  newForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const length = new FormData(newForm).get('length');
    if (!isAdventureLength(length)) {
      return;
    }
    clearError();
    const genre = new FormData(newForm).get('genre');
    if (isAdventureGenre(genre)) {
      options.onStart(options.previousCatalogueId === undefined
        ? createNewAdventureSettings(length, options.randomSource, genre)
        : createNewAdventureSettings(
          length,
          options.randomSource,
          genre,
          options.previousCatalogueId,
        ));
      return;
    }
    options.onStart(options.previousCatalogueId === undefined
      ? createNewAdventureSettings(length, options.randomSource)
      : createNewAdventureSettings(
        length,
        options.randomSource,
        undefined,
        options.previousCatalogueId,
      ));
  });

  const openSharedAdventure = (): void => {
    const outcome = readShareWord(shareInput.value);
    if (outcome.ok) {
      clearError();
      options.onStart(outcome.settings);
      return;
    }
    shareError.textContent = outcome.message;
    shareInput.setAttribute('aria-invalid', 'true');
    shareInput.focus();
  };

  shareForm.addEventListener('submit', (event) => {
    event.preventDefault();
    openSharedAdventure();
  });

  const heading = create('h1', { tabIndex: -1 }, gameTitle);
  target.replaceChildren(
    heading,
    create('p', { className: 'intro' }, 'Start a new text adventure, or type a share word to open one a friend made.'),
    create('div', { className: 'panels' }, newForm, shareForm),
  );
  if (options.onOpenSaves) {
    const saves = create('button', { type: 'button', id: 'open-saves' }, 'Your saves');
    saves.addEventListener('click', options.onOpenSaves);
    target.append(create('p', { className: 'saves-link' }, saves));
  }
  heading.focus();
  if (options.shareWord !== undefined) {
    shareInput.value = options.shareWord;
    openSharedAdventure();
  }
}
