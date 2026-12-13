// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdventureWorld } from './adventure-world';
import type { PlayWorld } from './engine/play';
import { parseShareWord } from './adventure-settings';
import { selectFixedAdventure } from './fixed-adventures';
import { replayCommands } from './engine/play';
import { worldNamesFrom } from './content/world-names';
import {
  findWinningCommands, SOLUTION_SEARCH_LIMIT, solutionModeEnabled,
} from './solution';

const tinyWorld: PlayWorld = {

  startPlaceId: 'gate',
  places: [{ id: 'gate' }, { id: 'old-tower' }],
  exits: [
    { id: 'path', fromPlaceId: 'gate', toPlaceId: 'old-tower', locked: true },
    { id: 'steps', fromPlaceId: 'old-tower', toPlaceId: 'gate', locked: false },
  ],
  items: [{ id: 'brass-key', placeId: 'gate' }],
  clues: [],
  solution: {
    steps: [{
      id: 'open-path', placeId: 'gate', conditions: { itemsHeld: ['brass-key'] },
      effects: [{ kind: 'unlock-exit', exitId: 'path' }],
    }],
    goal: { placeId: 'old-tower', conditions: { stepsDone: ['open-path'] } },
  },
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('solution mode', () => {
  it('is enabled only by the explicit environment flag', () => {
    vi.stubEnv('VITE_SOLUTION_MODE', '');
    expect(solutionModeEnabled()).toBe(false);
    vi.stubEnv('VITE_SOLUTION_MODE', '0');
    expect(solutionModeEnabled()).toBe(false);
    vi.stubEnv('VITE_SOLUTION_MODE', '1');
    expect(solutionModeEnabled()).toBe(true);
  });

  it('finds a deterministic winning route through the real parser and play state', () => {
    expect(findWinningCommands(tinyWorld)).toEqual([
      'take brass key',
      'use brass key',
      'go to old tower',
    ]);
  });

  it('finds a deterministic route in a world', () => {
    const world: PlayWorld = {
      ...tinyWorld,

      solution: {
        steps: [
          {
            id: 'open-path',
            placeId: 'gate',
            conditions: { itemsHeld: ['brass-key'] },
            choiceId: 'gate-choice',
            effects: [{ kind: 'unlock-exit', exitId: 'path' }],
          },
          {
            id: 'keep-path',
            placeId: 'gate',
            conditions: { itemsHeld: ['brass-key'] },
            choiceId: 'gate-choice',
            effects: [],
          },
        ],
        goal: { placeId: 'old-tower', conditions: { stepsDone: ['open-path'] } },
        endings: [{ id: 'win', outcome: 'win' }],
      },
    };
    expect(findWinningCommands(world).length).toBeGreaterThan(0);
  });

  it('returns no route for a world with no solution', () => {
    const world: AdventureWorld = {
      ...tinyWorld,
      solution: {
        steps: [],
        goal: { placeId: 'nowhere', conditions: {} },
      },
      places: [...tinyWorld.places, { id: 'nowhere' }],
    };
    expect(findWinningCommands(world)).toEqual([]);
  });

  it('does not search beyond the documented state limit', () => {
    expect(SOLUTION_SEARCH_LIMIT).toBe(100_000);
  });

  it('finds a fixed short route', () => {
    const world = selectFixedAdventure(parseShareWord('silverteapot-short')).world;
    const route = findWinningCommands(world);
    expect(route.length).toBeGreaterThan(0);
    expect(replayCommands(world, route).goalReached).toBe(true);
  });

  it('finds Borrowed Honey consequences through their Conversation topics', () => {
    const selected = selectFixedAdventure(parseShareWord('alteredledger-short'));
    const world: PlayWorld = {
      ...selected.world,
      names: worldNamesFrom(selected.pack, selected.world),
    };
    const route = findWinningCommands(world);

    expect(route).toEqual(expect.arrayContaining([
      expect.stringMatching(/^talk to Mina Wren about /),
      expect.stringMatching(/^talk to Clara Cobb about /),
      expect.stringMatching(/^talk to Nell Mallow about /),
    ]));
    expect(route.every((command) => !/^choose choice \d+$/i.test(command))).toBe(true);
    expect(replayCommands(world, route).goalReached).toBe(true);
  });

  it.each(['medium', 'long'] as const)('finds a fixed route: %s', (length) => {
    const world = selectFixedAdventure(parseShareWord(`silverteapot-${length}`)).world;
    const route = findWinningCommands(world);
    expect(route.length).toBeGreaterThan(0);
    expect(replayCommands(world, route).goalReached).toBe(true);
  }, 30_000);
});
