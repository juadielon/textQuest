// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createSaveStore } from './saves';
import { privateCrimeMystery } from './private-crime-mystery';
import { privateStoryWinningCommands } from './private-story-route.fixture';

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

it('preserves the solution-mode notice when preference storage is blocked', async () => {
  vi.resetModules();
  vi.doMock('./solution', async (importOriginal) => {
    const original = await importOriginal<typeof import('./solution')>();
    return { ...original, solutionModeEnabled: () => true };
  });
  document.body.replaceChildren(app);
  const read = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });
  await import('./main');

  try {
    get<HTMLButtonElement>('[data-start-story]').click();
    expect(get('.play-masthead .hint').textContent)
      .toBe('Solution mode is development-only. Progress in this screen is not saved.');
  } finally {
    read.mockRestore();
    vi.doUnmock('./solution');
  }
}, 90_000);

it('preserves recovery history on resume and protects a changed run when restoring', async () => {
  get<HTMLButtonElement>('[data-start-story]').click();
  const route = [
    ...privateStoryWinningCommands.slice(0, -1),
    'choose Accuse Mara Fen, the journalist',
  ];
  for (const command of route) type(command);
  await vi.waitFor(() => {
    const [save] = readySaves();
    expect(save?.commandCount).toBe(route.length);
  });
  const saved = readySaves()[0];

  get<HTMLButtonElement>('button.play-navigation').click();
  get<HTMLButtonElement>('#open-saves').click();
  get<HTMLButtonElement>(
    `button[aria-label="Resume: ${privateCrimeMystery.metadata.title}"]`,
  ).click();
  expect(get<HTMLButtonElement>('.play-restore-recovery')).not.toBeNull();

  const store = createSaveStore(localStorage);
  const originalRun = store.load(saved.id);
  const write = vi.spyOn(localStorage, 'setItem')
    .mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
  get<HTMLButtonElement>('.play-restore-recovery').click();
  await vi.waitFor(() => expect(get('#save-status').textContent)
    .toContain('no room left for saves'));
  expect(store.load(saved.id)).toEqual(originalRun);
  expect(get<HTMLElement>('.play-ending').hidden).toBe(true);
  write.mockRestore();

  const otherRun = {
    ...originalRun,
    name: 'Other tab with this run',
    commands: ['look'],
  };
  store.put(saved.id, otherRun);
  get<HTMLButtonElement>('.play-restore-recovery').click();

  await vi.waitFor(() => expect(get('#save-status').textContent)
    .toContain('not overwritten'));
  expect(store.load(saved.id)).toEqual(otherRun);
  expect(get<HTMLElement>('.play-ending').hidden).toBe(true);

  get<HTMLButtonElement>('.play-restore-recovery').click();
  await vi.waitFor(() => expect(readySaves()).toHaveLength(2));
  const copy = readySaves().find((entry) => entry.id !== saved.id)!;
  expect(store.load(copy.id).commands).toEqual([
    ...route,
    'restore',
    'restore',
    'restore',
  ]);
  expect(store.load(saved.id)).toEqual(otherRun);
}, 120_000);
