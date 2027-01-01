// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
// @ts-expect-error Vitest runs in Node, but browser source intentionally omits Node types.
import { readFileSync } from 'node:fs';
import { createSaveStore } from './saves';
import { privateCrimeMystery } from './private-crime-mystery';
import { worldNamesFrom } from './content/world-names';
import { findWinningCommands } from './solution';

const style = readFileSync('src/style.css', 'utf8');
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
  const narrowStyle = style.slice(
    style.indexOf('@media (max-width: 28rem)'),
    style.indexOf('@media (prefers-reduced-motion: reduce)'),
  );

  expect(get('h1').textContent).toBe('textQuest');
  expect(get('[data-story-title]').textContent).toBe(
    privateCrimeMystery.metadata.title,
  );
  expect(get('.start-screen').getAttribute('aria-labelledby'))
    .toBe(get('h1').id);
  expect(get('.start-screen').tagName).toBe('SECTION');
  expect(get('.story-card').getAttribute('aria-labelledby'))
    .toBe(get('[data-story-title]').id);
  expect(get('.story-card .story-description').textContent)
    .toBe(privateCrimeMystery.metadata.description);
  expect(get('.story-card .story-description').textContent)
    .toMatch(/remote radio station/i);
  expect(get('.story-card .story-description').textContent)
    .not.toMatch(/Nia Bell|service key|diverted/i);
  expect(get('[data-start-story]').textContent).toBe('Start story');
  expect(get('#open-saves')).not.toBeNull();
  expect(document.querySelector('.release-footer')?.textContent).toBe(
    'Releasedevelopmentdate not recorded',
  );
  expect(document.activeElement).toBe(get('h1'));
  expect([...get('.start-screen').children].map(
    (element) => element.className,
  )).toEqual(['start-intro', 'story-cards', 'start-saves']);
  expect(narrowStyle).toMatch(
    /main\s*\{[^}]*padding-block:\s*0\.5rem 1rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.start-screen\s*\{[^}]*gap:\s*1\.25rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.story-card\s*\{[^}]*min-height:\s*auto;[^}]*padding:\s*1\.5rem 1\.25rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.story-card::after\s*\{[^}]*content:\s*none;/s,
  );
  expect(narrowStyle).toMatch(
    /\.intro\s*\{[^}]*margin-top:\s*0\.75rem;[^}]*font-size:\s*1\.1rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.story-meta\s*\{[^}]*margin-bottom:\s*0\.75rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.story-description\s*\{[^}]*margin-top:\s*1rem;[^}]*font-size:\s*1\.05rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.story-card button\s*\{[^}]*margin-top:\s*1\.25rem;/s,
  );
});

it('starts, saves, resumes and returns from the private story', async () => {
  get<HTMLButtonElement>('[data-start-story]').click();

  expect(get('h1').textContent).toBe(privateCrimeMystery.metadata.title);
  expect(get('.play-turn-marker').textContent).toBe('Receiving room');
  expect(app.querySelectorAll('h1')).toHaveLength(1);
  expect(get('.play-workspace').getAttribute('aria-labelledby'))
    .toBe(get('.play-history > h2').id);
  expect(get('.play-navigation').getAttribute('aria-label')).toBe(
    'Back to start',
  );
  expect(get('.play-story-details').compareDocumentPosition(
    get('.play-navigation'),
  ) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  const actions = get('.play-header-actions');
  const toggleAction = get<HTMLButtonElement>('.autosave-toggle');
  const backAction = get<HTMLButtonElement>('button.play-navigation');
  expect([...actions.children]).toEqual([toggleAction, backAction]);
  expect(toggleAction.parentElement).toBe(actions);
  expect(backAction.parentElement).toBe(actions);
  expect(toggleAction.classList.contains('play-header-action')).toBe(true);
  expect(backAction.classList.contains('play-header-action')).toBe(true);
  expect(actions.querySelector('form')).toBeNull();
  expect(get<HTMLDetailsElement>('.play-map-drawer').open).toBe(false);
  const narrowStyle = style.slice(
    style.indexOf('@media (max-width: 28rem)'),
    style.indexOf('@media (prefers-reduced-motion: reduce)'),
  );
  expect(get('.play-title').nextElementSibling).toBe(get('.play-masthead'));
  expect(get('.play-masthead').nextElementSibling).toBe(get('.play-screen'));
  expect(get('.play-screen').firstElementChild).toBe(get('.play-workspace'));
  expect(get('.play-history > h2').compareDocumentPosition(
    get('.play-command'),
  ) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  expect(narrowStyle).toMatch(
    /\.play-title\s*\{[^}]*margin-bottom:\s*0\.15rem;[^}]*font-size:\s*clamp\(2\.1rem, 12vw, 2\.9rem\);[^}]*line-height:\s*1\.02;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-masthead\s*\{[^}]*gap:\s*0\.2rem 0\.5rem;[^}]*margin:\s*0;[^}]*padding:\s*0;[^}]*border-bottom:\s*0;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-story-details\s*\{[^}]*gap:\s*0\.1rem 0\.6rem;[^}]*font-size:\s*0\.78rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-header-actions\s*\{[^}]*width:\s*100%;[^}]*flex-wrap:\s*nowrap;[^}]*justify-content:\s*space-between;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-masthead > p:empty\s*\{[^}]*display:\s*none;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-screen\s*\{[^}]*gap:\s*0\.3rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-workspace\s*\{[^}]*padding-block:\s*0;[^}]*border-top-width:\s*0\.3rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-history\s*\{[^}]*margin-top:\s*0;[^}]*padding-top:\s*0;[^}]*border-top:\s*0;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-history > h2\s*\{[^}]*margin-top:\s*0\.3rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-place-name\s*\{[^}]*margin:\s*0\.2rem 0 0\.75rem;[^}]*font-size:\s*clamp\(1\.8rem, 9vw, 2\.5rem\);/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-description p \+ p\s*\{[^}]*margin-top:\s*0\.65rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-objective\s*\{[^}]*margin-top:\s*0\.9rem;[^}]*padding-block:\s*0\.5rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-entry\s*\{[^}]*padding:\s*0\.75rem 0;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-command\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) auto;[^}]*gap:\s*0\.35rem 0\.5rem;[^}]*margin:\s*0\.3rem -0\.1rem 0\.4rem;[^}]*padding:\s*0\.4rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-drawer-summary\s*\{[^}]*padding:\s*0\.65rem 1rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-command-label\s*\{[^}]*position:\s*absolute;[^}]*width:\s*1px;[^}]*height:\s*1px;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-command input\s*\{[^}]*grid-column:\s*1;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-command button\s*\{[^}]*grid-column:\s*2;[^}]*grid-row:\s*1;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-command-hint\s*\{[^}]*position:\s*absolute;[^}]*width:\s*1px;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-narration\s*\{[^}]*font-size:\s*1rem;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-command input,\s*\.play-command button\s*\{[^}]*min-height:\s*2\.75rem;/s,
  );
  expect(style).toMatch(
    /\.play-header-actions\s*\{[^}]*align-items:\s*center;[^}]*justify-content:\s*space-between;/s,
  );
  expect(style).toMatch(
    /\.play-header-action\s*\{[^}]*min-height:\s*2\.75rem;[^}]*padding:\s*0 0\.25rem;[^}]*border:\s*0;[^}]*font-size:\s*0\.85rem;[^}]*line-height:\s*1;/s,
  );
  expect(style).toMatch(
    /\.autosave-switch\s*\{[^}]*width:\s*2rem;[^}]*height:\s*1\.125rem;[^}]*border-radius:\s*999px;/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-navigation-long\s*\{\s*display:\s*none;\s*\}/s,
  );
  expect(narrowStyle).toMatch(
    /\.play-navigation-short\s*\{\s*display:\s*inline;\s*\}/s,
  );
  expect(style).toMatch(
    /\.play-masthead\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) auto auto;[^}]*gap:\s*0\.35rem 1rem;[^}]*margin:\s*0\.75rem 0 1rem;[^}]*padding:\s*0\.55rem 0;/s,
  );
  const toggle = toggleAction;
  expect(toggle.getAttribute('role')).toBe('switch');
  expect(toggle.getAttribute('aria-checked')).toBe('true');
  expect(toggle.getAttribute('aria-label')).toBe('Autosave on');
  expect(toggle.querySelector('.autosave-switch')).not.toBeNull();
  expect(toggle.querySelector('.autosave-label')?.textContent).toBe('Autosave');
  toggle.click();
  expect(toggle.getAttribute('aria-checked')).toBe('false');
  expect(toggle.getAttribute('aria-label')).toBe('Autosave off');
  expect(localStorage.getItem('textquest:autosave-enabled')).toBe('false');
  toggle.click();
  expect(style).toMatch(
    /\.play-history\s*\{[^}]*margin-top:\s*0;[^}]*padding-top:\s*0\.25rem;/s,
  );
  expect(get('.play-workspace').getAttribute('role')).toBe('region');
  expect(get<HTMLFormElement>('.play-command').getAttribute('aria-label'))
    .toBe('Give a command');
  expect(get('.play-command-label').getAttribute('aria-label'))
    .toBe('What do you do?');
  expect(get<HTMLLabelElement>('.play-command-label').htmlFor)
    .toBe('play-command');
  expect(get('.play-command-label-long').textContent).toBe('What do you do?');
  expect(get('.play-command-label-short').textContent).toBe('Command');
  expect(get<HTMLInputElement>('#play-command').placeholder)
    .toBe('Type a command');
  expect(get('#play-response').getAttribute('role')).toBe('status');
  expect(get('.play-command-hint').textContent).toContain('look');
  expect(app.querySelector('.play-recovery-drawer')).toBeNull();
  expect(app.textContent).not.toContain('Recovery points');
  expect(document.activeElement).toBe(get('h1'));
  type('go Control room');
  expect(get('.play-turn-marker').textContent).toBe('Control room');
  expect(app.querySelector('.play-recovery-drawer')).toBeNull();

  await vi.waitFor(() =>
    expect(get('#save-status').textContent).toBe(''));
  expect(app.textContent).not.toContain('Progress saves after each successful command');
  expect(app.textContent).not.toContain('Saved locally');
  expect(app.querySelector('.play-save-drawer')).toBeNull();
  expect(app.querySelector('.autosave-status')).toBeNull();
  expect(get<HTMLElement>('#save-status').hidden).toBe(false);

  const store = createSaveStore(localStorage);
  const entry = store.list().find((item) => item.status === 'ready');
  expect(entry).toMatchObject({
    status: 'ready',
    storyId: privateCrimeMystery.id,
    commandCount: 1,
  });

  get<HTMLButtonElement>('button.play-navigation').click();
  expect(get('h1').textContent).toBe('textQuest');
  expect(document.activeElement).toBe(get('h1'));
  get<HTMLButtonElement>('#open-saves').click();
  expect(get('h1').textContent).toBe('Your saves');
  get<HTMLButtonElement>(
    `button[aria-label="Resume: ${privateCrimeMystery.metadata.title}"]`,
  ).click();

  expect(get('h1').textContent).toBe(privateCrimeMystery.metadata.title);
  expect(get('.play-turn-marker').textContent).toBe('Control room');
  expect(app.querySelector('.play-recovery-drawer')).toBeNull();
  expect([...app.querySelectorAll('.play-typed')].map(
    (node) => node.textContent,
  )).toEqual(['> go Control room']);
  expect(app.querySelector('#save-name')).toBeNull();
  expect(app.querySelector('button[aria-label="Save adventure"]')).toBeNull();
  expect(app.textContent).not.toContain('Save adventure');

  get<HTMLButtonElement>('button.play-navigation').click();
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
  });

  get<HTMLButtonElement>('button.play-navigation').click();
  get<HTMLButtonElement>('#open-saves').click();
  get<HTMLButtonElement>(
    `button[aria-label="Resume: ${privateCrimeMystery.metadata.title}"]`,
  ).click();

  expect(get('.play-turn-marker').textContent).toBe('Receiving room');
  expect(app.querySelector('.play-recovery-drawer')).toBeNull();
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
  expect(get('.play-turn-marker').textContent).toBe('Control room');
  expect(readySaves()).toHaveLength(0);

  write.mockRestore();
  type('undo');
  await vi.waitFor(() => expect(readySaves()).toHaveLength(1));
  expect(createSaveStore(localStorage).load(readySaves()[0].id).commands)
    .toEqual(['go Control room', 'undo']);
});

it('opens play when browser storage blocks the autosave preference', () => {
  const read = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });

  try {
    expect(() => get<HTMLButtonElement>('[data-start-story]').click())
      .not.toThrow();
  } finally {
    read.mockRestore();
  }

  expect(get('h1').textContent).toBe(privateCrimeMystery.metadata.title);
  expect(get('.play-masthead .hint').isConnected).toBe(true);
  expect(get<HTMLButtonElement>('.autosave-toggle').getAttribute('aria-checked'))
    .toBe('true');
  expect(get('.play-masthead .hint').textContent)
    .toContain('Autosave preference could not be read');
  expect(get('.play-masthead .hint').getAttribute('role')).toBe('status');
  type('go Control room');
  expect(get('.play-turn-marker').textContent).toBe('Control room');
});

it('keeps the autosave toggle usable when its preference cannot be saved', () => {
  get<HTMLButtonElement>('[data-start-story]').click();
  const write = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });
  const toggle = get<HTMLButtonElement>('.autosave-toggle');

  try {
    expect(() => toggle.click()).not.toThrow();
  } finally {
    write.mockRestore();
  }
  expect(toggle.getAttribute('aria-checked')).toBe('false');
  expect(toggle.getAttribute('aria-label')).toBe('Autosave off');
  expect(get('.play-masthead .hint').textContent)
    .toContain('Autosave preference could not be saved');
  expect(get('.play-masthead .hint').getAttribute('role')).toBe('status');
  expect(get('.play-turn-marker').textContent).toBe('Receiving room');
});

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
  };
  store.put(entry.id, otherRun);

  type('go Receiving room');

  await vi.waitFor(() => expect(get('#save-status').textContent)
    .toContain('not overwritten'));
  expect(store.load(entry.id)).toEqual(otherRun);
  expect(get('.play-turn-marker').textContent).toBe('Receiving room');

  type('go Control room');
  await vi.waitFor(() => expect(readySaves()).toHaveLength(2));
  expect(store.load(entry.id)).toEqual(otherRun);
  const autosavedCopy = readySaves().find((save) => save.id !== entry.id);
  expect(autosavedCopy?.commandCount).toBe(3);
});

it('preserves recovery history on resume and protects a changed run when restoring', async () => {
  get<HTMLButtonElement>('[data-start-story]').click();
  const storyWorld = {
    ...privateCrimeMystery.world,
    names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    storyFacts: privateCrimeMystery.proof.facts,
    choiceNames: privateCrimeMystery.decisionChoices.map(
      ({ stepId, label, response }) => ({ id: stepId, name: label, response }),
    ),
  };
  const route = [
    ...findWinningCommands(storyWorld).slice(0, -1),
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
