// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  parseShareWord, type AdventureSettings,
} from './adventure-settings';
import type { AdventureWorld } from './adventure-world';
import type { ContentPack } from './content/format';
import { resolveProse } from './content/story';
import { commandHelp } from './engine/commands';
import * as play from './engine/play';
import { selectFixedAdventure } from './fixed-adventures';
import { worldNamesFrom } from './content/world-names';
import { describePlay, playScreenTitle, renderPlayScreen, unplayableMessage } from './play-screen';
import { findWinningCommands } from './solution';
import {
  createSave, exportSaveFile, importSaveFile, MAX_COMMAND_LENGTH, MAX_SAVE_COMMANDS,
  MAX_SAVE_FILE_LENGTH, MAX_SAVE_NAME_LENGTH,
} from './saves';

vi.mock('./fixed-adventures', async (original) => {
  const actual = await original<typeof import('./fixed-adventures')>();
  return {
    ...actual,
    selectFixedAdventure: vi.fn(actual.selectFixedAdventure),
  };
});

vi.mock('./engine/play', async (original) => {
  const actual = await original<typeof import('./engine/play')>();
  return { ...actual, startPlay: vi.fn(actual.startPlay) };
});

// A tiny world that is quick to win, so the ending can be checked.
const tinyWorld: AdventureWorld = {

  startPlaceId: 'gate',
  places: [{ id: 'gate' }, { id: 'old-tower' }],
  exits: [
    { id: 'path', fromPlaceId: 'gate', toPlaceId: 'old-tower', locked: true },
    { id: 'steps', fromPlaceId: 'old-tower', toPlaceId: 'gate', locked: false },
  ],
  items: [{ id: 'brass-key', placeId: 'gate' }, { id: 'hidden-gem', placeId: 'old-tower' }],
  clues: [{ id: 'carved-note', placeId: 'gate' }, { id: 'hidden-note', placeId: 'old-tower' }],
  solution: {
    steps: [{
      id: 'open-path', placeId: 'gate', conditions: { itemsHeld: ['brass-key'] },
      effects: [{ kind: 'unlock-exit', exitId: 'path' }],
    }],
    goal: { placeId: 'old-tower', conditions: { stepsDone: ['open-path'] } },
  },
};

const tinyPack: ContentPack = {

  genre: 'cosy-mystery',
  startPlaceId: 'gate',
  places: [
    { id: 'gate', name: 'gate', description: [] },
    { id: 'old-tower', name: 'old tower', description: [] },
  ],
  exits: [],
  characters: [{
    id: 'keeper', name: 'The old keeper', placeId: 'gate',
    description: ['The keeper holds a lamp.'],
    motive: ['She wants ', { kind: 'item', id: 'hidden-gem' }, ' kept safe.'],
    conversations: [{
      id: 'situation',
      label: 'The lost lamp',
      aliases: ['lamp', 'lost lamp'],
      response: ['The lamp went out at the old tower. Try taking the brass key.'],
    }],
  }],
  items: [
    { id: 'brass-key', placeId: 'gate', name: 'brass key', description: [] },
    { id: 'hidden-gem', placeId: 'remote-room', name: 'quiet gem', description: ['It glimmers softly.'] },
  ],
  clues: [
    { id: 'carved-note', placeId: 'gate', name: 'carved note', text: [] },
    { id: 'hidden-note', placeId: 'old-tower', name: 'hidden note', text: ['It names the unseen garden.'] },
  ],
  puzzles: [{
    id: 'open-path', placeId: 'gate', family: 'use-item',
    prompt: ['Try ', { kind: 'item', id: 'brass-key' }, '.'],
    completion: ['The way is open.'],
  }],
  optionalDiscoveries: [],
  plots: [{
    id: 'tiny', name: 'Tiny adventure',
    introduction: ['Find ', { kind: 'item', id: 'hidden-gem' }, ' and ', { kind: 'clue', id: 'hidden-note' }, '.'],
    lengths: {
      short: { placeIds: ['gate', 'old-tower'], requiredStepIds: [] },
      medium: { placeIds: ['gate', 'old-tower'], requiredStepIds: [] },
      long: { placeIds: ['gate', 'old-tower'], requiredStepIds: [] },
    },
    dependencies: {}, endingIds: ['plain-ending', 'key-ending', 'unmatched-ending'],
  }],
  endings: [
    { id: 'plain-ending', conditions: {}, text: ['A plain ending.'] },
    { id: 'key-ending', conditions: { itemsHeld: ['brass-key'] }, text: ['A good ending.'] },
    { id: 'unmatched-ending', conditions: { placesVisited: ['missing-place'] }, text: ['Never shown.'] },
  ],
  solution: { steps: [], goal: { placeId: 'old-tower', conditions: {} } },
};

function settingsFor(): AdventureSettings {
  return parseShareWord('silverteapot-short');
}

function mockFixedAdventure(world: AdventureWorld, pack: ContentPack = tinyPack): void {
  const selected = selectFixedAdventure(settingsFor());
  vi.mocked(selectFixedAdventure).mockReturnValueOnce({
    ...selected,
    pack,
    plot: pack.plots[0],
    world,
    proof: {
      ...selected.proof,
      objective: {
        text: 'Complete the required clues and reach the agreed goal.',
        factIds: selected.proof.objective.factIds,
      },
    },
  });
}

function renderTiny(): HTMLElement {
  mockFixedAdventure(tinyWorld);
  const target = document.createElement('main');
  document.body.append(target);
  renderPlayScreen(target, settingsFor());
  return target;
}

function type(target: HTMLElement, command: string): void {
  const input = target.querySelector<HTMLInputElement>('#play-command')!;
  input.value = command;
  target.querySelector('form')!.requestSubmit();
}

const text = (target: HTMLElement, selector: string) =>
  [...target.querySelectorAll(selector)].map((node) => node.textContent);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  document.body.replaceChildren();
});

describe('describePlay', () => {
  it('names the place, carried items and found clues without changing the state', () => {
    const state = play.startPlay(tinyWorld);
    const before = structuredClone(state);

    expect(describePlay(tinyWorld, state)).toEqual({
      placeName: 'gate',
      placeText: expect.stringContaining('You are at the gate.'),
      inventory: [],
      clues: ['carved note'],
      turns: 0,
      ended: false,
    });
    expect(state).toEqual(before);
  });
});

describe('renderPlayScreen', () => {
  it('maps visited routes without exposing locked or unvisited exits and replays map travel', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    const world: AdventureWorld = {
      ...tinyWorld,
      places: [{ id: 'gate' }, { id: 'old-tower' }, { id: 'garden' }, { id: 'secret-room' }],
      exits: [
        { id: 'gate-tower', fromPlaceId: 'gate', toPlaceId: 'old-tower', locked: false },
        { id: 'tower-gate', fromPlaceId: 'old-tower', toPlaceId: 'gate', locked: false },
        { id: 'tower-garden', fromPlaceId: 'old-tower', toPlaceId: 'garden', locked: false },
        { id: 'garden-gate', fromPlaceId: 'garden', toPlaceId: 'gate', locked: false },
        { id: 'garden-tower', fromPlaceId: 'garden', toPlaceId: 'old-tower', locked: true },
        { id: 'garden-secret', fromPlaceId: 'garden', toPlaceId: 'secret-room', locked: false },
      ],
      items: [], clues: [],
      solution: { steps: [], goal: { placeId: 'secret-room', conditions: {} } },
    };
    const pack: ContentPack = {
      ...tinyPack,
      places: [...tinyPack.places,
        { id: 'garden', name: 'garden', description: [] },
        { id: 'secret-room', name: 'secret room', description: [] }],
    };
    mockFixedAdventure(world, pack);
    const target = document.createElement('main');
    const onCommand = vi.fn();
    renderPlayScreen(target, settingsFor(), { onCommand });
    const map = target.querySelector<HTMLElement>('.play-map')!;

    expect(map.textContent).toContain('gate (current Place)');
    expect(map.textContent).toContain('1 Place explored');
    expect(map.innerHTML).not.toMatch(/old tower|garden|secret room/i);
    expect(map.querySelectorAll('button')).toHaveLength(0);
    expect(map.querySelectorAll('.play-map-routes line')).toHaveLength(0);

    type(target, 'go old tower');
    expect(map.textContent).toContain('old tower (current Place)');
    expect(map.innerHTML).not.toMatch(/garden|secret room/i);
    expect(map.querySelector('button')?.getAttribute('aria-label')).toBe('Go to gate');
    expect(map.querySelectorAll('.play-map-routes line')).toHaveLength(2);

    type(target, 'go garden');
    expect(map.textContent).toContain('garden (current Place)');
    expect(map.textContent).toContain('old tower');
    expect(map.innerHTML).not.toMatch(/secret room/i);
    expect(map.querySelectorAll('.play-map-routes line')).toHaveLength(4);
    expect(map.textContent).toContain('Open routes from garden: gate.');
    expect(map.querySelectorAll('button')).toHaveLength(1);
    const position = (name: string) => {
      const node = [...map.querySelectorAll<HTMLElement>('.play-map-node')]
        .find((entry) => entry.querySelector('strong')?.textContent === name)!;
      return { x: Number.parseFloat(node.style.left), y: Number.parseFloat(node.style.top) };
    };
    const hasRoute = (from: string, to: string) => {
      const start = position(from);
      const end = position(to);
      return [...map.querySelectorAll<SVGLineElement>('.play-map-routes line')].some((line) => {
        const x1 = Number(line.getAttribute('x1'));
        const y1 = Number(line.getAttribute('y1'));
        const x2 = Number(line.getAttribute('x2'));
        const y2 = Number(line.getAttribute('y2'));
        return Math.hypot(x1 - start.x, y1 - start.y) < 90
          && Math.hypot(x2 - end.x, y2 - end.y) < 90
          && line.getAttribute('marker-end') === 'url(#play-map-arrow)';
      });
    };
    expect(hasRoute('gate', 'old tower')).toBe(true);
    expect(hasRoute('old tower', 'gate')).toBe(true);
    expect(hasRoute('old tower', 'garden')).toBe(true);
    expect(hasRoute('garden', 'gate')).toBe(true);
    expect(hasRoute('garden', 'old tower')).toBe(false);
    const scroll = map.querySelector<HTMLElement>('.play-map-scroll')!;
    Object.defineProperty(scroll, 'clientWidth', { value: 180 });
    frames.at(-1)!(0);
    const currentX = Number.parseFloat(map.querySelector<HTMLElement>('.play-map-current')!.style.left);
    expect(scroll.scrollLeft).toBeGreaterThan(0);
    expect(currentX).toBeGreaterThanOrEqual(scroll.scrollLeft);
    expect(currentX).toBeLessThanOrEqual(scroll.scrollLeft + scroll.clientWidth);
    const gate = map.querySelector<HTMLButtonElement>('button')!;
    expect(gate.type).toBe('button');
    gate.click();
    expect(map.textContent).toContain('gate (current Place)');
    expect(map.textContent).toContain('old tower');
    expect(map.textContent).toContain('garden');
    expect(map.querySelectorAll('.play-map-node')).toHaveLength(3);
    expect(map.textContent).toContain('3 Places explored');
    expect(onCommand).toHaveBeenLastCalledWith(
      ['go old tower', 'go garden', 'go gate'],
      ['content-forgiving', 'content-forgiving', 'content-forgiving'],
    );

    type(target, 'undo');
    expect(map.textContent).toContain('garden (current Place)');
    expect(map.innerHTML).not.toMatch(/secret room/i);
    const gardenMap = map.innerHTML;
    type(target, 'undo');
    expect(map.textContent).toContain('old tower (current Place)');
    expect(map.innerHTML).not.toMatch(/garden|secret room/i);

    mockFixedAdventure(world, pack);
    const replayed = document.createElement('main');
    renderPlayScreen(replayed, settingsFor(), {
      commands: ['go old tower', 'go garden', 'go gate', 'undo'],
      commandModes: ['content', 'content', 'content', 'content'],
    });
    expect(replayed.querySelector('.play-map')?.innerHTML).toBe(gardenMap);
  });

  it('keeps a long visited route scrollable around the current Place', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    const places = Array.from({ length: 24 }, (_, index) => ({ id: `place-${index}` }));
    const world: AdventureWorld = {
      ...tinyWorld,
      startPlaceId: 'place-0',
      places,
      exits: places.slice(1).map(({ id }, index) => ({
        id: `route-${index}`, fromPlaceId: places[index].id, toPlaceId: id, locked: false,
      })),
      items: [],
      clues: [],
      solution: { steps: [], goal: { placeId: 'place-23', conditions: {} } },
    };
    const pack: ContentPack = {
      ...tinyPack,
      startPlaceId: 'place-0',
      places: places.map(({ id }, index) => ({ id, name: `Room ${index}`, description: [] })),
      items: [], clues: [], characters: [], puzzles: [],
    };
    mockFixedAdventure(world, pack);
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor(), {
      commands: places.slice(1).map((_, index) => `go Room ${index + 1}`),
      commandModes: places.slice(1).map(() => 'content'),
    });
    const map = target.querySelector<HTMLElement>('.play-map')!;
    const scroll = map.querySelector<HTMLElement>('.play-map-scroll')!;
    Object.defineProperties(scroll, { clientWidth: { value: 180 }, clientHeight: { value: 300 } });
    frames.at(-1)!(0);
    const currentY = Number.parseFloat(map.querySelector<HTMLElement>('.play-map-current')!.style.top);

    expect(map.querySelectorAll('.play-map-node')).toHaveLength(24);
    expect(map.querySelectorAll('.play-map-routes line')).toHaveLength(23);
    expect(scroll.scrollTop).toBeGreaterThan(0);
    expect(currentY).toBeGreaterThanOrEqual(scroll.scrollTop);
    expect(currentY).toBeLessThanOrEqual(scroll.scrollTop + scroll.clientHeight);
  });

  it('starts a fixed Adventure map without exposing unvisited Places', () => {
    const fixed = selectFixedAdventure(settingsFor());
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());
    const map = target.querySelector('.play-map')!;
    const start = fixed.pack.places.find(({ id }) => id === fixed.world.startPlaceId)!;

    expect(map.textContent).toContain(`${start.name} (current Place)`);
    expect(map.querySelectorAll('button')).toHaveLength(0);
    for (const place of fixed.pack.places.filter(({ id }) => id !== fixed.world.startPlaceId)) {
      expect(map.textContent).not.toContain(place.name);
    }
  });

  it('shows the plotted objective on the play screen', () => {
    const target = renderTiny();
    expect(target.querySelector('.play-objective')?.textContent)
      .toBe('Objective: Complete the required clues and reach the agreed goal.');
  });

  it('keeps the objective visible after commands and undo', () => {
    const target = renderTiny();
    const objective = target.querySelector('.play-objective')?.textContent;
    expect(objective)
      .toBe('Objective: Complete the required clues and reach the agreed goal.');

    type(target, 'take brass key');
    expect(target.querySelector('.play-objective')?.textContent).toBe(objective);
    type(target, 'undo');
    expect(target.querySelector('.play-objective')?.textContent).toBe(objective);
  });
  it('resets, steps and runs an explicit solution route', () => {
    vi.stubEnv('VITE_SOLUTION_MODE', '1');
    mockFixedAdventure(tinyWorld);
    const onCommand = vi.fn();
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settingsFor(), { onCommand });

    const status = target.querySelector('.solution-panel [role="status"]');
    expect(status?.getAttribute('aria-live')).toBe('polite');
    const [reset, step, run] = [...target.querySelectorAll<HTMLButtonElement>('.solution-panel button')];
    step.click();
    expect(target.querySelectorAll('.play-entry')).toHaveLength(1);
    reset.click();
    expect(target.querySelectorAll('.play-entry')).toHaveLength(0);
    expect(step.disabled).toBe(false);
    expect(run.disabled).toBe(false);
    run.click();
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(step.disabled).toBe(true);
    expect(run.disabled).toBe(true);
    expect(onCommand).not.toHaveBeenCalled();
  });

  it('rederives solution controls after a manual command', () => {
    vi.stubEnv('VITE_SOLUTION_MODE', '1');
    mockFixedAdventure(tinyWorld);
    const onCommand = vi.fn();
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settingsFor(), { onCommand });

    type(target, 'take brass key');
    const status = target.querySelector('.solution-panel [role="status"]');
    expect(status?.textContent).toContain('Solution route refreshed');
    const run = [...target.querySelectorAll<HTMLButtonElement>('.solution-panel button')][2];
    run.click();
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
  });

  it('shows rejected control characters visibly and clears the error on valid play', () => {
    const target = renderTiny();
    type(target, 'look\taround');
    const response = target.querySelector<HTMLElement>('#play-response')!;
    expect(response.textContent).toContain('plain text');
    expect(response.classList.contains('visually-hidden')).toBe(false);
    expect(response.getAttribute('aria-live')).toBe('polite');
    expect(target.querySelector('.play-command')!.nextElementSibling).toBe(response);
    expect(response.parentElement?.nextElementSibling).toBe(target.querySelector('.play-map'));
    expect(response.parentElement?.nextElementSibling?.nextElementSibling)
      .toBe(target.querySelector('.play-sidebar'));
    expect(target.querySelectorAll('[aria-live]')).toHaveLength(1);
    expect(target.querySelectorAll('.play-entry')).toHaveLength(0);
    type(target, 'look');
    expect(response.classList.contains('visually-hidden')).toBe(true);
    expect(response.textContent).not.toContain('plain text');
    expect(target.querySelectorAll('.play-entry')).toHaveLength(1);
    expect(target.querySelector('#play-command')!.hasAttribute('aria-invalid')).toBe(false);
  });

  it.each([MAX_SAVE_COMMANDS - 1, MAX_SAVE_COMMANDS])('replays %i commands and blocks input beyond the save count limit', (count) => {
    // Check the real history/guard without attaching ten thousand log entries.
    const append = vi.spyOn(HTMLOListElement.prototype, 'append').mockImplementation(() => undefined);
    const execute = vi.spyOn(play, 'playCommand');
    // The boundary needs all commands, but not a puzzle or a large target list.
    mockFixedAdventure({
      ...tinyWorld, places: [{ id: 'gate' }], exits: [], items: [], clues: [],
      solution: { steps: [], goal: { placeId: 'gate', conditions: {} } },
    });
    const target = document.createElement('main');
    document.body.append(target);
    const commands = Array<string>(count).fill('');
    const onCommand = vi.fn();
    const settings = settingsFor();
    renderPlayScreen(target, settings, {
      commands, commandModes: Array<play.CommandReplayMode>(count).fill('id'), onCommand,
    });
    if (count < MAX_SAVE_COMMANDS) type(target, 'look');
    const recorded = count < MAX_SAVE_COMMANDS ? onCommand.mock.calls[0][0] : commands;
    const modes: play.CommandReplayMode[] = count < MAX_SAVE_COMMANDS
      ? onCommand.mock.calls[0][1] : Array<play.CommandReplayMode>(count).fill('id');
    expect(recorded).toHaveLength(MAX_SAVE_COMMANDS);
    expect(() => exportSaveFile(createSave('My trip', settings, recorded, new Date(), modes))).not.toThrow();
    const executions = execute.mock.calls.length;
    expect(append).toHaveBeenCalledTimes(MAX_SAVE_COMMANDS);
    for (const command of ['look', 'undo']) {
      type(target, command);
      expect(execute).toHaveBeenCalledTimes(executions);
      expect(append).toHaveBeenCalledTimes(MAX_SAVE_COMMANDS);
      expect(onCommand).toHaveBeenCalledTimes(MAX_SAVE_COMMANDS - count);
      expect(text(target, '#play-response')[0]).toContain('save command limit');
      expect(target.querySelector('#play-response')!.classList.contains('visually-hidden')).toBe(false);
      expect(document.activeElement).toBe(target.querySelector('#play-command'));
      expect(target.querySelector('#play-command')!.getAttribute('aria-invalid')).toBe('true');
    }
  }, 30_000);

  it('counts escaped JSON at the file boundary and keeps rejected input out of history', () => {
    const settings = settingsFor();
    const name = '\ud800'.repeat(MAX_SAVE_NAME_LENGTH);
    const fullCommand = '\ud800'.repeat(MAX_COMMAND_LENGTH);
    const commands = Array<string>(900).fill(fullCommand);
    const modes = Array<play.CommandReplayMode>(commands.length).fill('id');
    const size = (values: readonly string[], replayModes: readonly play.CommandReplayMode[]) =>
      JSON.stringify(createSave(name, settings, values, new Date(), replayModes), null, 2).length;
    const baseSize = size([...commands, '', 'look'], [...modes, 'id', 'content-forgiving']);
    const nextSize = size([...commands, fullCommand, '', 'look'], [...modes, 'id', 'id', 'content-forgiving']);
    expect(baseSize).toBeLessThan(MAX_SAVE_FILE_LENGTH);
    const entrySize = nextSize - baseSize;
    const fullEntries = Math.floor((MAX_SAVE_FILE_LENGTH - baseSize) / entrySize);
    for (let index = 0; index < fullEntries; index += 1) {
      commands.push(fullCommand);
      modes.push('id');
    }
    let fillerSize = MAX_SAVE_FILE_LENGTH - size([...commands, '', 'look'], [...modes, 'id', 'content-forgiving']);
    const exactContent = (length: number): string | undefined => {
      for (let surrogateCount = 0; surrogateCount <= MAX_COMMAND_LENGTH; surrogateCount += 1) {
        for (let slashCount = 0; slashCount + surrogateCount <= MAX_COMMAND_LENGTH; slashCount += 1) {
          const plainCount = length - surrogateCount * 6 - slashCount * 2;
          if (plainCount >= 0 && plainCount + slashCount + surrogateCount <= MAX_COMMAND_LENGTH) {
            return 'a'.repeat(plainCount) + '\\'.repeat(slashCount) + '\ud800'.repeat(surrogateCount);
          }
        }
      }
      return undefined;
    };
    let filler = exactContent(fillerSize);
    while (filler === undefined) {
      const modeIndex = modes.lastIndexOf('id');
      if (modeIndex < 0) throw new Error('Could not construct an exact-size save fixture.');
      modes[modeIndex] = 'content';
      fillerSize -= 5;
      filler = exactContent(fillerSize);
    }
    if (filler === '') {
      commands[0] = `a${commands[0].slice(1)}`;
      fillerSize += 5;
      filler = exactContent(fillerSize)!;
    }
    commands.push(filler);
    modes.push('id');
    expect(size([...commands, 'look'], [...modes, 'content-forgiving'])).toBe(MAX_SAVE_FILE_LENGTH);

    const append = vi.spyOn(HTMLOListElement.prototype, 'append').mockImplementation(() => undefined);
    const execute = vi.spyOn(play, 'playCommand').mockImplementation((_world, state) => ({
      state, message: 'A saved command was replayed.',
    }));
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    document.body.append(target);
    const onCommand = vi.fn();
    renderPlayScreen(target, settings, { commands, commandModes: modes, onCommand });
    type(target, 'look');
    expect(onCommand).toHaveBeenCalledOnce();
    expect(append).toHaveBeenCalledTimes(commands.length + 1);
    const executions = execute.mock.calls.length;
    const recorded = onCommand.mock.calls[0][0];
    const recordedModes = onCommand.mock.calls[0][1];
    expect(recordedModes).toEqual([...modes, 'content-forgiving']);
    expect(exportSaveFile(createSave(name, settings, recorded, new Date(), recordedModes)))
      .toHaveLength(MAX_SAVE_FILE_LENGTH);
    expect(target.querySelector('#play-command')!.hasAttribute('aria-invalid')).toBe(false);
    expect(target.querySelector('#play-response')!.classList.contains('visually-hidden')).toBe(true);
    type(target, 'look');
    expect(onCommand).toHaveBeenCalledOnce();
    expect(execute).toHaveBeenCalledTimes(executions);
    expect(append).toHaveBeenCalledTimes(recorded.length);
    expect(text(target, '#play-response')[0]).toContain('save file limit');
    type(target, 'undo');
    expect(onCommand).toHaveBeenCalledOnce();
    expect(text(target, '#play-response')[0]).toContain('save file limit');
    expect(target.querySelector('#play-response')!.classList.contains('visually-hidden')).toBe(false);
    expect(append).toHaveBeenCalledTimes(recorded.length);
    const shortNameSave = createSave('A', settings, recorded, new Date(), recordedModes);
    expect(exportSaveFile(shortNameSave)).toHaveLength(MAX_SAVE_FILE_LENGTH - 359);
    // A released near-limit save can still replay even without the reserved name space.
    const shortHistory = [...recorded, 'look'];
    const shortModes = [...recordedModes, 'id'] as const;
    expect(() => exportSaveFile(createSave('A', settings, shortHistory, new Date(), shortModes))).not.toThrow();
    mockFixedAdventure(tinyWorld);
    const resumed = document.createElement('main');
    document.body.append(resumed);
    const resumedCommand = vi.fn();
    renderPlayScreen(resumed, settings, {
      commands: shortHistory, commandModes: shortModes, onCommand: resumedCommand,
    });
    expect(append).toHaveBeenCalledTimes(recorded.length + shortHistory.length);
    type(resumed, 'look');
    expect(resumedCommand).not.toHaveBeenCalled();
    expect(append).toHaveBeenCalledTimes(recorded.length + shortHistory.length);
    expect(text(resumed, '#play-response')[0]).toContain('save file limit');
    expect(() => exportSaveFile(createSave('A', settings, shortHistory, new Date(), shortModes))).not.toThrow();
  }, 15_000);

  it('shows a fixed world with a labelled command box and empty log', () => {
    const settings = settingsFor();
    const target = document.createElement('main');

    renderPlayScreen(target, settings);

    const selected = selectFixedAdventure(settings);
    const named = {
      ...selected.world,
      names: worldNamesFrom(selected.pack, selected.world),
    };
    const view = describePlay(named, play.startPlay(named));
    expect(target.querySelector('.play-place-name')?.textContent).toBe(view.placeName);
    expect(target.querySelector('label')?.textContent).toBe('What do you do?');
    expect(target.querySelector<HTMLLabelElement>('label')?.htmlFor).toBe('play-command');
    expect(target.querySelector('.play-log')?.children).toHaveLength(0);
    expect(target.querySelector('.play-history-empty')?.textContent)
      .toContain('Your commands and the story’s responses');
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(true);
  });

  it('runs typed commands, logs them and announces each response', () => {
    const target = renderTiny();

    expect(target.querySelector('.play-story')?.textContent).toBe('Try brass key.');
    type(target, '  take brass key ');

    expect(text(target, '.play-typed')).toEqual(['> take brass key']);
    expect(target.querySelector('[aria-live="polite"]')?.textContent)
      .toMatch(/brass key/);
    expect(text(target, '.play-sidebar ul')[0]).toBe('brass key');
    expect(target.querySelector('.play-story')?.textContent).toBe('Try brass key.');
    expect(target.querySelector<HTMLElement>('.play-history-empty')?.hidden).toBe(true);
    expect(target.querySelector('.play-sidebar > p')?.textContent).toBe('Turns taken: 1');
    expect(target.querySelector<HTMLInputElement>('#play-command')?.value).toBe('');
  });

  it('keeps failed input visible and saves only accepted forgiving commands', () => {
    mockFixedAdventure(tinyWorld, {
      ...tinyPack,
      characters: [
        { id: 'mara', name: 'Mara Vale', placeId: 'gate', description: [], motive: [] },
        { id: 'mary', name: 'Mary Lane', placeId: 'gate', description: [], motive: [] },
      ],
    });
    const target = document.createElement('main');
    document.body.append(target);
    const onCommand = vi.fn();
    renderPlayScreen(target, settingsFor(), { onCommand });
    const input = target.querySelector<HTMLInputElement>('#play-command')!;

    type(target, 'speak to maru');
    expect(input.value).toBe('speak to maru');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(target.querySelector('#play-response')?.textContent).toContain('Which one');
    expect(target.querySelector('.play-sidebar > p')?.textContent).toBe('Turns taken: 0');
    expect(onCommand).not.toHaveBeenCalled();

    type(target, 'use brass key');
    expect(input.value).toBe('use brass key');
    expect(onCommand).not.toHaveBeenCalled();
    type(target, 'grab brass kee');
    expect(input.value).toBe('');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(onCommand).toHaveBeenLastCalledWith(['grab brass kee'], ['content-forgiving']);
    expect(text(target, '.play-sidebar ul')[0]).toBe('brass key');
  });

  it('records a shown Clue while keeping hidden evidence requests recoverable', () => {
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    const onCommand = vi.fn();
    renderPlayScreen(target, settingsFor(), { onCommand });
    const input = target.querySelector<HTMLInputElement>('#play-command')!;

    type(target, 'show carved not to old keeper');
    expect(input.value).toBe('');
    expect(target.querySelector('#play-response')?.textContent)
      .toContain('show the carved note to the old keeper');
    expect(target.querySelector('.play-sidebar > p')?.textContent).toBe('Turns taken: 0');
    expect(onCommand).toHaveBeenCalledWith(
      ['show carved not to old keeper'], ['content-forgiving'],
    );

    type(target, 'show hidden note to keeper');
    expect(input.value).toBe('show hidden note to keeper');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(target.querySelector('#play-response')?.textContent).not.toContain('hidden note');
    expect(onCommand).toHaveBeenCalledTimes(1);
  });

  it('accepts a near item name when returning it to a generic destination', () => {
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    const onCommand = vi.fn();
    renderPlayScreen(target, settingsFor(), { onCommand });

    type(target, 'take brass key');
    type(target, 'return brass kee to stand');
    expect(target.querySelector<HTMLInputElement>('#play-command')?.value).toBe('');
    expect(target.querySelector('.play-log')?.textContent).toContain('The way is open.');
    expect(onCommand).toHaveBeenLastCalledWith(
      ['take brass key', 'return brass kee to stand'], ['content-forgiving', 'content-forgiving'],
    );
  });

  it('replays old failed commands exactly and new forgiving commands with their saved mode', () => {
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor(), {
      commands: ['take brass kee', 'grab brass kee'],
      commandModes: ['content', 'content-forgiving'],
    });
    expect(text(target, '.play-sidebar ul')[0]).toBe('brass key');
    expect(target.querySelector('.play-sidebar > p')?.textContent).toBe('Turns taken: 1');
    expect(text(target, '.play-entry p:not(.play-typed)')[0]).toContain('not one you have discovered');
  });

  it('does not reveal hidden names in a rejected correction', () => {
    const target = renderTiny();
    const input = target.querySelector<HTMLInputElement>('#play-command')!;
    type(target, 'take quiet gem');
    expect(input.value).toBe('take quiet gem');
    const response = target.querySelector('#play-response')?.textContent ?? '';
    expect(response).not.toContain('quiet gem');
    expect(response).not.toContain('hidden note');
    expect(target.querySelector('.play-sidebar > p')?.textContent).toBe('Turns taken: 0');
  });

  it('redacts a hidden name inside a suggested visible name in the live correction', () => {
    mockFixedAdventure(tinyWorld, {
      ...tinyPack,
      items: tinyPack.items.map((item) =>
        item.id === 'brass-key' ? { ...item, name: 'quiet gem bag' } : item),
    });
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());
    type(target, 'take quiet gem box');
    expect(target.querySelector('#play-response')?.textContent).toContain('Try something bag');
    expect(target.querySelector('#play-response')?.textContent).not.toContain('quiet gem');
    expect(text(target, '.play-entry p:not(.play-typed)').at(-1)).not.toContain('quiet gem');
    expect(target.querySelector<HTMLInputElement>('#play-command')?.value).toBe('take quiet gem box');
  });

  it.each([
    {
      shareWord: 'silverteapot-short',
      commands: ['look at the prize stand', 'go Primrose tea room', 'talk to Mabel'],
      expectedResponses: {
        'look at the prize stand': 'The stand is empty',
        'talk to Mabel': 'Mabel greets you',
      },
    },
    {
      shareWord: 'bramblebell-short',
      commands: [
        'look at the handbell stand', 'go Baker kitchen',
        'talk to Ada', 'inspect the bun tray',
      ],
      expectedResponses: {
        'look at the handbell stand': 'The handbell is missing from its stand',
        'talk to Ada': 'Ada Purl greets you',
        'inspect the bun tray': 'tray of buns',
      },
    },
    {
      shareWord: 'disruptedevent-short',
      commands: [
        'talk to etta', 'talk to organiser', 'go Bandstand', 'look at canopy',
        'go Bakehouse', 'talk to pip', 'talk to baker', 'look at the cake tray',
      ],
      expectedResponses: {
        'talk to etta': 'Etta Mallow greets you',
        'talk to organiser': 'Etta Mallow greets you',
        'look at canopy': 'The canopy is closed',
        'talk to pip': 'Pip Alder greets you',
        'talk to baker': 'Pip Alder greets you',
        'look at the cake tray': 'tray of apricot buns',
      },
    },
  ])('accepts natural names and room details in $shareWord', ({
    shareWord, commands, expectedResponses,
  }) => {
    const target = document.createElement('main');
    renderPlayScreen(target, parseShareWord(shareWord));
    for (const command of commands) {
      type(target, command);
      const response = text(target, '.play-entry p:not(.play-typed)').at(-1) ?? '';
      const expected = expectedResponses[command as keyof typeof expectedResponses];
      if (expected) expect(response).toContain(expected);
      expect(response).not.toContain('not one you have discovered');
    }
  });

  it('keeps an awarded written item readable in Inventory', () => {
    const target = document.createElement('main');
    const commands = [
      'go bandstand', 'take jammy note', 'go bakehouse', 'use jammy note',
      'go orchard lane', 'go repair bench', 'use broken caster',
    ];
    renderPlayScreen(target, parseShareWord('disruptedevent-short'), {
      commands, commandModes: commands.map(() => 'id'),
    });
    const row = [...target.querySelectorAll('.play-sidebar ul li')]
      .find((entry) => entry.querySelector('strong')?.textContent === 'Equipment-shed chit');
    expect(row?.querySelector('p')?.textContent)
      .toBe('Equipment-shed chit: borrowed crank left in the crisis box. Signed by Pip.');
  });

  it('supports help, hint and undo, and ignores blank input', () => {
    const target = renderTiny();

    type(target, '   ');
    type(target, 'help');
    type(target, 'hint');
    type(target, 'take brass key');
    type(target, 'undo');

    expect(text(target, '.play-typed')).toEqual(['> help', '> hint', '> take brass key', '> undo']);
    const responses = text(target, '.play-entry p:not(.play-typed)');
    expect(responses[0]).toBe(commandHelp);
    expect(responses[1]).not.toBe('');
    expect(responses[3]).toBe('You undo your last turn.');
    expect(text(target, '.play-sidebar ul')[0]).toBe('You are not carrying anything.');
  });

  it('progresses hints and keeps the final hint spoiler-free', () => {
    const target = renderTiny();

    type(target, 'hint');
    type(target, 'hint');
    type(target, 'hint');

    const responses = text(target, '.play-entry p:not(.play-typed)');
    expect(responses.at(-3)).toContain('Case progress: 0 of 4 facts proved.');
    expect(responses.at(-2)).toContain('The brass key is nearby');
    expect(responses.at(-1)).toBe('Try taking the brass key.');
    expect(responses.join(' ')).not.toContain('hidden gem');
  });

  it('keeps focus and announces each new hint stage', () => {
    const target = renderTiny();
    const input = target.querySelector<HTMLInputElement>('#play-command')!;
    const announcer = target.querySelector('[aria-live="polite"]')!;
    target.querySelector('button')!.focus();

    type(target, 'hint');
    const first = announcer.firstChild;
    type(target, 'hint');

    expect(document.activeElement).toBe(input);
    expect(announcer.children).toHaveLength(1);
    expect(announcer.firstChild).not.toBe(first);
    expect(announcer.textContent)
      .toContain('The brass key is nearby');
  });

  it('shows the ending when the goal is reached and hides it again after undo', () => {
    const target = renderTiny();
    const ending = target.querySelector<HTMLElement>('.play-ending')!;

    type(target, 'take brass key');
    type(target, 'use brass key');
    expect(target.querySelector('.play-story')?.textContent).toBe('The way is open.');
    type(target, 'go to old tower');

    expect(ending.hidden).toBe(false);
    expect(ending.textContent).toContain('You reached your goal in 3 turns.');
    expect(ending.textContent).toContain('A good ending.');
    expect(ending.textContent).not.toContain('Never shown.');
    expect(target.querySelector('.play-place-name')?.textContent).toBe('old tower');
    expect(target.querySelector('.play-log')?.textContent).toContain('The way is open.');
    expect(target.querySelector('.play-log')?.textContent).toContain('A good ending.');

    type(target, 'undo');
    expect(ending.hidden).toBe(true);
  });

  it('uses completed choice groups when selecting the rendered Ending', () => {
    const choiceWorld: AdventureWorld = {
      ...tinyWorld,
      solution: {
        ...tinyWorld.solution,
        steps: [
          ...tinyWorld.solution.steps,
          {
            id: 'kind-response', placeId: 'gate', conditions: {},
            effects: [], choiceId: 'response-tone',
          },
          {
            id: 'formal-response', placeId: 'gate', conditions: {},
            effects: [], choiceId: 'response-tone',
          },
        ],
      },
    };
    const choicePack: ContentPack = {
      ...tinyPack,
      solution: choiceWorld.solution,
      plots: [{
        ...tinyPack.plots[0],
        endingIds: ['plain-ending', 'choice-ending'],
      }],
      endings: [
        { id: 'plain-ending', conditions: {}, text: ['The plain Ending.'] },
        {
          id: 'choice-ending',
          conditions: { choicesMade: ['response-tone'] },
          text: ['The response Ending.'],
        },
      ],
    };
    const renderRoute = (choose: boolean): HTMLElement => {
      mockFixedAdventure(choiceWorld, choicePack);
      const target = document.createElement('main');
      document.body.append(target);
      renderPlayScreen(target, settingsFor());
      if (choose) type(target, 'choose choice 1');
      type(target, 'take brass key');
      type(target, 'use brass key');
      type(target, 'go old tower');
      return target;
    };

    expect(renderRoute(false).querySelector('.play-authored-ending')?.textContent)
      .toBe('The plain Ending.');
    expect(renderRoute(true).querySelector('.play-authored-ending')?.textContent)
      .toBe('The response Ending.');
  });

  it('shows case progress from completed Story facts and keeps pending claims hidden', () => {
    const selected = selectFixedAdventure(settingsFor());
    vi.mocked(selectFixedAdventure).mockReturnValueOnce({
      ...selected,
      pack: tinyPack,
      plot: tinyPack.plots[0],
      world: tinyWorld,
      proof: {
        ...selected.proof,
        facts: [{
          id: 'path-open',
          claim: 'The secret path is now open.',
          sourceStepId: 'open-path',
          question: 'Can the way be opened?',
        }],
      },
    });

    const target = document.createElement('main');
    document.body.append(target);

    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('.play-case-progress')?.textContent)
      .toContain('0 of 1 facts proved');
    expect(target.querySelector('.play-case-progress')?.textContent)
      .not.toContain('secret path');
    type(target, 'take brass key');
    type(target, 'use brass key');
    expect(target.querySelector('.play-case-progress')?.textContent)
      .toContain('1 of 1 facts proved');
    expect(target.querySelector('.play-case-progress')?.textContent)
      .toContain('The secret path is now open.');
    expect(target.querySelector('#play-response')?.textContent)
      .toContain('The secret path is now open.');
  });

  it('keeps undiscovered names out of newly proved facts and live responses', () => {
    const selected = selectFixedAdventure(settingsFor());
    vi.mocked(selectFixedAdventure).mockReturnValueOnce({
      ...selected, pack: tinyPack, plot: tinyPack.plots[0], world: tinyWorld,
      proof: {
        ...selected.proof,
        facts: [{
          id: 'hidden-fact', claim: 'The quiet gem is missing.',
          sourceStepId: 'open-path', question: 'What is missing?',
        }],
      },
    });

    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settingsFor());
    type(target, 'take brass key');
    type(target, 'use brass key');
    expect(target.querySelector('.play-case-progress')?.textContent).not.toContain('quiet gem');
    expect(target.querySelector('#play-response')?.textContent).not.toContain('quiet gem');
    expect(target.querySelector('.play-log')?.lastElementChild?.textContent).not.toContain('quiet gem');
  });

  it('does not disclose the ledger answers in its initial questions', () => {
    const target = document.createElement('main');
    renderPlayScreen(target, parseShareWord('alteredledger-short'));
    expect(target.querySelector('.play-case-progress')?.textContent)
      .not.toMatch(/Idris|Nell|Clara|eighteen|fourteen|school/i);
  });

  it.each([
    'disruptedevent-short',
    'disruptedevent-medium',
    'disruptedevent-long',
  ] as const)(
    'keeps Pip hidden in opening topics, labels and hints for %s',
    (shareWord) => {
      const target = document.createElement('main');
      renderPlayScreen(target, parseShareWord(shareWord));
      type(target, 'talk to Etta Mallow');

      const buttons = [
        ...target.querySelectorAll<HTMLButtonElement>('.play-conversation-topic'),
      ];
      expect(buttons.map(({ textContent }) => textContent).join(' '))
        .not.toMatch(/\bPip(?: Alder)?\b/i);
      expect(buttons.map((button) => button.getAttribute('aria-label')).join(' '))
        .not.toMatch(/\bPip(?: Alder)?\b/i);

      const hints = Array.from({ length: 3 }, () => {
        type(target, 'hint');
        return target.querySelector('#play-response')?.textContent ?? '';
      });
      expect(hints.join(' ')).not.toMatch(/\bPip(?: Alder)?\b/i);
    },
  );

  it.each([
    {
      shareWord: 'disruptedevent-short',
      label: 'Hear the baker out',
      aliases: ['Hear Pip out', 'listen to Pip', 'trust Pip'],
    },
    {
      shareWord: 'disruptedevent-medium',
      label: 'Hear the baker’s account',
      aliases: ['Hear Pip’s account', 'hear Pip out', 'trust Pip'],
    },
    {
      shareWord: 'disruptedevent-long',
      label: 'Give the baker room to explain',
      aliases: ['Give Pip room to explain', 'hear Pip out', 'trust Pip'],
    },
  ] as const)(
    'replays $shareWord trust aliases without logging the hidden Character name',
    ({ shareWord, label, aliases }) => {
      for (const alias of aliases) {
        const command = `talk to Etta Mallow about ${alias}`;
        const typed = document.createElement('main');
        renderPlayScreen(typed, parseShareWord(shareWord));
        type(typed, command);
        expect(typed.querySelector('.play-log')?.textContent)
          .not.toMatch(/\bPip(?: Alder)?\b/i);
        expect(typed.querySelector('.play-typed')?.textContent)
          .toBe(`> talk to Etta Mallow about ${label}`);

        const replayed = document.createElement('main');
        renderPlayScreen(replayed, parseShareWord(shareWord), {
          commands: [command],
          commandModes: ['content'],
        });
        expect(replayed.querySelector('.play-log')?.textContent)
          .not.toMatch(/\bPip(?: Alder)?\b/i);
        expect(replayed.querySelector('.play-typed')?.textContent)
          .toBe(`> talk to Etta Mallow about ${label}`);
        expect(replayed.querySelector('.play-people-involved')?.textContent)
          .toContain('someone');
      }
    },
  );

  it.each([
    {
      shareWord: 'disruptedevent-short',
      topic: 'Hear the baker out',
      path: ['go Bandstand', 'go Bakehouse'],
    },
    {
      shareWord: 'disruptedevent-medium',
      topic: 'Hear the baker’s account',
      path: ['go Bandstand', 'go Bakehouse'],
    },
    {
      shareWord: 'disruptedevent-long',
      topic: 'Give the baker room to explain',
      path: ['go Bakehouse'],
    },
  ] as const)(
    'reveals Pip in disclosed trust testimony only after discovery in $shareWord',
    ({ shareWord, topic, path }) => {
      const target = document.createElement('main');
      renderPlayScreen(target, parseShareWord(shareWord));
      type(target, `talk to Etta Mallow about ${topic}`);

      const before = target.querySelector('.play-people-involved')?.textContent ?? '';
      expect(before).toContain('someone');
      expect(before).not.toMatch(/\bPip(?: Alder)?\b/i);

      path.forEach((command) => type(target, command));
      const after = target.querySelector('.play-people-involved')?.textContent ?? '';
      expect(after).toContain('Pip Alder');
      expect(after).not.toContain('someone');
    },
  );

  it('renders Borrowed Honey Conversation consequences without hidden state or testimony', () => {
    const choiceScreen = document.createElement('main');
    renderPlayScreen(choiceScreen, parseShareWord('alteredledger-short'));
    type(choiceScreen, 'talk to Mina Wren');
    const choiceButtons = [...choiceScreen.querySelectorAll<HTMLButtonElement>(
      '.play-conversation-topic',
    )];
    expect(choiceButtons.map(({ textContent }) => textContent))
      .toEqual(expect.arrayContaining(['Hear Clara out', 'Keep to the records']));
    expect(choiceButtons.every((button) =>
      button.getAttribute('aria-label')?.startsWith('Ask Mina Wren about '))).toBe(true);

    const unavailable = document.createElement('main');
    renderPlayScreen(unavailable, parseShareWord('alteredledger-short'), {
      commands: [
        'go Pantry office',
        'talk to Clara Cobb about Let Clara explain',
      ],
      commandModes: ['content', 'content'],
    });
    expect(unavailable.querySelector('.play-log')?.lastElementChild?.textContent)
      .toContain('Clara Cobb does not know about that.');
    expect(unavailable.querySelector('.play-log')?.lastElementChild?.textContent)
      .not.toContain('I changed the count to match the fourteen jars left on the shelf.');
    expect(unavailable.querySelector('.play-people-involved')?.textContent)
      .not.toContain('Clara said she changed the count');

    const choices = [
      'talk to Mina Wren about Hear Clara out',
      'go Pantry office',
      'talk to Clara Cobb about Let Clara explain',
    ] as const;
    const beforeProof = document.createElement('main');
    renderPlayScreen(beforeProof, parseShareWord('alteredledger-short'), {
      commands: choices,
      commandModes: choices.map(() => 'content'),
    });

    expect(beforeProof.querySelector('.play-description')?.textContent)
      .toContain('Clara has the records spread open and watches to see whether you will listen.');
    const disclosed = beforeProof.querySelector('.play-people-involved')?.textContent ?? '';
    expect(disclosed).toContain(
      'Mina said Clara should have room to explain the discrepancy.',
    );
    expect(disclosed).toContain(
      'Clara said she changed the count to match the pantry shelf and meant to add the school transfer.',
    );
    expect(disclosed).not.toContain('the records should be checked before relying on Clara');
    expect(beforeProof.textContent).not.toMatch(
      /relationship score|morality|predict|trust-clara|let-clara-explain|choice \d/i,
    );
    type(beforeProof, 'talk to Clara Cobb about Ask for the bare facts');
    expect(beforeProof.querySelector('.play-log')?.lastElementChild?.textContent)
      .toContain('Clara Cobb does not know about that.');
    expect(beforeProof.querySelector('.play-people-involved')?.textContent)
      .not.toContain('Clara said she had changed the page to fourteen');

    const route = [
      ...choices,
      'take Official pantry tally',
      'use Official pantry tally',
      'go Bee yard',
      'take Dispatch note',
      'use Dispatch note',
      'go School kitchen',
      'take Transfer slip',
      'use Transfer slip',
      'talk to Nell Mallow about Give Clara room to put it right',
      'go Print shop',
      'take Carbon correction copy',
      'go Orchard path',
      'go Honey store',
      'go Record desk',
      'use Carbon correction copy',
    ] as const;
    const finished = document.createElement('main');
    renderPlayScreen(finished, parseShareWord('alteredledger-short'), {
      commands: route,
      commandModes: route.map(() => 'content'),
    });

    expect(finished.querySelector('.play-authored-ending')?.textContent)
      .toContain('Clara is thanked for naming the mistake and is given a clear place in the correction.');
    expect(finished.querySelector('.play-log')?.textContent)
      .toContain(
        'We collected four jars from the cart. Tell Clara I will keep space for her account while the record is corrected.',
      );
    expect(finished.querySelector('.play-people-involved')?.textContent)
      .toContain('Nell said the transfer should be recorded without treating Clara as dishonest.');
    expect(finished.querySelector('.play-log')?.textContent)
      .not.toContain('Tell Clara the correction must follow the usual checks.');

    const factsOnlyRoute = route.map((command) =>
      command.includes('Let Clara explain')
        ? 'talk to Clara Cobb about Ask for the bare facts'
        : command);
    const factsOnly = document.createElement('main');
    renderPlayScreen(factsOnly, parseShareWord('alteredledger-short'), {
      commands: factsOnlyRoute,
      commandModes: factsOnlyRoute.map(() => 'content'),
    });
    expect(factsOnly.querySelector('.play-log')?.textContent)
      .toContain('Clara gave the bare facts, and we can still leave room for the correction without blaming her.');
    expect(factsOnly.querySelector('.play-people-involved')?.textContent)
      .toContain('Clara said she had changed the page to fourteen before the transfer was added.');

    const undoneRoute = [
      ...route.slice(0, -6),
      'undo',
    ] as const;
    const undone = document.createElement('main');
    renderPlayScreen(undone, parseShareWord('alteredledger-short'), {
      commands: undoneRoute,
      commandModes: undoneRoute.map(() => 'content'),
    });
    expect(undone.querySelector('.play-people-involved')?.textContent)
      .not.toContain('Nell said the transfer should be recorded without treating Clara as dishonest.');
  });

  it.each([
    {

      shareWord: 'disruptedevent-short',
      trustLabel: 'Hear the baker out',
      otherTrustLabel: 'Check the evidence first',
      coordinationLabel: 'Bring Pip into the repairs',
      treatmentLabel: 'Thank Pip for the rescue',
      trustResponse: 'Thank you for giving me room to explain.',
      coordinationResponse: 'I can work from the Bakehouse and keep the cake route moving once the trolley is checked.',
      sceneResponse: 'Nell has left a space beside the cake trolley for Pip to help with the coordinated reopening.',
      treatmentResponse: 'Tell Pip Alder that saving the cakes matters.',
      testimony: 'Nell said Pip should be thanked for saving the cakes and included in the opening.',
      ending: 'Pip is thanked for saving the cakes and joins the crew for the opening.',
      otherEnding: 'careful handover',
      commands: [
        'talk to Etta Mallow about Hear Pip out',
        'go Bandstand',
        'take Jammy repair note',
        'go Bakehouse',
        'use Jammy repair note',
        'talk to Pip Alder about The cake trolley',
        'talk to Pip Alder about Bring Pip into the repairs',
        'go Orchard lane',
        'go Repair bench',
        'use Broken caster',
        'go Festival equipment shed',
        'use Equipment-shed chit',
        'go Tea tent',
        'talk to Nell Moss about Thank Pip for the rescue',
        'go Festival field',
        'use Brass turning handle',
      ],
    },
    {
      shareWord: 'disruptedevent-medium',
      trustLabel: 'Hear the baker’s account',
      otherTrustLabel: 'Put the records first',
      coordinationLabel: 'Coordinate Pip with Hettie',
      treatmentLabel: 'Include Pip in the opening',
      trustResponse: 'Thank you for hearing me.',
      coordinationResponse: 'I will keep the Bakehouse working to the repair plan and send word when the cake route is ready.',
      sceneResponse: 'Nell has set out the repaired-route plan so Pip, Hettie and the cake crew can coordinate the next move.',
      treatmentResponse: 'Pip Alder has helped make the opening safe.',
      testimony: 'Nell said Pip should be thanked for the rescue and included with the helpers at the opening.',
      ending: 'Pip is thanked for saving the cakes and joins Hettie and Nell for the opening.',
      otherEnding: 'committee handover',
      commands: [
        'talk to Etta Mallow about Hear Pip’s account',
        'go Bandstand',
        'take Flour-covered token',
        'go Bakehouse',
        'use Flour-covered token',
        'talk to Pip Alder about The missing crank',
        'talk to Pip Alder about Coordinate Pip with Hettie',
        'go Flour store',
        'go Orchard lane',
        'go Repair bench',
        'use Short caster pin',
        'go Print room',
        'use Raffle delivery slip',
        'go Clock kiosk',
        'go Event committee hut',
        'use Lock register',
        'go Bicycle shed',
        'use Spare axle',
        'go Tea tent',
        'talk to Nell Moss about Include Pip in the opening',
        'go Festival equipment shed',
        'use Equipment storage chit',
        'go Field kitchen',
        'use Brass turning handle',
        'go Music room',
        'go Community garden',
        'go Festival field',
        'use Start bell',
      ],
    },
    {
      shareWord: 'disruptedevent-long',
      trustLabel: 'Give the baker room to explain',
      otherTrustLabel: 'Keep every helper to the records',
      coordinationLabel: 'Coordinate Pip, Nell and Hettie',
      treatmentLabel: 'Thank Pip with the helpers',
      trustResponse: 'Thank you for making room to connect the events.',
      coordinationResponse: 'I will connect the Bakehouse to the witness, repair and rescue records without moving ahead of the proof.',
      sceneResponse: 'Nell has three checked route cards ready for Pip, Hettie and herself to coordinate the rescue handover.',
      treatmentResponse: 'Pip Alder joined the work that followed the rescue.',
      testimony: 'Nell said Pip should be thanked with the helpers once the rescue work was complete.',
      ending: 'Pip is thanked alongside Nell, Etta and Hettie for turning the urgent rescue into a shared opening.',
      otherEnding: 'checked handover',
      commands: [
        'talk to Etta Mallow about Give Pip room to explain',
        'take Flour-covered token',
        'go Bakehouse',
        'use Flour-covered token',
        'talk to Pip Alder about The rescue',
        'talk to Pip Alder about Coordinate Pip, Nell and Hettie',
        'go Orchard lane',
        'go Repair bench',
        'use Short caster pin',
        'go Flour store',
        'go Community garden',
        'use Raffle delivery slip',
        'go Event committee hut',
        'go Clock kiosk',
        'use Stopped-clock tag',
        'go Tea tent',
        'use Helpers’ witness card',
        'talk to Nell Moss about Thank Pip with the helpers',
        'go Bicycle shed',
        'use Spare axle',
        'go Field kitchen',
        'go Tool store',
        'go Festival equipment shed',
        'use Crisis-box chit',
        'go Local library',
        'go Bandstand',
        'use Brass turning handle',
        'go Flower tent',
        'go Print room',
        'go Score table',
        'use Corrected blue labels',
        'go Duck pond path',
        'go Judging marquee',
        'use Program bundle',
        'go Parcel office',
        'go Bell gallery',
        'use Bell clapper',
        'go Music room',
        'go Festival field',
        'use Festival starter',
      ],
    },
  ] as const)(
    'renders connected Jam-and-Jingles consequences for $shareWord',
    ({
      shareWord, trustLabel, otherTrustLabel, coordinationLabel, treatmentLabel,
      trustResponse, coordinationResponse, sceneResponse,
      treatmentResponse, testimony, ending, otherEnding, commands,
    }) => {
      const opening = document.createElement('main');
      renderPlayScreen(opening, parseShareWord(shareWord));
      type(opening, 'talk to Etta Mallow');
      expect(text(opening, '.play-conversation-topic')).toEqual(
        expect.arrayContaining([trustLabel, otherTrustLabel]),
      );

      const beforeTreatment = document.createElement('main');
      const sceneCommands = commands.slice(
        0,
        commands.findIndex((command) => command.includes(treatmentLabel)),
      );
      renderPlayScreen(beforeTreatment, parseShareWord(shareWord), {
        commands: sceneCommands,
        commandModes: sceneCommands.map(() => 'content'),
      });
      expect(beforeTreatment.querySelector('.play-description')?.textContent)
        .toContain(sceneResponse);

      const completed = document.createElement('main');
      renderPlayScreen(completed, parseShareWord(shareWord), {
        commands,
        commandModes: commands.map(() => 'content'),
      });
      const log = completed.querySelector('.play-log')?.textContent ?? '';
      const people = completed.querySelector('.play-people-involved')?.textContent ?? '';

      expect(log).toContain(trustResponse);
      expect(log).toContain(coordinationResponse);
      expect(log).toContain(treatmentResponse);
      expect(people).toContain(testimony);
      expect(completed.querySelector('.play-authored-ending')?.textContent)
        .toContain(ending);
      expect(completed.querySelector('.play-authored-ending')?.textContent)
        .not.toContain(otherEnding);
      expect(completed.textContent).not.toMatch(
        /relationship score|morality|predict|pip-trust|pip-coordination|choice \d/i,
      );
      expect(trustLabel).not.toBe(coordinationLabel);
      expect(coordinationLabel).not.toBe(treatmentLabel);
    },
    15_000,
  );

  it.each([
    'bramblebell-short',
    'bramblebell-medium',
    'bramblebell-long',
  ])('renders disclosed Bramble Bell suspicion testimony in %s', (shareWord) => {
    const target = document.createElement('main');
    renderPlayScreen(target, parseShareWord(shareWord));
    type(target, 'go Baker kitchen');
    type(target, 'talk to Ada Purl about Ask Ada openly');

    expect(target.querySelector('.play-people-involved')?.textContent)
      .toContain('Ada said the handbell suspicion should be checked openly.');
    expect(target.querySelector('.play-people-involved')?.textContent)
      .not.toContain('Ada said the suspicion should stay quiet while the records are checked.');
    expect(target.textContent).not.toMatch(
      /ask-ada-openly|keep-suspicion-quiet|ada-suspicion|choice \d/i,
    );
  });
  it.each([
    {
      length: 'short',
      approach: 'Keep to the records first',
      handling: 'Ask Mabel for the bare facts',
      treatment: 'Keep the handover quiet',
      laterTopic: 'The missing Silver Teapot',
      laterProse: 'explain why I took the teapot',
      testimony: [
        'Mrs Finch said the records should be checked before relying on Mabel’s account.',
        'Mabel said she signed for the teapot, took it for repair and left it in the clean cupboard.',
        'Mr Pells said the return could be recorded plainly without a public fuss.',
      ],
      hidden: 'Mabel said she borrowed the teapot to stop a loose spout from splashing and regretted not telling Mrs Finch.',
      endingTone: 'Mabel’s careful repair is recorded without a public fuss.',
    },
    {
      length: 'medium',
      approach: 'Give the borrower a fair hearing',
      handling: 'Let Mabel explain the loan',
      treatment: 'Credit Mabel’s care',
      laterTopic: 'The borrowing card',
      laterProse: 'Thank you for including me in the check.',
      testimony: [
        'Mrs Finch said Mabel’s account should be included in a fair check of the loan.',
        'Mabel said the loose collar could split under hot water and admitted the festival needed a clearer note.',
        'Mr Pells said Mabel should be credited for noticing the collar fault and choosing a repair.',
      ],
      hidden: 'Mabel said she signed for the teapot and sent it through the workshop handover.',
      endingTone: 'Mabel is praised for protecting the prize from further damage.',
    },
    {
      length: 'long',
      approach: 'Keep to the records first',
      handling: 'Ask Mabel for the bare facts',
      treatment: 'Keep the return formal',
      laterTopic: 'The loan',
      laterProse: 'They carry the permission separately from my reason for borrowing the teapot.',
      testimony: [
        'Mrs Finch said the signature, witness and rota should come before Mabel’s account.',
        'Mabel said Mrs Finch approved the witnessed loan and the workshop recorded the repair route.',
        'Tobin said the route and return should be recorded plainly without a ceremony.',
      ],
      hidden: 'Mabel said the shifting collar could fail with boiling tea, so she used the witnessed loan to arrange a repair.',
      endingTone: 'Mabel is treated fairly in a plain record of the return.',
    },
  ] as const)(
    'renders connected Silver Teapot consequences for the $length run',
    ({
      length, approach, handling, treatment, laterTopic, laterProse,
      testimony, hidden, endingTone,
    }) => {
      const selected = selectFixedAdventure(parseShareWord(`silverteapot-${length}`));
      const world = {
        ...selected.world,
        names: worldNamesFrom(selected.pack, selected.world),
      };
      const route = findWinningCommands(world);
      const commands = route.flatMap((command) => {
        const chosen = command.includes('about Give the borrower a fair hearing')
          ? `talk to Mrs Finch about ${approach}`
          : command.includes('about Let Mabel explain')
            ? `talk to Mabel about ${handling}`
            : command.includes('about Thank Mabel openly')
              || command.includes('about Credit Mabel’s care')
              || command.includes('about Invite Mabel to the return')
              ? `talk to ${length === 'long' ? 'Tobin' : 'Mr Pells'} about ${treatment}`
              : command;
        return chosen.includes('talk to Mabel about')
          ? [chosen, `talk to Mabel about ${laterTopic}`]
          : [chosen];
      });
      const target = document.createElement('main');

      renderPlayScreen(target, selected.settings, {
        commands,
        commandModes: commands.map(() => 'content'),
      });

      const people = target.querySelector('.play-people-involved')?.textContent ?? '';
      const log = target.querySelector('.play-log')?.textContent ?? '';
      const ending = target.querySelector('.play-authored-ending')?.textContent ?? '';
      expect(log).toContain(laterProse);
      for (const disclosure of testimony) expect(people).toContain(disclosure);
      expect(people).not.toContain(hidden);
      expect(ending).toContain(endingTone);
      expect(target.textContent).not.toMatch(
        /relationship score|morality|predict|silver-teapot-(?:approach|handling|treatment)/i,
      );
    },
    60_000,
  );

  it.each(['short', 'medium', 'long'] as const)(
    'keeps the Silver Teapot %s approach topic spoiler-safe',
    (length) => {
      const target = document.createElement('main');
      renderPlayScreen(target, parseShareWord(`silverteapot-${length}`));

      type(target, 'talk to Mrs Finch');

      const topicButtons = [...target.querySelectorAll<HTMLButtonElement>(
        '.play-conversation-topic',
      )];
      const hearing = topicButtons.find(({ textContent }) =>
        textContent?.includes('fair hearing'));
      expect(hearing?.textContent).toBe('Give the borrower a fair hearing');
      expect(hearing?.getAttribute('aria-label'))
        .toBe('Ask Mrs Finch about Give the borrower a fair hearing');
      expect(topicButtons.map(({ textContent }) => textContent).join(' '))
        .not.toContain('Mabel');
      expect(topicButtons.map((button) => button.getAttribute('aria-label')).join(' '))
        .not.toContain('Mabel');
    },
  );

  it('keeps public Story-purpose names while hiding undiscovered entities', () => {
    mockFixedAdventure(tinyWorld, {
      ...tinyPack,
      plots: [{
        ...tinyPack.plots[0],
        introduction: ['Find the quiet gem before opening the tower.'],
      }],
      items: tinyPack.items.map((item) =>
        item.id === 'hidden-gem' ? { ...item, name: 'Quiet gem' } : item),
      puzzles: tinyPack.puzzles.map((puzzle) =>
        puzzle.id === 'open-path'
          ? { ...puzzle, completion: ['The quiet gem loan is confirmed.'] }
          : puzzle),
    });
    const target = document.createElement('main');
    document.body.append(target);

    renderPlayScreen(target, settingsFor());
    type(target, 'take brass key');
    type(target, 'use brass key');

    expect(target.querySelector('.play-log')?.textContent)
      .toContain('The quiet gem loan is confirmed.');
    expect(target.querySelector('.play-log')?.textContent)
      .not.toMatch(/something loan|missing something/i);
  });

  it('adds the current authored prompt to unknown-command recovery', () => {
    const target = renderTiny();

    type(target, 'take brass key');
    type(target, 'nonsense action');

    expect(target.querySelector('.play-log')?.textContent)
      .toContain('Try now: Try brass key.');
  });

  it('turns a ready return prompt into natural one-line recovery', () => {
    const selected = selectFixedAdventure(settingsFor());
    const returnPack: ContentPack = {
      ...tinyPack,
      puzzles: tinyPack.puzzles.map((puzzle) =>
        puzzle.id === 'open-path' ? {
          ...puzzle,
          prompt: ['Return the brass key to its stand. To do that, type: use brass key.'],
        } : puzzle),
    };
    vi.mocked(selectFixedAdventure).mockReturnValueOnce({
      ...selected,
      pack: returnPack,
      plot: returnPack.plots[0],
      world: tinyWorld,
      proof: {
        ...selected.proof,
        facts: [{
          id: 'key-returned',
          claim: 'The brass key was returned.',
          sourceStepId: 'open-path',
          question: 'Can the key be returned?',
        }],
      },
    });
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());
    type(target, 'take brass key');

    expect(target.querySelector('.play-case-progress')?.textContent)
      .toContain('Can the key be returned?');
    expect(target.querySelector('.play-case-progress')?.textContent)
      .not.toMatch(/\?\s*To do that/i);

    type(target, 'dance');
    expect(target.querySelector('.play-log')?.textContent)
      .toContain('Try: use brass key to return it to its stand.');
  });

  it('shows meaningful pending case questions', () => {
    const selected = selectFixedAdventure(settingsFor());
    vi.mocked(selectFixedAdventure).mockReturnValueOnce({
      ...selected,
      pack: tinyPack,
      plot: tinyPack.plots[0],
      world: tinyWorld,
      proof: {
        ...selected.proof,
        facts: [{
          id: 'path-open',
          claim: 'The path opens.',
          sourceStepId: 'open-path',
          question: 'Can the way be opened?',
        }],
      },
    });
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('.play-case-progress')?.textContent)
      .toContain('Can the way be opened?');
    expect(target.querySelector('.play-case-progress')?.textContent)
      .not.toContain('Case point');
  });

  it('separates current location, history and Ending in the rendered screen', () => {
    const target = renderTiny();

    expect(target.querySelector('.play-place')?.getAttribute('aria-labelledby'))
      .toBe('play-current-location-heading');
    expect(target.querySelector('.play-history')?.textContent).toContain('What happened so far');
    expect(target.querySelector('.play-ending')?.textContent).toContain('Ending');
  });

  it('keeps questions, evidence and facts in step through play, undo and replay', () => {
    const settings = settingsFor();
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settings);
    const questions = () => target.querySelector('.play-case-progress')!;
    expect(questions().textContent).toContain('Who borrowed the teapot?');
    expect(questions().textContent).not.toContain('Mabel borrowed the Silver Teapot.');
    expect(target.querySelector('.play-history')?.nextElementSibling?.className).toBe('play-command');

    const commands = [
      'go to Lending library', 'pick up Signed borrowing card', 'go Village green',
      'go Primrose tea room', 'compare Signed borrowing card with Mabel’s tea order',
      'go Village green', 'go Lending library', 'go Post office', 'take Repair ticket',
      'go Bramble antique shop', 'use Repair ticket', 'take Potting-shed key',
      'go Allotment potting shed', 'use Potting-shed key with Cupboard note',
      'go Garden path', 'go Fete tent', 'return Silver Teapot to its stand',
    ];
    commands.slice(0, 5).forEach((command) => type(target, command));
    expect(questions().textContent).not.toContain('Who borrowed the teapot?');
    expect(questions().textContent).toContain('Mabel borrowed the Silver Teapot.');
    expect(target.querySelector('#play-response')?.textContent)
      .toContain('Mabel borrowed the Silver Teapot.');
    expect(target.querySelector('.play-sidebar')?.textContent).toContain('Recorded evidence:');
    commands.slice(5).forEach((command) => type(target, command));
    expect(questions().textContent).toContain('No open questions remain.');
    type(target, 'undo');
    expect(questions().textContent).toContain('Can the teapot be returned for judging?');

    const replayed = document.createElement('main');
    renderPlayScreen(replayed, settings, {
      commands: [...commands, 'undo'],
      commandModes: [...commands, 'undo'].map(() => 'content'),
    });
    expect(replayed.querySelector('.play-case-progress')?.textContent).toBe(questions().textContent);
    expect(replayed.querySelector('#play-response')?.textContent).toBe('');
  });

  it('uses Evidence found in the Silver Teapot scene and explains a fact once', () => {
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());
    [
      'go Lending library', 'take Signed borrowing card', 'go Village green',
      'go Primrose tea room',
    ].forEach((command) => type(target, command));
    expect(target.querySelector('.play-place')?.textContent).toContain('Evidence found');
    expect(target.querySelector('.play-place')?.textContent).not.toContain('Clues found');
    [
      'compare Signed borrowing card with Mabel’s tea order',
      'go Village green', 'go Lending library', 'go Post office', 'take Repair ticket',
      'go Bramble antique shop', 'compare Repair ticket with Polish sample',
    ].forEach((command) => type(target, command));
    const response = target.querySelector('#play-response')?.textContent;
    expect(response).toContain('Mabel borrowed the Silver Teapot to repair its loose spout before the festival.');
    expect(response).not.toContain('Mabel borrowed it to repair its loose spout.');
    expect(target.querySelector('.play-case-progress')?.textContent)
      .toContain('Mabel borrowed it to repair its loose spout.');
  });

  it('says "1 turn" for a one-move win', () => {
    mockFixedAdventure({
      ...tinyWorld,
      exits: [{ ...tinyWorld.exits[0], locked: false }],
      solution: { steps: [], goal: { placeId: 'old-tower', conditions: {} } },
    });
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settingsFor());

    type(target, 'go to old tower');

    expect(target.querySelector('.play-ending')?.textContent)
      .toContain('You reached your goal in 1 turn.');
  });

  it('does not present an automatic optional action or its ending consequence as chosen', () => {
    const choiceWorld: AdventureWorld = {
      ...tinyWorld,
      exits: [{ ...tinyWorld.exits[0], locked: false }],
      solution: {
        steps: [
          { id: 'push-cart', placeId: 'gate', conditions: {}, effects: [] },
          { id: 'offer-token', placeId: 'gate', conditions: { itemsHeld: ['brass-key'] }, effects: [] },
        ],
        goal: { placeId: 'old-tower', conditions: {} },
      },
    };
    const choicePack: ContentPack = {
      ...tinyPack,
      optionalDiscoveries: [{
        id: 'push-cart', placeId: 'gate', family: 'help-character', choice: 'non-graphic-force',
        prompt: ['You could push the cart.'], completion: ['You pushed the cart.'],
      }, {
        id: 'offer-token', placeId: 'gate', family: 'use-item', choice: 'peaceful',
        prompt: ['Offer the brass key as a promise.'], completion: ['You offer the brass key peacefully.'],
      }],
      plots: [{ ...tinyPack.plots[0], endingIds: ['plain-ending', 'force-ending'] }],
      endings: [
        tinyPack.endings[0],
        {
          id: 'force-ending', conditions: { stepsDone: ['push-cart'] },
          text: ['The courier blames you for pushing the cart.'],
        },
      ],
      solution: choiceWorld.solution,
    };
    mockFixedAdventure(choiceWorld, choicePack);
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('.play-story')?.textContent).not.toContain('pushed the cart');
    expect(target.querySelector('.play-story')?.textContent).toContain('Offer the brass key as a promise.');
    type(target, 'take brass key');
    type(target, 'use brass key');
    expect(target.querySelector('.play-story')?.textContent).toContain('You offer the brass key peacefully.');
    type(target, 'go old tower');
    expect(target.querySelector('.play-authored-ending')?.textContent).toBe('A plain ending.');
    expect(target.querySelector('.play-authored-ending')?.textContent).not.toContain('blames you');
  });

  it('inserts typed text as plain text, never as markup', () => {
    const target = renderTiny();

    type(target, '<img src=x onerror=alert(1)>');

    expect(target.querySelector('img')).toBeNull();
    expect(text(target, '.play-typed')).toEqual(['> <img src=x onerror=alert(1)>']);
  });

  it('reports every command run so far after each typed command', () => {
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    const onCommand = vi.fn();
    expect(renderPlayScreen(target, settingsFor(), { onCommand })).toBe(true);

    type(target, ' take brass key ');
    type(target, 'undo');

    expect(onCommand.mock.calls).toEqual([
      [['take brass key'], ['content-forgiving']],
      [['take brass key', 'undo'], ['content-forgiving', 'content-forgiving']],
    ]);
    expect(target.querySelector<HTMLInputElement>('#play-command')?.maxLength).toBe(MAX_COMMAND_LENGTH);
  });

  it('replays saved commands into the same state and log, without announcing them', () => {
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    const onCommand = vi.fn();
    const saved = ['take brass key', 'use brass key', 'hint'];

    renderPlayScreen(target, settingsFor(), { commands: saved, onCommand });

    const view = describePlay(tinyWorld, play.replayCommands(tinyWorld, saved));
    expect(target.querySelector('.play-place-name')?.textContent).toBe(view.placeName);
    expect(text(target, '.play-sidebar ul')[0]).toBe(view.inventory[0]);
    expect(target.querySelector('.play-sidebar > p')?.textContent).toBe(`Turns taken: ${view.turns}`);
    expect(text(target, '.play-typed')).toEqual(saved.map((command) => `> ${command}`));
    expect(target.querySelector('[aria-live="polite"]')?.textContent).toBe('');
    expect(onCommand).not.toHaveBeenCalled();

    type(target, 'go to old tower');
    expect(onCommand).toHaveBeenLastCalledWith(
      [...saved, 'go to old tower'], [...saved.map(() => 'id'), 'content-forgiving'],
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
  });

  it('reads a taken item aloud and keeps it available until undo, including after replay', () => {
    const pack: ContentPack = {
      ...tinyPack,
      items: tinyPack.items.map((item) => item.id === 'brass-key'
        ? { ...item, description: ['A folded note.'], reading: ['Read this: ', { kind: 'item', id: 'hidden-gem' }, ' is safe.'] }
        : item),
    };
    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());
    expect(target.querySelector('.play-items-here')?.textContent).toContain('A folded note.');
    expect(target.querySelector('.play-items-here')?.textContent).not.toContain('Read this:');

    type(target, 'take brass key');
    const response = target.querySelector('.play-entry:last-child p:not(.play-typed)')?.textContent;
    expect(response).toBe('You take the brass key. Read this: something is safe.');
    expect(response).not.toContain('quiet gem');
    expect(target.querySelector('#play-response')?.textContent).toBe(response);
    expect(target.querySelector('.play-sidebar')?.textContent).toContain('Read this: something is safe.');

    mockFixedAdventure(tinyWorld, pack);
    const replayed = document.createElement('main');
    renderPlayScreen(replayed, settingsFor(), { commands: ['take brass key'], commandModes: ['id'] });
    expect(replayed.querySelector('.play-entry:last-child p:not(.play-typed)')?.textContent).toBe(response);
    expect(replayed.querySelector('.play-sidebar')?.textContent).toContain('Read this:');
    expect(replayed.querySelector('#play-response')?.textContent).toBe('');

    type(target, 'undo');
    expect(target.querySelector('.play-sidebar')?.textContent).not.toContain('Read this:');
    expect(target.querySelector('#play-response')?.textContent).toBe('You undo your last turn.');
    mockFixedAdventure(tinyWorld, pack);
    const undone = document.createElement('main');
    renderPlayScreen(undone, settingsFor(), {
      commands: ['take brass key', 'undo'], commandModes: ['content', 'content'],
    });
    expect(undone.querySelector('.play-sidebar')?.textContent).not.toContain('Read this:');
    expect(undone.querySelector('.play-entry:last-child p:not(.play-typed)')?.textContent)
      .toBe('You undo your last turn.');
  });

  it('does not read an ordinary item or read a held item again when used or retaken', () => {
    const pack: ContentPack = {
      ...tinyPack,
      items: tinyPack.items.map((item) => item.id === 'brass-key'
        ? { ...item, description: ['A small key.'], reading: ['A message on the key.'] }
        : item),
    };
    const ordinary = renderTiny();
    type(ordinary, 'take brass key');
    expect(ordinary.querySelector('#play-response')?.textContent).toBe('You take the brass key.');

    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());
    type(target, 'take brass key');
    type(target, 'take brass key');
    expect(target.querySelector('#play-response')?.textContent).not.toContain('A message on the key.');
    type(target, 'use brass key');
    expect(target.querySelector('#play-response')?.textContent).toContain('The way is open.');
    expect(target.querySelector('#play-response')?.textContent).not.toContain('A message on the key.');
  });

  it('reads an item taken with a forgiving command without exposing hidden names', () => {
    const pack: ContentPack = {
      ...tinyPack,
      items: tinyPack.items.map((item) => item.id === 'brass-key'
        ? { ...item, reading: ['A mark points to the Rail mark.'] } : item),
      clues: tinyPack.clues.map((clue) => clue.id === 'hidden-note'
        ? { ...clue, name: 'Rail mark' } : clue),
    };
    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');
    const onCommand = vi.fn();
    renderPlayScreen(target, settingsFor(), { onCommand });

    type(target, 'take brss key');

    const response = target.querySelector('.play-entry:last-child p:not(.play-typed)')?.textContent;
    expect(response).toContain('A mark points to some evidence.');
    expect(response).not.toContain('Rail mark');
    expect(target.querySelector('#play-response')?.textContent).toBe(response);
    expect(onCommand).toHaveBeenLastCalledWith(['take brss key'], ['content-forgiving']);
    expect(target.querySelector<HTMLInputElement>('#play-command')?.value).toBe('');
  });

  it('reads the fixed Silver Teapot borrowing card without changing its share identity', () => {
    const settings = settingsFor();
    const selected = selectFixedAdventure(settings);
    const card = selected.pack.items.find(({ id }) => id === 'signed-card');
    expect(card?.reading).toEqual([
      'Festival borrowing card. Loan: festival prize. Date: festival day. Signature: written in bold handwriting.',
    ]);
    expect(selected.shareWord).toBe('silverteapot-short');
    const target = document.createElement('main');
    renderPlayScreen(target, settings);
    type(target, 'go lending library');
    type(target, 'take signed borrowing card');
    expect(target.querySelector('#play-response')?.textContent).toContain(card?.reading?.[0]);
    expect(target.querySelector('.play-sidebar')?.textContent).toContain(card?.reading?.[0]);
    const saved = importSaveFile(exportSaveFile(createSave(
      'Card', settings, ['go lending library', 'take signed borrowing card'], new Date(),
      ['content', 'content'],
    )));
    const resumed = document.createElement('main');
    renderPlayScreen(resumed, saved.settings, {
      commands: saved.commands, commandModes: saved.commandModes,
    });
    expect(resumed.querySelector('.play-entry:last-child p:not(.play-typed)')?.textContent)
      .toBe(target.querySelector('#play-response')?.textContent);
    expect(resumed.querySelector('.play-sidebar')?.textContent).toContain(card?.reading?.[0]);
  });

  it.each([
    ['silverteapot-short', ['signed-card', 'repair-ticket']],
    ['silverteapot-medium', ['signed-card', 'auction-slip', 'repair-label', 'handover-receipt', 'storage-tag']],
    ['silverteapot-long', ['signed-card', 'witness-note', 'repair-label', 'auction-slip', 'intake-docket', 'repair-seal', 'maker-sketch', 'handover-slip', 'storage-tag']],
    ['disruptedevent-short', ['jammy-note', 'prop-chit']],
    ['disruptedevent-medium', ['delivery-slip', 'lock-register', 'prop-chit']],
    ['disruptedevent-long', ['delivery-slip', 'clock-tag', 'witness-card', 'prop-chit', 'programme-bundle', 'corrected-labels']],
    ['falseaccusation-short', ['accusation-card']],
    ['falseaccusation-medium', ['accusation-card', 'pantry-sheet']],
    ['falseaccusation-long', ['accusation-card', 'key-register']],
    ['bramblebell-short', ['motive-notes', 'parcel-card', 'work-ticket']],
    ['bramblebell-medium', ['motive-notes', 'repair-file']],
    ['bramblebell-long', ['motive-dossier', 'repair-dossier']],
    ['alteredledger-short', ['official-tally', 'dispatch-note', 'transfer-slip', 'correction-copy']],
    ['alteredledger-medium', []],
    ['alteredledger-long', []],
  ])('offers the written items in %s for reading', (word, itemIds) => {
    const settings = parseShareWord(word);
    const selected = selectFixedAdventure(settings);
    expect(selected.pack.items.filter(({ reading }) => reading).map(({ id }) => id))
      .toEqual(itemIds);

    for (const id of itemIds) {
      const item = selected.pack.items.find((entry) => entry.id === id)!;
      expect(item.reading?.length).toBeGreaterThan(0);
      expect(resolveProse(selected.pack, item.reading!)).not.toBe('');
      const location = selected.world.items.find((entry) => entry.id === id)?.placeId
        ?? selected.world.startPlaceId;
      vi.mocked(selectFixedAdventure).mockReturnValueOnce({
        ...selected,
        world: {
          ...selected.world,
          startPlaceId: location,
          items: selected.world.items.map((entry) => entry.id === id ? { ...entry, placeId: location } : entry),
        },
      });
      const target = document.createElement('main');
      expect(renderPlayScreen(target, settings)).toBe(true);
      type(target, `take ${item.name}`);
      const row = [...target.querySelectorAll('.play-sidebar ul li')]
        .find((entry) => entry.querySelector('strong')?.textContent === item.name);
      const reading = row?.querySelector('p')?.textContent;
      expect(reading).toBeTruthy();
      expect(target.querySelector('#play-response')?.textContent).toContain(reading);
      expect(reading).not.toMatch(/\bsome evidence\b|\b(?:an?|the) item\b|\b(?:an?|the) something\b/i);
    }
  });

  it('keeps a non-canonical command verb when it is also a hidden Clue alias', () => {
    const pack: ContentPack = {
      ...tinyPack,
      clues: tinyPack.clues.map((clue) =>
        clue.id === 'hidden-note' ? { ...clue, name: 'Key get' } : clue),
    };
    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');
    const commands = ['get brass key', 'use brass key'] as const;

    renderPlayScreen(target, settingsFor(), {
      commands,
      commandModes: commands.map(() => 'content'),
    });

    expect(text(target, '.play-typed')).toEqual([
      '> get brass key',
      '> use brass key',
    ]);
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(
      /\bYou some evidence\b|>\s+some evidence brass key/i,
    );
  });

  it('announces authored clue discoveries live and preserves them through undo and replay', () => {
    const settings = parseShareWord('disruptedevent-short');
    const commands = ['go bandstand', 'take jammy note', 'go bakehouse'];
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settings);

    for (const command of commands) type(target, command);
    const response = target.querySelector('.play-entry:last-child p:not(.play-typed)')!;
    expect(response.textContent).toContain(
      'New Clue recorded in Evidence found: Flour print match.',
    );
    expect(target.querySelector('#play-response')?.textContent).toContain(
      'New Clue recorded in Evidence found: Flour print match.',
    );
    expect(target.querySelector('#play-response')?.textContent)
      .toContain('The flour print on the note matches the print Pip left');
    expect(target.querySelector('.play-sidebar')?.textContent).toContain('Flour print match');

    type(target, 'undo');
    expect(target.querySelector('.play-sidebar')?.textContent).not.toContain('Flour print match');
    expect(target.querySelector('#play-response')?.textContent).toBe('You undo your last turn.');
    type(target, 'go bakehouse');
    expect(target.querySelector('#play-response')?.textContent)
      .toContain('Flour print match is recorded in Evidence found.');
    expect(target.querySelector('#play-response')?.textContent)
      .not.toContain('New Clue recorded');

    const replayed = document.createElement('main');
    renderPlayScreen(replayed, settings, {
      commands,
      commandModes: commands.map(() => 'id'),
    });
    const replayResponse = replayed.querySelector('.play-entry:last-child p:not(.play-typed)');
    expect(replayResponse?.textContent).toContain(
      'New Clue recorded in Evidence found: Flour print match.',
    );
    expect(replayResponse?.textContent).not.toContain('flour sample');
    expect(replayed.querySelector('#play-response')?.textContent).toBe('');

    const undoneReplay = document.createElement('main');
    renderPlayScreen(undoneReplay, settings, {
      commands: [...commands, 'undo'],
      commandModes: [...commands.map(() => 'id' as const), 'content'],
    });
    const replayEntries = undoneReplay.querySelectorAll('.play-entry p:not(.play-typed)');
    expect(replayEntries[replayEntries.length - 2]?.textContent).toContain(
      'New Clue recorded in Evidence found: Flour print match.',
    );
    expect(replayEntries[replayEntries.length - 1]?.textContent).toBe(
      'You undo your last turn.',
    );
    expect(undoneReplay.querySelector('.play-sidebar')?.textContent)
      .not.toContain('Flour print match');
    expect(undoneReplay.querySelector('#play-response')?.textContent).toBe('');

    const revisitedReplay = document.createElement('main');
    renderPlayScreen(revisitedReplay, settings, {
      commands: [...commands, 'undo', 'go bakehouse'],
      commandModes: [...commands.map(() => 'id' as const), 'content', 'content'],
    });
    expect(revisitedReplay.querySelector('.play-entry:last-child')?.textContent)
      .toContain('Flour print match is recorded in Evidence found.');
    expect(revisitedReplay.querySelector('.play-entry:last-child')?.textContent)
      .not.toContain('New Clue recorded');
  });

  it('announces a clue revealed by an item use without exposing another hidden name', () => {
    const world: AdventureWorld = {
      ...tinyWorld,
      solution: {
        ...tinyWorld.solution,
        steps: [{
          ...tinyWorld.solution.steps[0],
          effects: [
            ...tinyWorld.solution.steps[0].effects,
            { kind: 'reveal-clue', clueId: 'hidden-note' },
          ],
        }],
      },
    };
    mockFixedAdventure(world);
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settingsFor());

    type(target, 'take brass key');
    type(target, 'use brass key');

    const response = target.querySelector('.play-entry:last-child p:not(.play-typed)');
    expect(response?.textContent).toContain(
      'New Clue recorded in Evidence found: hidden note.',
    );
    expect(response?.textContent).not.toContain('quiet gem');
    expect(target.querySelector('#play-response')?.textContent).toContain(
      'New Clue recorded in Evidence found: hidden note.',
    );
  });

  it('starts with one focusable h1 above h2 section headings', () => {
    const target = renderTiny();

    const title = target.firstElementChild as HTMLElement;
    expect(title.tagName).toBe('H1');
    expect(title.textContent).toBe('Tiny adventure');
    expect(title.tabIndex).toBe(-1);
    expect(target.querySelectorAll('h1')).toHaveLength(1);
    expect(text(target, 'h2')).toEqual([
      'Current location', 'Ending', 'What happened so far', 'Visited Places',
      'Things carried', 'Evidence found', 'Open questions', 'People involved',
    ]);
  });

  it('shows a playable fixed world', () => {
    const settings = settingsFor();
    const target = document.createElement('main');

    renderPlayScreen(target, settings);

    const selected = selectFixedAdventure(settings);
    const named = {
      ...selected.world,
      names: worldNamesFrom(selected.pack, selected.world),
    };
    expect(target.querySelector('.play-place-name')?.textContent)
      .toBe(describePlay(named, play.startPlay(named)).placeName);
    expect(target.querySelector('form')).not.toBeNull();
  });

  it('keeps the story title unchanged by commands and undo', () => {
    const target = renderTiny();
    type(target, 'take brass key');
    type(target, 'undo');
    expect(target.querySelector('h1')?.textContent).toBe('Tiny adventure');
    expect(target.querySelector('.play-plot-name')).toBeNull();
  });

  it('keeps hidden names and aliases out of titles, including resumed games', () => {
    const settings = settingsFor();
    const commands = ['take brass key', 'use brass key', 'go to old tower'];
    for (const history of [[], commands]) {
      mockFixedAdventure(tinyWorld, {
        ...tinyPack,
        plots: [{ ...tinyPack.plots[0], name: 'Find quiet gem at the tower' }],
      });
      const target = document.createElement('main');
      renderPlayScreen(target, settings, {
        commands: history, commandModes: history.map(() => 'content'),
      });
      expect(target.querySelector('h1')?.textContent).toBe('Cosy mystery adventure');
      if (history.length) {
        expect(target.querySelector('.play-place-name')?.textContent).toBe('old tower');
        type(target, 'look');
        type(target, 'undo');
        expect(target.querySelector('h1')?.textContent).toBe('Cosy mystery adventure');
      }
    }
  });

  it('inserts the authored title as plain text', () => {
    mockFixedAdventure(tinyWorld, {
      ...tinyPack, plots: [{ ...tinyPack.plots[0], name: '<img src=x onerror=alert(1)>' }],
    });
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());
    expect(target.querySelector('h1')?.textContent).toBe('<img src=x onerror=alert(1)>');
    expect(target.querySelector('img')).toBeNull();
  });

  it('shows authored names and safe prose', () => {
    const settings = settingsFor();
    const { world, pack } = selectFixedAdventure(settings);
    const target = document.createElement('main');

    renderPlayScreen(target, settings);

    expect(target.querySelector('.play-place-name')?.textContent)
      .toBe(pack.places.find(({ id }) => id === world.startPlaceId)?.name);
    expect(target.querySelector('.play-description')?.textContent)
      .toBe(pack.places.find(({ id }) => id === world.startPlaceId)?.description.join(''));
    expect(target.querySelector('.play-introduction')?.textContent).not.toBe('');
    expect(target.textContent).not.toContain('river-token');
    expect(target.querySelector('form')).not.toBeNull();
  });

  it('does not mask a prose word used as an ambiguous alias', () => {
    const pack: ContentPack = {
      ...tinyPack,
      places: tinyPack.places.map((place) => ({
        ...place,
        name: place.id === 'gate' ? 'North the Hall' : 'South the Hall',
      })),
      plots: tinyPack.plots.map((plot) => ({ ...plot, introduction: ['We gather in the hall.'] })),
    };
    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');

    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('.play-introduction')?.textContent).toBe('We gather in the hall.');
  });

  it('keeps ordinary marks in the Wash room while the Rail mark is hidden', () => {
    const target = document.createElement('main');
    renderPlayScreen(target, parseShareWord('falseaccusation-short'));

    for (const command of ['go Cake tent', 'go Records desk', 'go Witness bench', 'go Wash room']) {
      type(target, command);
    }

    expect(target.querySelector('.play-description')?.textContent)
      .toContain('One has a curved red mark of jam and a small silver scrape.');
    type(target, 'take Jam cloth');
    expect(target.querySelector('.play-sidebar')?.textContent)
      .toContain('A cloth with a curved red mark and a thin silver scrape along one edge.');
    expect(target.querySelector('.play-sidebar')?.textContent)
      .toContain('The silver scrape and curved red mark point in the same direction as the tilted table rail.');
    expect(target.querySelector('.play-sidebar')?.textContent).not.toContain('Rail mark');
  });

  it('keeps generic aliases in prose but hides full names and multi-word aliases', () => {
    const pack: ContentPack = {
      ...tinyPack,
      places: tinyPack.places.map((place) =>
        place.id === 'gate'
          ? { ...place, description: [
            'The empty gem stand makes everyone whisper. The quiet gem is missing.',
            ' A hidden note points to the gem.',
          ] }
          : place),
      items: tinyPack.items.map((item) =>
        item.id === 'hidden-gem' ? { ...item, name: 'very quiet gem' } : item),
    };
    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');

    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('.play-description')?.textContent)
      .toBe('The empty gem stand makes everyone whisper. something is missing. some evidence points to the gem.');
  });

  it('still hides a complete one-word name in authored prose', () => {
    const pack: ContentPack = {
      ...tinyPack,
      clues: tinyPack.clues.map((clue) =>
        clue.id === 'hidden-note' ? { ...clue, name: 'Hush' } : clue),
      places: tinyPack.places.map((place) =>
        place.id === 'gate' ? { ...place, description: ['Hush is not yet known.'] } : place),
    };
    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');

    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('.play-description')?.textContent)
      .toBe('some evidence is not yet known.');
  });

  it('does not hide a word shared by a discovered item and a hidden Place', () => {
    const pack: ContentPack = {
      ...tinyPack,
      places: tinyPack.places.map((place) =>
        place.id === 'old-tower'
          ? { ...place, name: 'Judging table', description: [] }
          : place),
      items: tinyPack.items.map((item) =>
        item.id === 'brass-key'
          ? { ...item, name: 'Table hook', description: ['The padded Table hook is ready to use.'] }
          : item),
    };
    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');

    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('.play-items-here')?.textContent).toContain('Table hook');
    expect(target.querySelector('.play-items-here')?.textContent).not.toMatch(
      /somewhere hook|somewhere bay/i,
    );
  });

  it('keeps an exposed place name in prose after leaving, replaying and undoing', () => {
    const world: AdventureWorld = {
      ...tinyWorld,
      places: [...tinyWorld.places, { id: 'secret-garden' }],
      exits: [...tinyWorld.exits, {
        id: 'garden-walk', fromPlaceId: 'old-tower', toPlaceId: 'secret-garden', locked: false,
      }],
      solution: { ...tinyWorld.solution, goal: { placeId: 'secret-garden', conditions: {} } },
    };
    const pack: ContentPack = {
      ...tinyPack,
      places: [...tinyPack.places, {
        id: 'secret-garden', name: 'Secret garden', description: [],
      }],
      plots: tinyPack.plots.map((plot) => ({
        ...plot,
        introduction: [...plot.introduction, ' Remember ', { kind: 'place', id: 'secret-garden' },
          ' and Secret garden.'],
      })),
    };
    const commands = ['take brass key', 'use brass key', 'go old tower', 'go gate'];
    const commandModes = commands.map(() => 'content' as const);
    mockFixedAdventure(world, pack);
    const target = document.createElement('main');
    document.body.append(target);

    renderPlayScreen(target, settingsFor(), { commands, commandModes });

    expect(target.querySelector('.play-place-name')?.textContent).toBe('gate');
    expect(target.querySelector('.play-introduction')?.textContent)
      .toBe('Find quiet gem and hidden note. Remember Secret garden and Secret garden.');
    type(target, 'go Secret garden');
    expect(target.querySelector('.play-log')?.lastElementChild?.textContent)
      .toContain('That name is not one you have discovered.');
    type(target, 'undo');

    expect(target.querySelector('.play-place-name')?.textContent).toBe('old tower');
    expect(target.querySelector('.play-introduction')?.textContent)
      .toBe('Find quiet gem and hidden note. Remember Secret garden and Secret garden.');

    const replayed = document.createElement('main');
    document.body.append(replayed);
    mockFixedAdventure(world, pack);
    renderPlayScreen(replayed, settingsFor(), { commands, commandModes });
    expect(replayed.querySelector('.play-place-name')?.textContent).toBe('gate');
    expect(replayed.querySelector('.play-introduction')?.textContent)
      .toBe('Find quiet gem and hidden note. Remember Secret garden and Secret garden.');
  });

  it('uses the world item location for prose references', () => {
    const target = renderTiny();
    expect(target.querySelector('.play-introduction')?.textContent).toBe('Find something and a clue.');
    expect(target.textContent).not.toContain('quiet gem');

    type(target, 'take brass key');
    type(target, 'use brass key');
    type(target, 'go old tower');
    expect(target.querySelector('.play-items-here')?.textContent).toContain('It glimmers softly.');
    expect(text(target, '.play-sidebar ul').join('')).toContain('It names the unseen garden.');
    type(target, 'go gate');
    expect(target.querySelector('.play-introduction')?.textContent)
      .toBe('Find quiet gem and hidden note.');
  });

  it('keeps names in prose after their items and people have been discovered', () => {
    const world: AdventureWorld = {
      ...tinyWorld,
      solution: {
        ...tinyWorld.solution,
          goal: { placeId: 'old-tower', conditions: { itemsHeld: ['hidden-gem'] } },
      },
    };
    const pack: ContentPack = {
      ...tinyPack,
      characters: [...tinyPack.characters, {
        id: 'tower-keeper', name: 'Tower keeper', placeId: 'old-tower',
        description: ['A quiet guardian.'], motive: [],
      }],
      plots: tinyPack.plots.map((plot) => ({
        ...plot,
        introduction: [...plot.introduction, ' Remember ', { kind: 'character', id: 'tower-keeper' },
          ' and ', { kind: 'item', id: 'hidden-gem' }, '.'],
      })),
    };
    mockFixedAdventure(world, pack);
    const target = document.createElement('main');
    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('.play-introduction')?.textContent)
      .toBe('Find something and a clue. Remember someone and something.');
    type(target, 'take brass key');
    type(target, 'use brass key');
    type(target, 'go old tower');
    expect(target.querySelector('.play-introduction')?.textContent)
      .toBe('Find quiet gem and hidden note. Remember Tower keeper and quiet gem.');
    type(target, 'go gate');

    expect(target.querySelector('.play-introduction')?.textContent)
      .toBe('Find quiet gem and hidden note. Remember Tower keeper and quiet gem.');
  });

  it('does not reveal a moved item at its authored pack location', () => {
    mockFixedAdventure({
      ...tinyWorld,
      items: tinyWorld.items.map((item) =>
        item.id === 'hidden-gem' ? { ...item, placeId: 'old-tower' } : item),
    });
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('.play-introduction')?.textContent).toBe('Find something and a clue.');
    expect(target.querySelector('.play-introduction')?.textContent).not.toContain('quiet gem');
  });

  it('shows a person’s motive only after the player talks to them', () => {
    const target = renderTiny();

    expect(target.querySelector('.play-people')?.textContent).toContain('The keeper holds a lamp.');
    expect(target.textContent).not.toContain('She wants');
    type(target, 'talk');
    expect(target.querySelector('.play-log')?.textContent).toContain('She wants something kept safe.');
    expect(target.querySelector('.play-people')?.textContent).not.toContain('She wants');
  });

  it('opens a Conversation before offering and advancing authored topics', () => {
    const pack: ContentPack = {
      ...tinyPack,
      characters: tinyPack.characters.map((person) => ({
        ...person,
        conversations: [...person.conversations ?? [], {
          id: 'key',
          label: 'The brass key',
          aliases: ['key'],
          response: ['The old key opens the garden path.'],
        }],
      })),
    };
    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settingsFor());
    const input = target.querySelector<HTMLInputElement>('#play-command')!;

    expect(target.querySelector('.play-conversation-topic')).toBeNull();
    type(target, 'talk to old keeper');
    expect(target.querySelector('.play-log')?.textContent).toContain('She wants');
    const button = [...target.querySelectorAll<HTMLButtonElement>('.play-conversation-topic')]
      .find((candidate) => candidate.textContent === 'The lost lamp');

    expect(button).toBeInstanceOf(HTMLButtonElement);
    expect(target.querySelector('#play-response')?.textContent).toContain('She wants');
    button!.click();

    expect(target.querySelector('.play-log')?.textContent)
      .toContain('The lamp went out');
    expect(target.querySelector('.play-log')?.textContent)
      .toContain('Try taking the brass key.');
    expect(target.querySelector('.play-sidebar')?.textContent).not.toContain('Try taking');
    expect(text(target, '.play-conversation-topic')).toEqual(['The brass key']);
    expect(target.querySelector('#play-response')?.textContent).toContain('The lamp went out');
    expect(document.activeElement).toBe(input);
  });

  it('requires a Character name when several are present', () => {
    const pack: ContentPack = {
      ...tinyPack,
      characters: [...tinyPack.characters, {
        id: 'gardener', name: 'The gardener', placeId: 'gate',
        description: ['The gardener tends the path.'], motive: ['She knows the gate.'],
        conversations: [{
          id: 'path', label: 'The garden path', aliases: ['path'],
          response: ['The path runs beyond the gate.'],
        }],
      }],
    };
    mockFixedAdventure(tinyWorld, pack);
    const target = document.createElement('main');
    document.body.append(target);
    const onCommand = vi.fn();
    renderPlayScreen(target, settingsFor(), { onCommand });

    type(target, 'talk');

    expect(target.querySelector('.play-log')?.textContent).not.toContain('greets you');
    expect(target.querySelector('.play-conversation-topic')).toBeNull();
    expect(target.querySelector('#play-response')?.textContent)
      .toContain('Which person do you mean? The old keeper, The gardener.');
    expect(target.querySelector<HTMLInputElement>('#play-command')?.value).toBe('talk');
    expect(onCommand).not.toHaveBeenCalled();
  });

  it('gives clicked and typed topic aliases the same visible response', () => {
    const clicked = renderTiny();
    type(clicked, 'talk to old keeper');
    clicked.querySelector<HTMLButtonElement>('.play-conversation-topic')!.click();
    const clickedResponse = clicked.querySelector(
      '.play-entry:last-child p:last-child',
    )?.textContent;

    const typed = renderTiny();
    type(typed, 'talk to old keeper');
    type(typed, 'talk to old keeper about lamp');
    const typedResponse = typed.querySelector(
      '.play-entry:last-child p:last-child',
    )?.textContent;

    expect(typedResponse).toBe(clickedResponse);
  });

  it('opens a Conversation before a directly typed topic and keeps undo and replay coherent', () => {
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    document.body.append(target);
    const onCommand = vi.fn();
    renderPlayScreen(target, settingsFor(), { onCommand });
    const command = 'talk to old keeper about lamp';
    const evidenceBefore = target.querySelector('.play-sidebar')?.textContent;

    type(target, command);
    const response = target.querySelector(
      '.play-entry:last-child p:last-child',
    )?.textContent ?? '';

    expect(response.indexOf('greets you')).toBeGreaterThan(-1);
    expect(response.indexOf('She wants')).toBeGreaterThan(response.indexOf('greets you'));
    expect(response.indexOf('The lamp went out')).toBeGreaterThan(response.indexOf('She wants'));
    expect(response.match(/greets you/g)).toHaveLength(1);
    expect(target.querySelector('.play-sidebar')?.textContent).toBe(evidenceBefore);
    expect(onCommand).toHaveBeenCalledWith([command], ['content-forgiving']);
    expect(target.querySelector('.play-conversation-topic')).toBeNull();

    type(target, 'undo');
    expect(target.querySelector('.play-conversation-topic')).toBeNull();
    type(target, 'talk to old keeper');
    expect(text(target, '.play-conversation-topic')).toEqual(['The lost lamp']);

    const replayed = document.createElement('main');
    mockFixedAdventure(tinyWorld);
    renderPlayScreen(replayed, settingsFor(), {
      commands: [command],
      commandModes: ['content-forgiving'],
    });
    expect(replayed.querySelector('.play-entry p:last-child')?.textContent).toBe(response);
    expect(replayed.querySelectorAll('.play-entry')).toHaveLength(1);
    expect(replayed.querySelector('.play-conversation-topic')).toBeNull();

    const undoneReplay = document.createElement('main');
    mockFixedAdventure(tinyWorld);
    renderPlayScreen(undoneReplay, settingsFor(), {
      commands: [command, 'undo'],
      commandModes: ['content-forgiving', 'content-forgiving'],
    });
    expect(undoneReplay.querySelector('.play-conversation-topic')).toBeNull();
  });

  it('matches topic aliases and keeps unknown topics recoverable', () => {
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    document.body.append(target);
    const onCommand = vi.fn();
    renderPlayScreen(target, settingsFor(), { onCommand });
    const input = target.querySelector<HTMLInputElement>('#play-command')!;

    type(target, 'talk to old keeper');
    type(target, 'talk to old keeper about sandwiches');
    expect(target.querySelector('.play-log')?.textContent)
      .toContain('Try asking about The lost lamp');
    expect(input.value).toBe('talk to old keeper about sandwiches');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(onCommand).toHaveBeenCalledTimes(1);
    type(target, 'talk to old keeper about lamp');
    expect(target.querySelector('.play-log')?.textContent)
      .toContain('The lamp went out');
    expect(onCommand).toHaveBeenLastCalledWith([
      'talk to old keeper',
      'talk to old keeper about lamp',
    ], ['content-forgiving', 'content-forgiving']);
    type(target, 'talk to old keeper about lamp');
    expect(input.value).toBe('talk to old keeper about lamp');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(onCommand).toHaveBeenCalledTimes(2);
  });

  it('replays progressive hints and restores state through undo', () => {
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settingsFor(), {
      commands: ['hint', 'hint', 'hint', 'undo'],
      commandModes: ['content', 'content', 'content', 'content'],
    });

    expect(target.querySelector('.play-log')?.textContent)
      .toContain('Try taking the brass key.');
    expect(target.querySelector('.play-sidebar')?.textContent).not.toContain('hidden gem');
  });

  it('replays dialogue without adding clues and keeps undo coherent', () => {
    mockFixedAdventure(tinyWorld);
    const target = document.createElement('main');
    document.body.append(target);
    renderPlayScreen(target, settingsFor(), {
      commands: ['talk to old keeper', 'talk to old keeper about lamp', 'undo'],
      commandModes: ['content', 'content', 'content'],
    });

    expect(target.querySelector('.play-log')?.textContent)
      .toContain('The lamp went out');
    expect(target.querySelector('.play-sidebar')?.textContent).toContain('carved note');
    expect(target.querySelector('.play-sidebar')?.textContent).not.toContain('hidden note');
    expect(text(target, '.play-conversation-topic')).toEqual(['The lost lamp']);
  });

  it('shows a plain message when the fixed world cannot be selected', () => {
    vi.mocked(selectFixedAdventure).mockImplementationOnce(() => {
      throw new RangeError('The fixed Adventure is invalid.');
    });
    const target = document.createElement('main');

    expect(renderPlayScreen(target, settingsFor())).toBe(false);

    expect(target.querySelector('[role="alert"]')?.textContent).toBe(unplayableMessage);
    expect(target.querySelector('h1')?.textContent).toBe(playScreenTitle);
    expect(target.querySelector('form')).toBeNull();
  });

  it('shows the accessible message for invalid settings', () => {
    const target = document.createElement('main');

    renderPlayScreen(target, { ...settingsFor(), catalogueId: 'missing' });

    expect(target.querySelector('[role="alert"]')?.textContent).toBe(unplayableMessage);
    expect(target.querySelector<HTMLElement>('h1')?.tabIndex).toBe(-1);
    expect(target.querySelector('form')).toBeNull();
  });

  it('shows the accessible message for an invalid world', () => {
    mockFixedAdventure({ ...tinyWorld, startPlaceId: 'missing-place' });
    const target = document.createElement('main');

    renderPlayScreen(target, settingsFor());

    expect(target.querySelector('[role="alert"]')?.textContent).toBe(unplayableMessage);
    expect(target.querySelector<HTMLElement>('h1')?.tabIndex).toBe(-1);
    expect(target.querySelector('form')).toBeNull();
  });

  it.each([
    ['fixed selection', selectFixedAdventure],
    ['play setup', play.startPlay],
  ] as const)('rethrows unexpected errors from %s without showing the unplayable message', (_, operation) => {
    const error = new TypeError('Unexpected programming error.');
    vi.mocked(operation).mockImplementationOnce(() => { throw error; });
    const target = document.createElement('main');
    target.textContent = 'Previous screen';

    expect(() => renderPlayScreen(target, settingsFor())).toThrow(error);
    expect(target.querySelector('[role="alert"]')).toBeNull();
    expect(target.textContent).toBe('Previous screen');
  });
});
