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
  const heading = create('h1', { tabIndex: -1, id: 'start-heading' }, gameTitle);
  const introduction = create(
    'p',
    { className: 'intro' },
    'Choose a story and begin an investigation.',
  );
  const cards = create('section', { className: 'story-cards' });
  cards.setAttribute('aria-label', 'Choose a story');
  for (const [index, metadata] of storyCatalogue.storyCards().entries()) {
    const title = create('h2', { id: `story-card-title-${index}` });
    title.dataset.storyTitle = '';
    title.textContent = metadata.title;
    const action = create('button', {
      type: 'button',
      textContent: 'Start story',
    });
    action.dataset.startStory = '';
    action.addEventListener('click', () => options.onStart(metadata.title));
    const card = create(
      'article',
      { className: 'story-card' },
      title,
      create('p', { className: 'story-meta' },
        `${metadata.genre} · ${metadata.qualitativeLength}`),
      create('p', { className: 'story-description' }, metadata.description),
      action,
    );
    card.setAttribute('aria-labelledby', title.id);
    cards.append(card);
  }
  const start = create('section', { className: 'start-screen' },
    create('div', { className: 'start-intro' }, heading, introduction), cards);
  start.setAttribute('aria-labelledby', heading.id);
  if (options.onOpenSaves) {
    const saves = create(
      'button',
      { type: 'button', id: 'open-saves' },
      'Your saves',
    );
    saves.addEventListener('click', options.onOpenSaves);
    start.append(create('nav', { className: 'start-saves', ariaLabel: 'Saved adventures' }, saves));
  }
  target.replaceChildren(start);
  heading.focus();
}
