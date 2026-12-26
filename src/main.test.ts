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

function readySaves() {
  return createSaveStore(localStorage).list().filter(
    (item) => item.status === 'ready',
  );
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

it('autosaves accepted commands with the private story and keeps undo replayable', async () => {
  get<HTMLButtonElement>('[data-start-story]').click();

  type('go Control room');
  type('undo');

  await vi.waitFor(() => expect(readySaves()).toHaveLength(1));
  const entry = readySaves()[0];
  expect(entry).toMatchObject({
    storyId: privateCrimeMystery.id,
    commandCount: 2,
  });
  expect(createSaveStore(localStorage).load(entry.id)).toMatchObject({
    commands: ['go Control room', 'undo'],
    commandModes: ['content-forgiving', 'content-forgiving'],
  });

  get<HTMLButtonElement>('header button').click();
  get<HTMLButtonElement>('#open-saves').click();
  get<HTMLButtonElement>(
    `button[aria-label="Resume: ${privateCrimeMystery.metadata.title}"]`,
  ).click();

  expect(get('.play-place-name').textContent).toBe('Receiving room');
  expect(get('.play-sidebar > p').textContent).toBe('Turns taken: 0');
});

it('does not autosave a failed command', async () => {
  get<HTMLButtonElement>('[data-start-story]').click();
  type('go Control room');
  await vi.waitFor(() => expect(readySaves()).toHaveLength(1));
  const store = createSaveStore(localStorage);
  const saved = store.load(readySaves()[0].id);

  type('go Moon room');

  expect(get<HTMLInputElement>('#play-command').value).toBe('go Moon room');
  expect(store.load(readySaves()[0].id)).toEqual(saved);
});

it('shows autosave storage errors and lets the player continue', async () => {
  get<HTMLButtonElement>('[data-start-story]').click();
  const write = vi.spyOn(localStorage, 'setItem')
    .mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });

  type('go Control room');

  await vi.waitFor(() => expect(get('#save-status').textContent)
    .toContain('no room left for saves'));
  expect(get('.play-place-name').textContent).toBe('Control room');
  expect(readySaves()).toHaveLength(0);

  write.mockRestore();
  type('undo');
  await vi.waitFor(() => expect(readySaves()).toHaveLength(1));
  expect(createSaveStore(localStorage).load(readySaves()[0].id).commands)
    .toEqual(['go Control room', 'undo']);
});

it('does not overwrite a run changed in another tab', async () => {
  get<HTMLButtonElement>('[data-start-story]').click();
  type('go Control room');
  await vi.waitFor(() => expect(readySaves()).toHaveLength(1));
  const store = createSaveStore(localStorage);
  const entry = readySaves()[0];
  const original = store.load(entry.id);
  const otherRun = {
    ...original,
    name: 'Other tab run',
    commands: ['look'],
    commandModes: ['content-forgiving'] as const,
  };
  store.put(entry.id, otherRun);

  type('go Receiving room');

  await vi.waitFor(() => expect(get('#save-status').textContent)
    .toContain('not overwritten'));
  expect(store.load(entry.id)).toEqual(otherRun);
  expect(get('.play-place-name').textContent).toBe('Receiving room');

  type('go Control room');
  await vi.waitFor(() => expect(readySaves()).toHaveLength(2));
  expect(store.load(entry.id)).toEqual(otherRun);
  const autosavedCopy = readySaves().find((save) => save.id !== entry.id);
  expect(autosavedCopy?.commandCount).toBe(3);
});
