// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createSaveStore } from './saves';
import { privateCrimeMystery } from './private-crime-mystery';

let app: HTMLElement;

beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  app = document.createElement('main');
  app.id = 'app';
  document.body.append(app);
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: {
      request: vi.fn((_name: string, task: () => void) =>
        Promise.resolve().then(task)),
    },
  });
  await import('./main');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'locks');
  document.body.replaceChildren();
});

function get<T extends Element>(selector: string): T {
  const element = app.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

function type(command: string): void {
  get<HTMLInputElement>('#play-command').value = command;
  get<HTMLFormElement>('.play-command').requestSubmit();
}

it('mounts the private story catalogue and focuses its heading', () => {
  expect(get('h1').textContent).toBe('textQuest');
  expect(get('[data-story-title]').textContent).toBe(
    privateCrimeMystery.metadata.title,
  );
  expect(get('[data-start-story]').textContent).toBe('Start story');
  expect(get('#open-saves')).not.toBeNull();
  expect(document.activeElement).toBe(get('h1'));
});

it('starts, saves, resumes and returns from the private story', async () => {
  get<HTMLButtonElement>('[data-start-story]').click();

  expect(get('h1').textContent).toBe(privateCrimeMystery.metadata.title);
  expect(get('.play-place-name').textContent).toBe('Receiving room');
  expect(app.querySelectorAll('h1')).toHaveLength(1);
  expect(document.activeElement).toBe(get('h1'));
  type('go Control room');
  expect(get('.play-place-name').textContent).toBe('Control room');
  expect(get('.play-sidebar > p').textContent).toBe('Turns taken: 1');

  get<HTMLInputElement>('#save-name').value = 'Night check';
  get<HTMLFormElement>('.save-form').requestSubmit();
  await vi.waitFor(() =>
    expect(get('#save-status').textContent).toBe('Saved “Night check”.'));

  const store = createSaveStore(localStorage);
  const entry = store.list().find(
    (item) => item.status === 'ready' && item.name === 'Night check',
  );
  expect(entry).toMatchObject({
    status: 'ready',
    storyId: privateCrimeMystery.id,
    commandCount: 1,
  });

  get<HTMLButtonElement>('header button').click();
  expect(get('h1').textContent).toBe('textQuest');
  expect(document.activeElement).toBe(get('h1'));
  get<HTMLButtonElement>('#open-saves').click();
  expect(get('h1').textContent).toBe('Your saves');
  get<HTMLButtonElement>('button[aria-label="Resume: Night check"]').click();

  expect(get('h1').textContent).toBe(privateCrimeMystery.metadata.title);
  expect(get('.play-place-name').textContent).toBe('Control room');
  expect(get('.play-sidebar > p').textContent).toBe('Turns taken: 1');
  expect([...app.querySelectorAll('.play-typed')].map(
    (node) => node.textContent,
  )).toEqual(['> go Control room']);
  expect(get<HTMLInputElement>('#save-name').value).toBe('Night check');

  get<HTMLButtonElement>('header button').click();
  expect(get('h1').textContent).toBe('textQuest');
  expect(app.querySelector('.play-screen')).toBeNull();
  expect(app.querySelector('header')).toBeNull();
  expect(document.activeElement).toBe(get('h1'));
});
