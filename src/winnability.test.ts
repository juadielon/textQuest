import { describe, expect, it } from 'vitest';
import type { AdventureWorld } from './adventure-world';
import { replayCommands, type PlayWorld } from './engine/play';
import { findWinningCommands } from './solution';
import {
  canonicalPresentationChoiceIds,
  checkWinnability,
  MAX_SEARCH_STATES,
} from './winnability';

function world(overrides: Partial<AdventureWorld> = {}): AdventureWorld {
  return {

    startPlaceId: 'gate',
    places: [{ id: 'gate' }, { id: 'goal' }],
    exits: [{ id: 'path', fromPlaceId: 'gate', toPlaceId: 'goal', locked: false }],
    items: [],
    clues: [],
    solution: {
      steps: [],
      goal: { placeId: 'goal', conditions: {} },
    },
    ...overrides,
  };
}

describe('checkWinnability', () => {
  it('uses a bounded search', () => {
    expect(MAX_SEARCH_STATES).toBe(750_000);
  });

  it('finds a winnable world', () => {
    expect(checkWinnability(world())).toMatchObject({ winnable: true });
  });

  it('reports an unwinnable world', () => {
    const blocked = world({
      exits: [{ id: 'path', fromPlaceId: 'gate', toPlaceId: 'goal', locked: true }],
    });
    expect(checkWinnability(blocked)).toMatchObject({ winnable: false });
  });

  it('finds a route through an item step that is not named by the goal', () => {
    const checked = world({
      exits: [{ id: 'path', fromPlaceId: 'gate', toPlaceId: 'goal', locked: true }],
      items: [{ id: 'fuse', placeId: 'gate' }],
      solution: {
        steps: [{
          id: 'fit-fuse',
          placeId: 'gate',
          conditions: { itemsHeld: ['fuse'] },
          effects: [{ kind: 'unlock-exit', exitId: 'path' }],
        }],
        goal: { placeId: 'goal', conditions: {} },
      },
    });

    const route = findWinningCommands(checked);
    expect(route).not.toEqual([]);
    expect(replayCommands(checked, route).goalReached).toBe(true);
  });

  it('examines carried physical evidence to expose its record', () => {
    const checked: PlayWorld = {
      ...world({
        startPlaceId: 'gate',
        items: [{
          id: 'broken-watch',
          placeId: 'gate',
          revealClueIds: ['watch-record'],
        }],
        clues: [
          { id: 'watch-record', placeId: 'gate', requiresExamination: true },
          { id: 'clock-record', placeId: 'gate', requiresExamination: true },
        ],
        solution: {
          steps: [{
            id: 'compare-clocks',
            placeId: 'gate',
            conditions: {
              cluesRevealed: ['watch-record', 'clock-record'],
            },
            effects: [],
          }],
          goal: { placeId: 'gate', conditions: { stepsDone: ['compare-clocks'] } },
        },
      }),
      names: {
        places: [{ id: 'gate', name: 'Gate' }, { id: 'goal', name: 'Goal' }],
        items: [{
          id: 'broken-watch',
          name: 'Broken watch',
          description: ['A watch with a cracked crystal.'],
        }],
        clues: [
          { id: 'watch-record', name: 'Broken watch', reading: ['Stopped at 9:11 pm.'] },
          { id: 'clock-record', name: 'Clock record', reading: ['Stopped at 9:11 pm.'] },
        ],
        people: [],
      },
    };

    const route = findWinningCommands(checked);

    expect(route).toContain('examine Broken watch');
    expect(replayCommands(checked, route).goalReached).toBe(true);
  });

  it('routes through a same-named physical source without an explicit record link', () => {
    const checked: PlayWorld = {
      ...world({
        startPlaceId: 'gate',
        items: [{
          id: 'broken-watch',
          placeId: 'gate',
        }],
        clues: [{ id: 'watch-record', placeId: 'gate', requiresExamination: true }],
        solution: {
          steps: [{
            id: 'confirm-watch',
            placeId: 'gate',
            conditions: { cluesRevealed: ['watch-record'] },
            effects: [],
          }],
          goal: { placeId: 'gate', conditions: { stepsDone: ['confirm-watch'] } },
        },
      }),
      names: {
        places: [{ id: 'gate', name: 'Gate' }, { id: 'goal', name: 'Goal' }],
        items: [{ id: 'broken-watch', name: 'Broken watch', description: [] }],
        clues: [{ id: 'watch-record', name: 'Broken watch', reading: ['Stopped.'] }],
        people: [],
      },
    };

    const route = findWinningCommands(checked);

    expect(route).toContain('take Broken watch');
    expect(route).toContain('examine Broken watch');
    expect(replayCommands(checked, route).goalReached).toBe(true);
  });

  it('searches all available physical records as one monotonic action', () => {
    const checked = world({
      startPlaceId: 'gate',
      places: [{ id: 'gate' }],
      exits: [],
      items: [
        {
          id: 'broken-watch',
          placeId: 'gate',
          revealClueIds: ['watch-record'],
        },
        {
          id: 'clock-photo',
          placeId: 'gate',
          revealClueIds: ['clock-record'],
        },
      ],
      clues: [
        { id: 'watch-record', requiresExamination: true },
        { id: 'clock-record', requiresExamination: true },
      ],
      solution: {
        steps: [{
          id: 'confirm-time',
          placeId: 'gate',
          conditions: { cluesRevealed: ['watch-record', 'clock-record'] },
          effects: [],
        }],
        goal: { placeId: 'gate', conditions: { stepsDone: ['confirm-time'] } },
      },
    });

    expect(checkWinnability(checked, [], 3)).toMatchObject({ winnable: true });
  });

  it('examines a puzzle-awarded physical item without a place ID', () => {
    const checked = world({
      startPlaceId: 'gate',
      places: [{ id: 'gate' }],
      exits: [],
      items: [{
        id: 'awarded-watch',
        revealClueIds: ['watch-record'],
      }],
      clues: [{ id: 'watch-record', requiresExamination: true }],
      solution: {
        steps: [{
          id: 'receive-watch',
          placeId: 'gate',
          conditions: {},
          effects: [{ kind: 'give-item', itemId: 'awarded-watch' }],
        }, {
          id: 'confirm-watch',
          placeId: 'gate',
          conditions: {
            itemsHeld: ['awarded-watch'],
            cluesRevealed: ['watch-record'],
          },
          effects: [],
        }],
        goal: { placeId: 'gate', conditions: { stepsDone: ['confirm-watch'] } },
      },
    });

    expect(checkWinnability(checked)).toMatchObject({
      winnable: true,
      unreachableStepIds: [],
    });
  });

  it('does not treat an unavailable no-effect item preparation as reachable', () => {
    const checked = world({
      places: [{ id: 'gate' }, { id: 'goal' }, { id: 'sealed' }],
      items: [
        { id: 'tool', placeId: 'gate' },
        { id: 'remote-part', placeId: 'sealed' },
      ],
      solution: {
        steps: [{
          id: 'prepare-tool',
          placeId: 'gate',
          conditions: { itemsHeld: ['tool'] },
          effects: [],
          useItemId: 'tool',
          useTarget: { kind: 'item', id: 'remote-part' },
        }],
        goal: { placeId: 'goal', conditions: {} },
      },
    });

    const result = checkWinnability(checked);
    expect(result).toMatchObject({ winnable: true });
    expect(result).not.toHaveProperty('tooLarge');
    if (!('tooLarge' in result)) {
      expect(result.unreachableStepIds).toContain('prepare-tool');
    }
  });

  it('rejects an unwinnable world with apparently sourced evidence', () => {
    const clues = Array.from({ length: 10 }, (_, index) => ({
      id: `record-${index}`,
      placeId: 'sealed',
      requiresExamination: true as const,
    }));
    const checked = world({
      places: [{ id: 'gate' }, { id: 'goal' }, { id: 'sealed' }],
      exits: [{ id: 'path', fromPlaceId: 'gate', toPlaceId: 'goal', locked: false }],
      clues,
      solution: {
        steps: [{
          id: 'finish-case',
          placeId: 'goal',
          conditions: { cluesRevealed: clues.map(({ id }) => id) },
          effects: [],
        }],
        goal: { placeId: 'goal', conditions: { stepsDone: ['finish-case'] } },
      },
    });

    expect(checkWinnability(checked)).toMatchObject({ winnable: false });
    expect(checkWinnability(checked)).not.toHaveProperty('tooLarge');
  });

  it('counts an explicit read before a required examination clue can settle progress', () => {
    const checked = world({
      startPlaceId: 'gate',
      places: [{ id: 'gate' }, { id: 'goal' }],
      exits: [{
        id: 'path', fromPlaceId: 'gate', toPlaceId: 'goal', locked: true,
      }],
      clues: [{ id: 'record', placeId: 'gate', requiresExamination: true }],
      solution: {
        steps: [{
          id: 'open-path',
          placeId: 'gate',
          conditions: { cluesRevealed: ['record'] },
          effects: [{ kind: 'unlock-exit', exitId: 'path' }],
        }],
        goal: { placeId: 'goal', conditions: {} },
      },
    });

    expect(checkWinnability(checked, [], 2)).toEqual({
      winnable: false,
      tooLarge: true,
    });
  });

  it('returns unknown when the cap is hit after a winning route', () => {
    const checked = world({
      exits: [],
      solution: {
        steps: [
          {
            id: 'win-now', placeId: 'gate', choiceId: 'ending',
            conditions: {}, effects: [{ kind: 'end-adventure', endingId: 'win' }],
          },
          {
            id: 'stay', placeId: 'gate', choiceId: 'ending',
            conditions: {}, effects: [],
          },
        ],
        goal: { placeId: 'goal', conditions: {} },
        endings: [{ id: 'win', outcome: 'win' }],
      },
    });

    expect(checkWinnability(checked, [], 2)).toEqual({
      winnable: false,
      tooLarge: true,
    });
  });

  it('does not auto-complete a decision after reading evidence', () => {
    const checked = world({
      exits: [{
        id: 'path', fromPlaceId: 'gate', toPlaceId: 'goal', locked: true,
      }],
      items: [{
        id: 'notebook', placeId: 'gate', recordsClues: true,
        revealClueIds: ['warning'],
      }],
      clues: [{ id: 'warning' }],
      solution: {
        steps: [
          {
            id: 'accept-warning', placeId: 'gate', choiceId: 'response',
            conditions: { itemsHeld: ['notebook'], cluesRevealed: ['warning'] },
            effects: [{ kind: 'end-adventure', endingId: 'failed' }],
          },
          {
            id: 'ignore-warning', placeId: 'gate', choiceId: 'response',
            conditions: { itemsHeld: ['notebook'], cluesRevealed: ['warning'] },
            effects: [],
          },
          {
            id: 'open-after-failure',
            placeId: 'gate',
            conditions: { stepsDone: ['accept-warning'] },
            effects: [{ kind: 'unlock-exit', exitId: 'path' }],
          },
        ],
        goal: { placeId: 'goal', conditions: {} },
        endings: [{ id: 'failed', outcome: 'failure' }],
      },
    });

    expect(checkWinnability(checked)).toMatchObject({ winnable: false });
  });

  it('models a corroborating record comparison as a notebook use action', () => {
    const checked = world({
      exits: [{
        id: 'path', fromPlaceId: 'gate', toPlaceId: 'goal', locked: true,
      }],
      items: [{ id: 'notebook', placeId: 'gate', recordsClues: true }],
      clues: [{ id: 'record', placeId: 'gate', requiresExamination: true }],
      solution: {
        steps: [{
          id: 'confirm-record',
          placeId: 'gate',
          conditions: {
            itemsHeld: ['notebook'],
            cluesRevealed: ['record'],
          },
          effects: [{ kind: 'unlock-exit', exitId: 'path' }],
        }],
        goal: {
          placeId: 'goal',
          conditions: { stepsDone: ['confirm-record'] },
        },
      },
    });

    expect(checkWinnability(checked)).toMatchObject({
      winnable: true,
      unreachableStepIds: [],
    });

    const withoutNotebook = {
      ...checked,
      items: [{ id: 'notebook', recordsClues: true } as const],
    };
    expect(checkWinnability(withoutNotebook)).toMatchObject({
      winnable: false,
      unreachableStepIds: ['confirm-record'],
    });
  });

  it('checks items and puzzle steps', () => {
    const checked = world({
      items: [{ id: 'key', placeId: 'gate' }],
      solution: {
        steps: [{
          id: 'open-door',
          placeId: 'gate',
          conditions: { itemsHeld: ['key'] },
          effects: [{ kind: 'unlock-exit', exitId: 'path' }],
        }],
        goal: { placeId: 'goal', conditions: { stepsDone: ['open-door'] } },
      },
    });
    expect(checkWinnability(checked)).toMatchObject({ winnable: true });
  });

  it('returns the choice and ending data for a world', () => {
    const checked = world({
      solution: {
        endings: [{ id: 'win', outcome: 'win' }],
        steps: [{
          id: 'finish',
          placeId: 'gate',
          choiceId: 'ending-choice',
          conditions: {},
          effects: [{ kind: 'end-adventure', endingId: 'win' }],
        }, {
          id: 'leave',
          placeId: 'gate',
          choiceId: 'ending-choice',
          conditions: {},
          effects: [],
        }],
        goal: { placeId: 'goal', conditions: { stepsDone: ['finish'] } },
      },
    });
    expect(checkWinnability(checked)).toMatchObject({
      winnable: true,
      reachableEndingIds: ['win'],
    });
  });

  it('does not multiply search states for presentation-only choice groups', () => {
    const steps = Array.from({ length: 24 }, (_, index) => [
      {
        id: `kind-${index}`,
        placeId: 'gate',
        choiceId: `tone-${index}`,
        conditions: {},
        effects: [],
      },
      {
        id: `formal-${index}`,
        placeId: 'gate',
        choiceId: `tone-${index}`,
        conditions: {},
        effects: [],
      },
    ]).flat();
    const checked = world({
      solution: {
        steps,
        goal: { placeId: 'goal', conditions: {} },
      },
    });

    expect(checkWinnability(checked)).toMatchObject({
      winnable: true,
      unreachableStepIds: [],
    });
  }, 20_000);

  it('keeps one state marker when a presentation choice unlocks another choice', () => {
    const steps = [
      {
        id: 'hear-first', placeId: 'gate', conditions: {},
        effects: [], choiceId: 'approach',
      },
      {
        id: 'records-first', placeId: 'gate', conditions: {},
        effects: [], choiceId: 'approach',
      },
      {
        id: 'open-treatment', placeId: 'gate',
        conditions: { choicesMade: ['approach'] },
        effects: [], choiceId: 'treatment',
      },
      {
        id: 'formal-treatment', placeId: 'gate',
        conditions: { choicesMade: ['approach'] },
        effects: [], choiceId: 'treatment',
      },
    ];
    const checked = world({
      solution: {
        steps,
        goal: { placeId: 'goal', conditions: {} },
      },
    });

    expect(checkWinnability(checked)).toMatchObject({
      winnable: true,
      unreachableStepIds: [],
    });
  });

  it('collapses a choice that only reveals unreferenced feedback', () => {
    const checked = world({
      clues: [{ id: 'feedback' }],
      solution: {
        steps: [
          {
            id: 'give-feedback', placeId: 'gate', conditions: {},
            effects: [{ kind: 'reveal-clue', clueId: 'feedback' }],
            choiceId: 'response',
          },
          {
            id: 'keep-going', placeId: 'gate', conditions: {},
            effects: [], choiceId: 'response',
          },
        ],
        goal: { placeId: 'goal', conditions: {} },
      },
    });

    expect(checkWinnability(checked)).toMatchObject({
      winnable: true,
      unreachableStepIds: [],
    });
  });

  it('keeps clue-gated routes distinct for conditional Endings', () => {
    const checked = world({
      places: [{ id: 'gate' }, { id: 'goal' }],
      exits: [],
      clues: [{ id: 'left-proof' }, { id: 'right-proof' }],
      solution: {
        steps: [
          {
            id: 'take-left-route',
            placeId: 'gate',
            choiceId: 'route',
            conditions: {},
            effects: [{ kind: 'reveal-clue', clueId: 'left-proof' }],
          },
          {
            id: 'take-right-route',
            placeId: 'gate',
            choiceId: 'route',
            conditions: {},
            effects: [{ kind: 'reveal-clue', clueId: 'right-proof' }],
          },
          {
            id: 'finish-route',
            placeId: 'gate',
            conditions: { choicesMade: ['route'] },
            effects: [{
              kind: 'end-adventure',
              endingId: 'right',
              conditions: { cluesRevealed: ['right-proof'] },
              otherwiseEndingId: 'left',
            }],
          },
        ],
        goal: { placeId: 'goal', conditions: {} },
        endings: [
          { id: 'right', outcome: 'win' },
          { id: 'left', outcome: 'failure' },
        ],
      },
    });

    expect(canonicalPresentationChoiceIds(checked)).toEqual(new Map());
    expect(checkWinnability(checked)).toMatchObject({
      winnable: true,
      unreachableStepIds: [],
      reachableEndingIds: ['right', 'left'],
    });
  });

  it('preserves choice steps required by authored Ending conditions', () => {
    const treatment = world({
      solution: {
        steps: [
          {
            id: 'give-voice', placeId: 'gate', conditions: {},
            effects: [], choiceId: 'treatment',
          },
          {
            id: 'keep-formal', placeId: 'gate', conditions: {},
            effects: [], choiceId: 'treatment',
          },
        ],
        goal: { placeId: 'goal', conditions: {} },
      },
    });

    expect(canonicalPresentationChoiceIds(treatment)).toEqual(new Map([
      ['give-voice', 'give-voice'],
      ['keep-formal', 'give-voice'],
    ]));
    expect(canonicalPresentationChoiceIds(treatment, [{
      stepsDone: ['keep-formal'],
    }])).toEqual(new Map());
  });

  it('does not settle an automatic step until its choice group is complete', () => {
    const checked = world({
      exits: [],
      solution: {
        steps: [
          {
            id: 'kind-response', placeId: 'gate',
            conditions: { stepsDone: ['after-response'] }, effects: [], choiceId: 'response-tone',
          },
          {
            id: 'formal-response', placeId: 'gate',
            conditions: { stepsDone: ['after-response'] }, effects: [], choiceId: 'response-tone',
          },
          {
            id: 'after-response', placeId: 'gate',
            conditions: { choicesMade: ['response-tone'] }, effects: [],
          },
        ],
        goal: { placeId: 'gate', conditions: { stepsDone: ['after-response'] } },
      },
      places: [{ id: 'gate' }],
    });

    expect(checkWinnability(checked)).toMatchObject({
      winnable: false,
      unreachableStepIds: ['kind-response', 'formal-response', 'after-response'],
    });
  });

  it('reports stuck and unreachable states', () => {
    const checked = world({
      exits: [{ id: 'path', fromPlaceId: 'gate', toPlaceId: 'goal', locked: true }],
    });
    expect(checkWinnability(checked)).toMatchObject({
      winnable: false,
      canGetStuck: true,
    });
  });

  it('keeps every incoming route when two parents merge', () => {
    const merged = world({
      places: [{ id: 'gate' }, { id: 'left' }, { id: 'right' }, { id: 'goal' }],
      exits: [
        { id: 'left-path', fromPlaceId: 'gate', toPlaceId: 'left', locked: false },
        { id: 'right-path', fromPlaceId: 'gate', toPlaceId: 'right', locked: false },
        { id: 'left-goal', fromPlaceId: 'left', toPlaceId: 'goal', locked: false },
        { id: 'right-goal', fromPlaceId: 'right', toPlaceId: 'goal', locked: false },
      ],
    });
    expect(checkWinnability(merged)).toMatchObject({
      winnable: true,
      canGetStuck: false,
    });
  });
});
