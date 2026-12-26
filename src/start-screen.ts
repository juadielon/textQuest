import { storyCatalogue } from './story-catalogue';

/** The game's name, shown as the page heading. */
export const gameTitle = 'textQuest';

/** Options for {@link renderStartScreen}. */
export interface StartScreenOptions {
  /** Starts the exact card title selected from the story catalogue. */
  readonly onStart: (title: string) => void;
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

/**
 * Replaces the target with selectable, spoiler-safe story cards.
 *
 * Focus moves to the heading. Every catalogue card remains selectable, even
 * when only one story is available.
 *
 * @param target - The element to render into, usually `#app`.
 * @param options - Story selection and optional saves navigation.
 */
export function renderStartScreen(
  target: HTMLElement,
  options: StartScreenOptions,
): void {
  const heading = create('h1', { tabIndex: -1 }, gameTitle);
  const introduction = create(
    'p',
    { className: 'intro' },
    'Choose a story and begin an investigation.',
  );
  const cards = create('section', { className: 'story-cards' });
  cards.setAttribute('aria-label', 'Choose a story');
  for (const metadata of storyCatalogue.storyCards()) {
    const title = create('h2');
    title.dataset.storyTitle = '';
    title.textContent = metadata.title;
    const action = create('button', {
      type: 'button',
      textContent: 'Start story',
    });
    action.dataset.startStory = '';
    action.addEventListener('click', () => options.onStart(metadata.title));
    cards.append(create(
      'article',
      { className: 'story-card panel' },
      title,
      create('p', { className: 'story-meta' },
        `${metadata.genre} · ${metadata.qualitativeLength}`),
      create('p', {}, metadata.description),
      action,
    ));
  }
  target.replaceChildren(heading, introduction, cards);
  if (options.onOpenSaves) {
    const saves = create(
      'button',
      { type: 'button', id: 'open-saves' },
      'Your saves',
    );
    saves.addEventListener('click', options.onOpenSaves);
    target.append(create('p', { className: 'saves-link' }, saves));
  }
  heading.focus();
}
