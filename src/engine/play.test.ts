import { describe, expect, expectTypeOf, it } from 'vitest';
import type { AdventureWorld, PuzzleStep } from '../adventure-world';
import { worldNamesFrom } from '../content/world-names';
import { privateCrimeMystery } from '../private-crime-mystery';
import { checkWinnability } from '../winnability';
import { commandHelp, parseCommand } from './commands';
import {
  availableConversationTopics, discoveredTargets, playCommand, replayCommands, runAction, startPlay,
} from './play';
import type { PlayState, PlayWorld } from './play';

// The same world the winnability tests use, so play and checker agree on one example.
function sampleWorld(): AdventureWorld {
  return {

    startPlaceId: 'entry',
    places: [{ id: 'entry' }, { id: 'study' }, { id: 'finish' }],
    exits: [
      { id: 'to-study', fromPlaceId: 'entry', toPlaceId: 'study', locked: false },
      { id: 'to-entry', fromPlaceId: 'study', toPlaceId: 'entry', locked: false },
      { id: 'door', fromPlaceId: 'entry', toPlaceId: 'finish', locked: true },
    ],
    items: [{ id: 'key' }, { id: 'token', placeId: 'study' }, { id: 'pebble', placeId: 'entry' }],
    clues: [{ id: 'note', placeId: 'study' }, { id: 'answer' }],
    solution: {
      steps: [
        {
          id: 'open-door', placeId: 'entry',
          conditions: { itemsHeld: ['key'], stepsDone: ['find-key'] },
          effects: [{ kind: 'unlock-exit', exitId: 'door' }],
        },
        {
          id: 'find-key', placeId: 'study',
          conditions: { itemsHeld: ['token'], cluesRevealed: ['answer'] },
          effects: [{ kind: 'give-item', itemId: 'key' }],
        },
        {
          id: 'read-note', placeId: 'study',
          conditions: { cluesRevealed: ['note'], placesVisited: ['entry'] },
          effects: [{ kind: 'reveal-clue', clueId: 'answer' }],
        },
      ],
      goal: { placeId: 'finish', conditions: { stepsDone: ['open-door'] } },
    },
  };
}

const winningCommands = [
  'go to study', 'take token', 'use token', 'go entry', 'use key on door', 'go finish',
];

it('examines and compares a carried physical evidence source', () => {
  const world: PlayWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [{ id: 'broken-watch', placeId: 'room', revealClueIds: ['watch-record'] }],
    clues: [{ id: 'watch-record' }, { id: 'clock-record' }],
    solution: {
      steps: [{
        id: 'compare-clocks',
        placeId: 'room',
        conditions: { cluesRevealed: ['watch-record', 'clock-record'] },
        effects: [],
      }],
      goal: { placeId: 'room', conditions: { stepsDone: ['compare-clocks'] } },
    },
    names: {
      places: [{ id: 'room', name: 'Transmitter walk' }],
      items: [{
        id: 'broken-watch',
        name: 'Broken watch',
        description: ['A dry watch with a cracked crystal.'],
      }],
      clues: [
        { id: 'watch-record', name: 'Broken watch', reading: ['Stopped at 9:11:36 pm.'] },
        { id: 'clock-record', name: 'Console clock record', reading: ['Stopped at 9:11:36 pm.'] },
      ],
      people: [],
    },
  };
  const start = {
    ...startPlay(world),
    cluesRevealed: ['clock-record'],
  };
  const taken = playCommand(world, start, 'take Broken watch').state;
  const examined = playCommand(world, taken, 'examine Broken watch');
  const read = playCommand(world, examined.state, 'read Broken watch');
  const compared = playCommand(
    world, examined.state, 'compare Broken watch with Console clock record',
  );
  const replayedInspection = replayCommands(world, ['examine Broken watch']);

  expect(parseCommand(
    'take Broken watch',
    discoveredTargets(world, start),
  )).toEqual({
    ok: true,
    action: {
      kind: 'take',
      targetId: 'broken-watch',
      targetKind: 'item',
    },
  });
  expect(parseCommand(
    'compare Broken watch with Console clock record',
    discoveredTargets(world, examined.state),
  )).toMatchObject({
    ok: true,
    action: {
      kind: 'compare',
      firstId: 'broken-watch',
      secondId: 'clock-record',
    },
  });
  expect(taken.itemsHeld).toContain('broken-watch');
  expect(examined.state.cluesRevealed).toContain('watch-record');
  expect(examined.message).toContain('Stopped at 9:11:36 pm.');
  expect(read.state).toBe(examined.state);
  expect(read.message).toBe(
    'Examine the broken watch instead of reading it. Try: examine Broken watch.',
  );
  expect(replayedInspection.itemsHeld).toEqual([]);
  expect(replayedInspection.cluesRevealed).toContain('watch-record');
  expect(compared.state.stepsDone).toContain('compare-clocks');
  expect(compared.state.goalReached).toBe(true);
});

it('uses an inferred physical record for executable final hints', () => {
  const world: PlayWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [{ id: 'broken-watch', placeId: 'room' }],
    clues: [{ id: 'watch-record', requiresExamination: true }],
    solution: {
      steps: [{
        id: 'read-watch',
        placeId: 'room',
        conditions: { cluesRevealed: ['watch-record'] },
        effects: [],
      }],
      goal: { placeId: 'room', conditions: { stepsDone: ['read-watch'] } },
    },
    names: {
      places: [{ id: 'room', name: 'Transmitter walk' }],
      items: [{
        id: 'broken-watch',
        name: 'Broken watch',
        description: ['A watch with a cracked crystal.'],
      }],
      clues: [{ id: 'watch-record', name: 'Broken watch' }],
      people: [],
    },
  };
  const hintThreeTimes = (state: ReturnType<typeof startPlay>) => {
    const first = playCommand(world, state, 'hint').state;
    const second = playCommand(world, first, 'hint').state;
    return playCommand(world, second, 'hint');
  };

  const takeHint = hintThreeTimes(startPlay(world));
  expect(takeHint.message).toBe('Try taking the broken watch.');
  const carried = playCommand(world, takeHint.state, 'take Broken watch').state;
  const examineHint = hintThreeTimes(carried);

  expect(examineHint.message).toBe('Try examining the broken watch.');
  expect(playCommand(world, examineHint.state, 'examine Broken watch').state.stepsDone)
    .toContain('read-watch');
});

it('can reach a place when its grammar-safe fallback name is occupied', () => {
  const world: AdventureWorld = {
     startPlaceId: 'entry',
    places: [{ id: 'entry' }, { id: 'to-room' }, { id: 'place-2' }],
    exits: [{ id: 'path', fromPlaceId: 'entry', toPlaceId: 'to-room', locked: false }],
    items: [], clues: [],
    solution: { steps: [], goal: { placeId: 'to-room', conditions: {} } },
  };
  const start = startPlay(world);
  const target = discoveredTargets(world, start).find(({ id }) => id === 'to-room')!;
  expect(playCommand(world, start, `go ${target.name}`).state.goalReached).toBe(true);
});

it('keeps item use unambiguous after a visible place is renamed', () => {
  const itemId = 'badge-on-north-(place-2)';
  const world: AdventureWorld = {
     startPlaceId: 'entry',
    places: [{ id: 'entry' }, { id: 'north' }],
    exits: [{ id: 'path', fromPlaceId: 'entry', toPlaceId: 'north', locked: false }],
    items: [{ id: 'badge', placeId: 'entry' }, { id: itemId, placeId: 'entry' }],
    clues: [],
    solution: {
      steps: [{ id: 'finish', placeId: 'entry', conditions: { itemsHeld: [itemId] }, effects: [] }],
      goal: { placeId: 'entry', conditions: { stepsDone: ['finish'] } },
    },
  };
  const start = startPlay(world);
  const target = discoveredTargets(world, start).find(({ id }) => id === itemId)!;
  const taken = playCommand(world, start, `take ${target.name}`).state;
  expect(playCommand(world, taken, `use ${target.name}`).state.goalReached).toBe(true);
});

it.each([
  ['take peblez', 'take pebble'],
  ['use peble on door', 'take pebble'],
  ['go finish', 'go study'],
])('replays the executable recovery for %j from the same state', (input, expected) => {
  const world = sampleWorld();
  const state = startPlay(world);
  const failure = playCommand(world, state, input);
  const suggestion = /Try: ([^.]+)\./.exec(failure.message)?.[1];

  expect(failure.state).toBe(state);
  expect(suggestion).toBe(expected);
  expect(playCommand(world, state, suggestion!).state).not.toBe(state);
});

it('shows discovered evidence to a present Character without changing progress', () => {
  const world: PlayWorld = {
    startPlaceId: 'room', places: [{ id: 'room' }, { id: 'finish' }],
    exits: [{ id: 'way-out', fromPlaceId: 'room', toPlaceId: 'finish', locked: false }],
    items: [{ id: 'ledger', placeId: 'room' }],
    clues: [{ id: 'note', placeId: 'room' }, { id: 'record', placeId: 'room' }],
    solution: { steps: [], goal: { placeId: 'finish', conditions: {} } },
    names: {
      places: [{ id: 'room', name: 'Reading room' }, { id: 'finish', name: 'Hall' }],
      items: [{ id: 'ledger', name: 'Station ledger' }],
      clues: [{ id: 'note', name: 'Torn note' }, { id: 'record', name: 'Service record' }],
      people: [{
        id: 'keeper', name: 'Gate Keeper', placeId: 'room',
        aliases: ['keeper'],
        evidenceFallback: '“I do not recognise that,” the Keeper says. “Bring me the torn note if you find it.”',
        evidenceResponses: [{
          evidenceKind: 'clue',
          evidenceId: 'note',
          response: 'The Keeper recognises the handwriting.',
        }],
      }],
    },
  };
  const state = startPlay(world);

  const turn = playCommand(world, state, 'show torn note to keeper');

  expect(turn.state).toBe(state);
  expect(turn.message).toBe(
    'You show the torn note to Gate Keeper. The Keeper recognises the handwriting.',
  );
  expect(turn.state.turns).toBe(0);
  expect(turn.state.stepsDone).toEqual([]);

  const fallback = playCommand(world, state, 'show service record to keeper');
  expect(fallback.state).toBe(state);
  expect(fallback.message).toBe(
    'You show the service record to Gate Keeper. '
    + '“I do not recognise that,” the Keeper says. '
    + '“Bring me the torn note if you find it.”',
  );

  const comparison = playCommand(world, state, 'compare torn note with service record');
  expect(comparison.state).toBe(state);
  expect(comparison.message).toBe(
    'These records do not offer a clear comparison.',
  );

  const holdingLedger = playCommand(world, state, 'take station ledger').state;
  const itemComparison = playCommand(world, holdingLedger, 'compare station ledger with torn note');
  expect(itemComparison.state).toBe(holdingLedger);
  expect(itemComparison.state.stepsDone).toEqual([]);
  expect(itemComparison.message).toBe(
    'This physical evidence does not offer a clear comparison.',
  );
});

it('carries authored evidence replies into player-facing world names', () => {
  const rules: AdventureWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [{ id: 'ledger', placeId: 'room' }],
    clues: [],
    solution: { steps: [], goal: { placeId: 'room', conditions: {} } },
  };
  const evidenceResponses = [{
    evidenceKind: 'item' as const,
    evidenceId: 'ledger',
    response: 'The Keeper recognises the ledger.',
  }];
  const names = worldNamesFrom({
    genre: 'crime-mystery',
    places: [{ id: 'room', name: 'Reading room', description: [] }],
    items: [{ id: 'ledger', name: 'Station ledger', description: [] }],
    clues: [],
    characters: [{
      id: 'keeper',
      name: 'Gate Keeper',
      placeId: 'room',
      description: [],
      motive: [],
      evidenceFallback: 'The Keeper asks you to explain what you found.',
      evidenceResponses,
    }],
  }, rules);

  expect(names.people[0].evidenceResponses).toEqual(evidenceResponses);
  expect(names.people[0].evidenceFallback)
    .toBe('The Keeper asks you to explain what you found.');
});

it('renders compared record Prose with the state before and after discovery', () => {
  const world: PlayWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }, { id: 'archive' }],
    exits: [],
    items: [],
    clues: [{ id: 'first' }, { id: 'second' }],
    solution: {
      steps: [{
        id: 'compare-records',
        placeId: 'room',
        conditions: { cluesRevealed: ['first', 'second'] },
        effects: [],
      }],
      goal: { placeId: 'room', conditions: { stepsDone: ['compare-records'] } },
    },
    names: worldNamesFrom({
      genre: 'crime-mystery',
      places: [
        { id: 'room', name: 'Reading room', description: [] },
        { id: 'archive', name: 'Secret archive', description: [] },
      ],
      items: [],
      clues: [
        {
          id: 'first',
          name: 'First record',
          text: ['The Secret archive is not in the public record.'],
        },
        {
          id: 'second',
          name: 'Second record',
          text: ['The route ends at the Secret archive.'],
        },
      ],
      characters: [],
    }, {
      startPlaceId: 'room',
      places: [{ id: 'room' }, { id: 'archive' }],
      exits: [],
      items: [],
      clues: [{ id: 'first' }, { id: 'second' }],
      solution: {
        steps: [{
          id: 'compare-records',
          placeId: 'room',
          conditions: { cluesRevealed: ['first', 'second'] },
          effects: [],
        }],
        goal: { placeId: 'room', conditions: { stepsDone: ['compare-records'] } },
      },
    }),
  };
  const discovered = {
    ...startPlay(world),
    cluesRevealed: ['first', 'second'],
  };
  const hidden = playCommand(
    world, discovered, 'compare First record with Second record',
  );
  const known = playCommand(
    world,
    { ...discovered, placesVisited: ['room', 'archive'], goalReached: false },
    'compare First record with Second record',
  );

  expect(hidden.message).not.toContain('Secret archive');
  expect(hidden.message).toContain('somewhere');
  expect(known.message).toContain('Secret archive');
});

it('settles a final comparison through the normal ending path', () => {
  const world: AdventureWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [],
    clues: [{ id: 'first' }, { id: 'second' }],
    solution: {
      steps: [{
        id: 'compare-records',
        placeId: 'room',
        conditions: { cluesRevealed: ['first', 'second'] },
        effects: [],
      }],
      goal: { placeId: 'room', conditions: { stepsDone: ['compare-records'] } },
    },
  };
  const state = {
    ...startPlay(world),
    cluesRevealed: ['first', 'second'],
  };

  const turn = playCommand(world, state, 'compare first with second');

  expect(turn.state.goalReached).toBe(true);
  expect(turn.state.turns).toBe(1);
  expect(turn.message).toContain('You have reached your goal. Well done!');
});

it('does not compare a required record with itself', () => {
  const world: AdventureWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [],
    clues: [{ id: 'first' }, { id: 'second' }],
    solution: {
      steps: [{
        id: 'compare-records',
        placeId: 'room',
        conditions: { cluesRevealed: ['first', 'second'] },
        effects: [],
      }],
      goal: { placeId: 'room', conditions: { stepsDone: ['compare-records'] } },
    },
  };
  const state = {
    ...startPlay(world),
    cluesRevealed: ['first', 'second'],
  };

  const turn = playCommand(world, state, 'compare first with first');

  expect(turn.state).toBe(state);
  expect(turn.state.stepsDone).toEqual([]);
  expect(turn.message).toBe(
    'These records do not offer a clear comparison. Try: compare first with second.',
  );
});

it('does not auto-discover examination records while finding a hint route', () => {
  const world: AdventureWorld = {
    startPlaceId: 'entry',
    places: [{ id: 'entry' }, { id: 'archive' }, { id: 'finish' }],
    exits: [
      { id: 'to-archive', fromPlaceId: 'entry', toPlaceId: 'archive', locked: false },
      { id: 'to-finish', fromPlaceId: 'archive', toPlaceId: 'finish', locked: true },
    ],
    items: [],
    clues: [{ id: 'record', placeId: 'archive', requiresExamination: true }],
    solution: {
      steps: [{
        id: 'open-route',
        placeId: 'archive',
        conditions: { cluesRevealed: ['record'] },
        effects: [{ kind: 'unlock-exit', exitId: 'to-finish' }],
      }],
      goal: { placeId: 'finish', conditions: {} },
    },
  };
  let state = playCommand(world, startPlay(world), 'go archive').state;
  expect(state.cluesRevealed).not.toContain('record');
  state = playCommand(world, state, 'hint').state;
  state = playCommand(world, state, 'hint').state;

  expect(playCommand(world, state, 'hint').message)
    .toContain('Try reading the record');
});

it('preserves arrival discovery when pack placement is only presentation data', () => {
  const rules: AdventureWorld = {
    startPlaceId: 'entry',
    places: [{ id: 'entry' }],
    exits: [],
    items: [],
    clues: [{ id: 'welcome', placeId: 'entry' }],
    solution: {
      steps: [],
      goal: { placeId: 'entry', conditions: { cluesRevealed: ['welcome'] } },
    },
  };
  const world: PlayWorld = {
    ...rules,
    names: worldNamesFrom({
      genre: 'crime-mystery',
      places: [{ id: 'entry', name: 'Entry hall', description: [] }],
      items: [],
      clues: [{ id: 'welcome', name: 'Welcome clue', text: [], placeId: 'entry' }],
      characters: [],
    }, rules),
  };

  expect(startPlay(world)).toMatchObject({
    cluesRevealed: ['welcome'],
    goalReached: true,
  });
});

it('does not greedily read an item while finding a hint route', () => {
  const world: AdventureWorld = {
    startPlaceId: 'entry',
    places: [{ id: 'entry' }, { id: 'finish' }],
    exits: [{ id: 'way-out', fromPlaceId: 'entry', toPlaceId: 'finish', locked: true }],
    items: [{ id: 'ledger', placeId: 'entry', revealClueIds: ['entry-record'] }],
    clues: [{ id: 'entry-record' }],
    solution: {
      steps: [{
        id: 'open-route',
        placeId: 'entry',
        conditions: { cluesRevealed: ['entry-record'] },
        effects: [{ kind: 'unlock-exit', exitId: 'way-out' }],
      }],
      goal: { placeId: 'finish', conditions: {} },
    },
  };
  let state = playCommand(world, startPlay(world), 'take ledger').state;
  state = playCommand(world, state, 'hint').state;
  state = playCommand(world, state, 'hint').state;

  expect(playCommand(world, state, 'hint').message).not.toContain('go finish');
  expect(state.cluesRevealed).not.toContain('entry-record');
  expect(state.itemsHeld).toContain('ledger');
});

it('requires taking a readable item before reading it while fixed documents remain readable in place', () => {
  const world: PlayWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [
      { id: 'voice-note', placeId: 'room', revealClueIds: ['message'] },
      { id: 'duty-log', placeId: 'room', carryable: false, revealClueIds: ['entry'] },
    ],
    clues: [{ id: 'message' }, { id: 'entry' }],
    names: {
      places: [],
      items: [
        {
          id: 'voice-note',
          name: 'Recorded voice note',
          reading: 'The caller names the archive.',
        },
        {
          id: 'duty-log',
          name: 'Duty log',
          reading: 'The door opened at midnight.',
          carryable: false,
        },
      ],
      clues: [
        { id: 'message', name: 'Caller message', reading: 'The caller names the archive.' },
        { id: 'entry', name: 'Duty entry', reading: 'The door opened at midnight.' },
      ],
      people: [],
    },
    solution: {
      steps: [],
      goal: { placeId: 'room', conditions: { cluesRevealed: ['message', 'entry'] } },
    },
  };
  const start = startPlay(world);

  const presentRead = playCommand(world, start, 'read Recorded voice note');

  expect(presentRead.state).toBe(start);
  expect(presentRead.accepted).toBe(false);
  expect(presentRead.message).toContain('before reading it');
  expect(presentRead.state.cluesRevealed).not.toContain('message');

  let hinted = start;
  hinted = playCommand(world, hinted, 'hint').state;
  hinted = playCommand(world, hinted, 'hint').state;
  expect(playCommand(world, hinted, 'hint').message)
    .toBe('Try taking the recorded voice note.');

  const carried = playCommand(world, start, 'take Recorded voice note').state;
  const carriedRead = playCommand(world, carried, 'read Recorded voice note');
  expect(carriedRead.message).toContain('The caller names the archive.');
  expect(carriedRead.state.cluesRevealed).toContain('message');

  const fixedRead = playCommand(world, carriedRead.state, 'read Duty log');
  expect(fixedRead.message).toContain('The door opened at midnight.');
  expect(fixedRead.state.cluesRevealed).toContain('entry');
  expect(fixedRead.state.goalReached).toBe(true);
});

it('uses authored detail prose and clues for a different night desk', () => {
  const world: PlayWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [],
    clues: [
      { id: 'guest-list', requiresExamination: true },
      { id: 'never-found' },
    ],
    names: {
      places: [], items: [], clues: [{
        id: 'guest-list',
        name: 'Guest list',
        reading: 'The harbour guests signed in at noon.',
      }], people: [],
      details: [{
        id: 'night-desk',
        name: 'Night desk',
        placeId: 'room',
        description: 'A ledger rests beneath the night clerk’s lamp.',
        readPrompt: 'The night desk is a surface. The open item to read is the Guest list.',
      }],
    },
    solution: {
      steps: [],
      goal: { placeId: 'room', conditions: { cluesRevealed: ['never-found'] } },
    },
  };
  const start = startPlay(world);

  const inspected = playCommand(world, start, 'examine night desk');
  const read = playCommand(world, start, 'read night desk');
  const looked = playCommand(world, start, 'look night desk');

  expect(inspected).toEqual({
    state: start,
    message: 'A ledger rests beneath the night clerk’s lamp.',
  });
  expect(looked).toEqual(inspected);
  expect(read).toEqual({
    state: start,
    message: 'The night desk is a surface. The open item to read is the Guest list. Try: examine Night desk.',
    accepted: false,
  });
});

it.each(['desk', 'table', 'rack'])('does not treat a %s as a readable document', (name) => {
  const world: PlayWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [],
    clues: [{ id: 'record' }],
    names: {
      places: [], items: [], clues: [{ id: 'record', name: 'Record' }], people: [],
      details: [{
        id: name,
        name: name[0].toUpperCase() + name.slice(1),
        placeId: 'room',
        description: `The ${name} is part of the room.`,
      }],
    },
    solution: {
      steps: [],
      goal: { placeId: 'room', conditions: { cluesRevealed: ['record'] } },
    },
  };
  const start = startPlay(world);

  expect(playCommand(world, start, `read ${name}`)).toEqual({
    state: start,
    message: `${name[0].toUpperCase() + name.slice(1)} is not something you can read.`
      + ` Try: examine ${name[0].toUpperCase() + name.slice(1)}.`,
    accepted: false,
  });
});

it('finishes and reports a goal reached by an explicit read', () => {
  const world: PlayWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [],
    clues: [{ id: 'final-record' }],
    names: {
      places: [], items: [], clues: [{
        id: 'final-record', name: 'Final record', reading: 'The last gap is filled.',
      }], people: [],
      details: [{
        id: 'desk',
        name: 'Desk',
        placeId: 'room',
        description: 'A final record waits on the desk.',
        revealClueId: 'final-record',
      }],
    },
    solution: {
      steps: [{
        id: 'close-case',
        placeId: 'room',
        conditions: { cluesRevealed: ['final-record'] },
        effects: [],
      }],
      goal: { placeId: 'room', conditions: { stepsDone: ['close-case'] } },
    },
  };

  const turn = playCommand(world, startPlay(world), 'read desk');

  expect(turn.state.stepsDone).toEqual(['close-case']);
  expect(turn.state.goalReached).toBe(true);
  expect(turn.state.turns).toBe(1);
  expect(turn.message).toContain('You have reached your goal. Well done!');
});

it('suggests a winning place instead of search-limit advice', () => {
  const world: AdventureWorld = {
     startPlaceId: 'entry',
    places: [{ id: 'entry' }, { id: 'star-terrace' }],
    exits: [{ id: 'path', fromPlaceId: 'entry', toPlaceId: 'star-terrace', locked: false }],
    items: [], clues: [],
    solution: { steps: [], goal: { placeId: 'star-terrace', conditions: {} } },
  };
  const start = startPlay(world);
  let state = playCommand(world, start, 'hint').state;
  state = playCommand(world, state, 'hint').state;
  expect(playCommand(world, state, 'hint').message).toBe('Try going to the star terrace.');
});

function play(world: AdventureWorld, inputs: readonly string[]) {
  let state = startPlay(world);
  const messages: string[] = [];
  for (const input of inputs) {
    const turn = playCommand(world, state, input);
    state = turn.state;
    messages.push(turn.message);
  }
  return { state, messages };
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const inner of Object.values(value)) deepFreeze(inner);
    Object.freeze(value);
  }
  return value;
}

describe('startPlay', () => {
  it('starts at the start place with its clues and no turns', () => {
    const state = startPlay(sampleWorld());
    expect(state).toEqual({
      placeId: 'entry', itemsHeld: [], placesVisited: ['entry'], cluesRevealed: [],
      stepsDone: [], unlockedExits: [], turns: 0, goalReached: false, failureReached: false,
      previous: null, recoveryPoints: [], completedTopicIdsByPerson: {},
    });
  });

  it('rejects invalid worlds like the checker does', () => {
    expect(() => startPlay({ ...sampleWorld(), startPlaceId: 'nowhere' })).toThrow(RangeError);
  });

  it('keeps a failure ending recoverable before it changes the story', () => {
    const world = choiceWorld();
    const unsafe: AdventureWorld = {
      ...world,
      solution: {
        ...world.solution,
        endings: [...world.solution.endings!, { id: 'lost', outcome: 'failure' }],
        steps: [...world.solution.steps, {
          id: 'jump', placeId: 'gate', conditions: {},
          effects: [{ kind: 'end-adventure', endingId: 'lost' }],
        }],
      },
    };
    const start = startPlay(unsafe);
    const failed = playCommand(unsafe, start, 'choose choice 4');
    expect(failed.state.failureReached).toBe(true);
    expect(failed.state.recoveryPoints).toHaveLength(1);
    expect(failed.state.recoveryPoints[0].state.stepsDone).toEqual([]);
    const restored = playCommand(unsafe, failed.state, 'restore');
    expect(restored.state.failureReached).toBe(false);
    expect(restored.state.stepsDone).toEqual([]);
    expect(restored.state.recoveryPoints).toHaveLength(1);
  });

  it('selects a proof-gated Accusation ending from the same choice', () => {
    const world: AdventureWorld = {
      startPlaceId: 'room',
      places: [{ id: 'room' }],
      exits: [],
      items: [{
        id: 'case-record', placeId: 'room', carryable: false,
        revealClueIds: ['complete-proof'],
      }],
      clues: [{ id: 'complete-proof' }],
      solution: {
        steps: [{
          id: 'accuse-responsible-person',
          placeId: 'room',
          conditions: {},
          effects: [{
            kind: 'end-adventure',
            endingId: 'proved',
            conditions: { cluesRevealed: ['complete-proof'] },
            otherwiseEndingId: 'unsupported',
          }],
          irreversible: true,
        }],
        goal: {
          placeId: 'room',
          conditions: {
            stepsDone: ['accuse-responsible-person'],
            cluesRevealed: ['complete-proof'],
          },
        },
        endings: [
          { id: 'proved', outcome: 'win' },
          { id: 'unsupported', outcome: 'failure' },
        ],
      },
    };

    const unsupported = playCommand(
      world,
      startPlay(world),
      'choose choice 1',
    );
    expect(unsupported.state.failureReached).toBe(true);
    expect(unsupported.state.goalReached).toBe(false);

    const restored = playCommand(world, unsupported.state, 'restore').state;
    const proved = playCommand(world, restored, 'read case record').state;
    const won = playCommand(world, proved, 'choose choice 1');
    expect(won.state.goalReached).toBe(true);
    expect(won.state.failureReached).toBe(false);
  });
});

// An example: one choice opens one of two paths. The right
// path leads to a winning ending and the left path leads to the goal.
function choiceWorld(): PlayWorld {
  return {

    startPlaceId: 'gate',
    places: [{ id: 'gate' }, { id: 'left-path' }, { id: 'right-path' }, { id: 'tower' }],
    exits: [
      { id: 'left-way', fromPlaceId: 'gate', toPlaceId: 'left-path', locked: true },
      { id: 'right-way', fromPlaceId: 'gate', toPlaceId: 'right-path', locked: true },
      { id: 'back', fromPlaceId: 'right-path', toPlaceId: 'gate', locked: false },
      { id: 'climb', fromPlaceId: 'left-path', toPlaceId: 'tower', locked: false },
    ],
    items: [{ id: 'crown', placeId: 'right-path' }],
    clues: [],
    choiceNames: [
      { id: 'head-left', name: 'head left', aliases: ['left turn'] },
      { id: 'head-right', name: 'head right' },
      { id: 'wear-crown', name: 'wear crown', aliases: ['coronation'] },
    ],
    solution: {
      steps: [
        {
          id: 'head-left', placeId: 'gate', conditions: {}, choiceId: 'route',
          effects: [{ kind: 'unlock-exit', exitId: 'left-way' }],
        },
        {
          id: 'head-right', placeId: 'gate', conditions: {}, choiceId: 'route',
          effects: [{ kind: 'unlock-exit', exitId: 'right-way' }],
        },
        {
          id: 'wear-crown', placeId: 'right-path', conditions: { itemsHeld: ['crown'] },
          effects: [{ kind: 'end-adventure', endingId: 'crowned' }],
        },
      ],
      goal: { placeId: 'tower', conditions: {} },
      endings: [{ id: 'crowned', outcome: 'win' }],
    },
  };
}

function itemLabelWorld(): PlayWorld {
  return {
     startPlaceId: 'room', places: [{ id: 'room' }, { id: 'away' }],
    exits: [{ id: 'gate', fromPlaceId: 'room', toPlaceId: 'away', locked: true }],
    items: [
      { id: 'coin-on-gate', placeId: 'room' }, { id: 'coin', placeId: 'room' },
      { id: 'item-2', placeId: 'room' }, { id: 'secret-key', placeId: 'away' },
    ],
    clues: [],
    solution: {
      steps: [
        {
          id: 'open', placeId: 'room', conditions: { itemsHeld: ['coin'] },
          effects: [{ kind: 'unlock-exit', exitId: 'gate' }],
        },
        {
          id: 'finish', placeId: 'room', conditions: { itemsHeld: ['coin'], stepsDone: ['open'] },
          effects: [],
        },
      ],
      goal: { placeId: 'room', conditions: { stepsDone: ['finish'] } },
    },
  };
}

const choiceIds = (world: PlayWorld, state: PlayState) => discoveredTargets(world, state)
  .filter(({ kind }) => kind === 'choice').map(({ id }) => id);

describe('playing choices', () => {
  it('agrees with the checker on the example world', () => {
    expect(checkWinnability(choiceWorld())).toMatchObject({
      winnable: true, unreachableStepIds: [], reachableEndingIds: ['crowned'],
    });
  });

  it('settles automatic steps without repeatedly scanning each choice group', () => {
    const size = 100;
    let choiceReads = 0;
    const choices = Array.from({ length: size }, (_, index): PuzzleStep => ({
      id: `option-${index}`, placeId: 'room', conditions: {}, effects: [],
      get choiceId() {
        choiceReads++;
        return 'route';
      },
    }));
    const automatic = Array.from({ length: size }, (_, index): PuzzleStep => ({
      id: `automatic-${index}`, placeId: 'room', conditions: {},
      effects: [{ kind: 'reveal-clue', clueId: `clue-${index}` }],
    }));
    const world: AdventureWorld = {
       startPlaceId: 'room', places: [{ id: 'room' }, { id: 'goal' }],
      exits: [], items: [], clues: Array.from({ length: size }, (_, index) => ({ id: `clue-${index}` })),
      solution: { steps: [...choices, ...automatic], goal: { placeId: 'goal', conditions: {} } },
    };
    const start = startPlay(world);
    expect(start.stepsDone).toHaveLength(size);
    expect(start.cluesRevealed).toHaveLength(size);
    expect(choiceIds(world, start)).toHaveLength(size);
    expect(choiceReads).toBeLessThan(25 * size);
  });

  it('formats automatic arrival effects without rebuilding targets for each effect', () => {
    const size = 40;
    let choiceReads = 0;
    const choices = Array.from({ length: size }, (_, index): PuzzleStep => ({
      id: `option-${index}`, placeId: 'room', conditions: {}, effects: [],
      get choiceId() {
        choiceReads++;
        return 'route';
      },
    }));
    const automatic = Array.from({ length: size }, (_, index): PuzzleStep => ({
      id: `automatic-${index}`, placeId: 'room', conditions: {},
      effects: [
        { kind: 'reveal-clue', clueId: `clue-${index}` },
        { kind: 'give-item', itemId: `gift-${index}` },
      ],
    }));
    const world: AdventureWorld = {
       startPlaceId: 'outside',
      places: [{ id: 'outside' }, { id: 'room' }, { id: 'goal' }],
      exits: [{ id: 'door', fromPlaceId: 'outside', toPlaceId: 'room', locked: false }],
      items: Array.from({ length: size }, (_, index) => ({ id: `gift-${index}` })),
      clues: Array.from({ length: size }, (_, index) => ({ id: `clue-${index}` })),
      solution: { steps: [...choices, ...automatic], goal: { placeId: 'goal', conditions: {} } },
    };
    const start = startPlay(world);
    choiceReads = 0;
    const arrived = runAction(world, start, { kind: 'move', targetKind: 'exit', targetId: 'door' });
    expect(arrived.state).toMatchObject({ placeId: 'room', turns: 1, previous: start });
    expect(arrived.state.stepsDone).toEqual(automatic.map(({ id }) => id));
    expect(arrived.state.cluesRevealed).toEqual(world.clues.map(({ id }) => id));
    expect(arrived.state.itemsHeld).toEqual(world.items.map(({ id }) => id));
    expect(arrived.message).toContain('You can choose choice 1');
    expect(arrived.message).toContain(`choice ${size}.`);
    for (let index = 0; index < size; index++) {
      expect(arrived.message).toContain(
        `You note the clue ${index} as evidence. You now have the gift ${index}.`,
      );
    }
    expect(choiceReads).toBeLessThan(25 * size);
    expect(playCommand(world, arrived.state, 'undo').state).toBe(start);
  });

  it('uses settled discovery names for automatic messages', () => {
      const world: PlayWorld = {

        startPlaceId: 'outside',
        places: [{ id: 'outside' }, { id: 'room' }, { id: 'garden' }, { id: 'secret-vault' }],
        exits: [
          { id: 'door', fromPlaceId: 'outside', toPlaceId: 'room', locked: false },
          { id: 'local', fromPlaceId: 'room', toPlaceId: 'garden', locked: true },
          { id: 'remote', fromPlaceId: 'garden', toPlaceId: 'secret-vault', locked: true },
        ],
        items: [], clues: [{ id: 'answer' }],
        names: {
          places: [], items: [], people: [], clues: [{ id: 'answer', name: 'way to the garden' }],
        },
        solution: {
          steps: [
            {
              id: 'open', placeId: 'room', conditions: {},
              effects: [{ kind: 'unlock-exit', exitId: 'local' }, { kind: 'unlock-exit', exitId: 'remote' }],
            },
            {
              id: 'reveal', placeId: 'room', conditions: { stepsDone: ['open'] },
              effects: [{ kind: 'reveal-clue', clueId: 'answer' }],
            },
          ],
          goal: { placeId: 'garden', conditions: {} },
        },
      };
      const arrived = runAction(world, startPlay(world), {
        kind: 'move', targetKind: 'exit', targetId: 'door',
      });
      const targets = discoveredTargets(world, arrived.state);
      const exit = targets.find(({ kind, id }) => kind === 'exit' && id === 'local')!;
      expect(arrived.state.stepsDone).toEqual(['open', 'reveal']);
      expect(arrived.message).not.toContain('secret vault');
      expect(exit.name).not.toBe('way to the garden');
      expect(arrived.message).toContain(`The ${exit.name} is now open. A way is now open.`);
      expect(arrived.message).toContain(
        'You note the way to the garden as evidence.',
      );
  });

  it('offers open choices here without doing them by themselves', () => {
    const world = choiceWorld();
    const start = startPlay(world);
    expect(start.stepsDone).toEqual([]);
    expect(choiceIds(world, start)).toEqual(['choice-1', 'choice-2']);
    expect(playCommand(world, start, 'look').message).toContain('You can choose head left and head right.');
    expect(playCommand(world, start, 'examine head left').message).toBe('Try choosing head left.');
    expect(playCommand(world, start, 'choose left turn').state.stepsDone).toEqual(['head-left']);
  });

  it('uses neutral IDs and labels rather than exposing solution IDs', () => {
    const original = choiceWorld();
    const world: PlayWorld = {
      ...original,
      choiceNames: undefined,
      solution: {
        ...original.solution,
        steps: original.solution.steps.map((step, index) => index === 0
          ? { ...step, id: 'secret-blue_key' }
          : index === 1 ? { ...step, id: 'secret-blue-key' } : step),
      },
    };
    const start = startPlay(world);
    const targets = discoveredTargets(world, start);
    expect(targets.filter(({ kind }) => kind === 'choice')).toEqual([
      { id: 'choice-1', kind: 'choice', name: 'choice 1' },
      { id: 'choice-2', kind: 'choice', name: 'choice 2' },
    ]);
    expect(JSON.stringify(targets)).not.toContain('secret');
    expect(playCommand(world, start, 'look').message).not.toContain('secret');
    expect(playCommand(world, start, 'choose choice 1').state.stepsDone).toEqual(['secret-blue_key']);
    expect(playCommand(world, start, 'choose choice 2').state.stepsDone).toEqual(['secret-blue-key']);
    expect(runAction(world, start, { kind: 'choose', targetId: 'secret-blue_key', targetKind: 'choice' }).state)
      .toBe(start);
  });

  it('makes colliding choice labels selectable without hiding other targets', () => {
    const original = choiceWorld();
    const world: PlayWorld = {
      ...original,
      items: [...original.items, { id: 'fork', placeId: 'gate' }],
      choiceNames: [
        { id: 'head-left', name: 'a fork', aliases: ['left track'] },
        { id: 'head-right', name: 'the fork', aliases: ['right track'] },
      ],
    };
    const start = startPlay(world);
    const targets = discoveredTargets(world, start);
    const choices = targets.filter(({ kind }) => kind === 'choice');
    const item = targets.find(({ kind, id }) => kind === 'item' && id === 'fork')!;
    expect(choices).toHaveLength(2);
    expect(playCommand(world, start, 'look').message).toContain(item.name);
    expect(playCommand(world, start, `take ${item.name}`).state.itemsHeld).toContain('fork');
    for (const [index, choice] of choices.entries()) {
      expect(playCommand(world, start, `examine ${choice.name}`).message).toContain('Try choosing');
      expect(playCommand(world, start, `choose ${choice.name}`).state.stepsDone)
        .toEqual([original.solution.steps[index].id]);
    }
    expect(playCommand(world, start, 'choose left track').state.stepsDone).toEqual(['head-left']);
    expect(playCommand(world, start, 'choose right track').state.stepsDone).toEqual(['head-right']);
  });

  it('uses the displayed destination name when examining an exit', () => {
    const original = choiceWorld();
    const world: PlayWorld = {
      ...original,
      places: [...original.places, { id: 'fork' }],
      exits: [...original.exits, { id: 'fork-path', fromPlaceId: 'gate', toPlaceId: 'fork', locked: false }],
      choiceNames: [
        { id: 'head-left', name: 'fork' },
        { id: 'head-right', name: 'head right' },
      ],
    };
    const start = startPlay(world);
    const place = discoveredTargets(world, start).find(({ kind, id }) => kind === 'place' && id === 'fork')!;
    expect(place.name).not.toBe('fork');
    expect(playCommand(world, start, 'examine fork path').message).toContain(place.name);
    expect(playCommand(world, start, `go ${place.name}`).state.placeId).toBe('fork');
  });

  it('does not name an undiscovered remote exit opened by a choice', () => {
    const original = choiceWorld();
    const world: PlayWorld = {
      ...original,
      exits: [...original.exits, {
        id: 'way-to-secret-vault', fromPlaceId: 'left-path', toPlaceId: 'tower', locked: true,
      }],
      solution: {
        ...original.solution,
        steps: original.solution.steps.map((step) => step.id === 'head-left'
          ? { ...step, effects: [{ kind: 'unlock-exit' as const, exitId: 'way-to-secret-vault' }] }
          : step),
      },
    };
    const opened = playCommand(world, startPlay(world), 'choose head left');
    expect(opened.state.unlockedExits).toContain('way-to-secret-vault');
    expect(opened.message).toContain('A way is now open.');
    expect(opened.message).not.toContain('secret vault');
    expect(JSON.stringify(discoveredTargets(world, opened.state))).not.toContain('secret');
  });

  it('shuts out the other steps of a choice once one is made, until undo', () => {
    const world = choiceWorld();
    const start = startPlay(world);
    const turn = playCommand(world, start, 'choose head left');
    expect(turn.message).toBe('You choose head left. The left way is now open.');
    expect(turn.state).toMatchObject({ stepsDone: ['head-left'], unlockedExits: ['left-way'], turns: 1 });
    expect(choiceIds(world, turn.state)).toEqual([]);
    expect(playCommand(world, turn.state, 'choose head right').state).toBe(turn.state);
    expect(runAction(world, turn.state, { kind: 'choose', targetId: 'choice-2', targetKind: 'choice' }))
      .toEqual({ state: turn.state, message: 'There is no choice to make here.' });
    expect(playCommand(world, turn.state, 'go right way').message)
      .toBe('The right way is locked. Try: go left path.');
    const undone = playCommand(world, turn.state, 'undo').state;
    expect(undone).toBe(start);
    expect(choiceIds(world, undone)).toEqual(['choice-1', 'choice-2']);
  });

  it('shows authored feedback after a recoverable choice', () => {
    const original = choiceWorld();
    const world: PlayWorld = {
      ...original,
      choiceNames: original.choiceNames?.map((choice) =>
        choice.id === 'head-left'
          ? { ...choice, response: 'That path explains only part of the case.' }
          : choice),
    };
    const turn = playCommand(world, startPlay(world), 'choose head left');
    expect(turn.message).toBe(
      'You choose head left. The left way is now open. '
      + 'That path explains only part of the case.',
    );
  });

  it('creates a recovery point before an irreversible choice and keeps it through undo', () => {
    const original = choiceWorld();
    const world: PlayWorld = {
      ...original,
      solution: {
        ...original.solution,
        steps: original.solution.steps.map((step) =>
          step.id === 'head-left' ? { ...step, irreversible: true } : step),
      },
    };
    const start = startPlay(world);
    const chosen = playCommand(world, start, 'choose head left');

    expect(chosen.state.recoveryPoints).toHaveLength(1);
    expect(chosen.state.recoveryPoints[0]).toMatchObject({
      label: 'head left',
      turns: 0,
      state: start,
    });
    expect(chosen.state.previous).toBeNull();
    expect(playCommand(world, chosen.state, 'undo').message)
      .toBe('There is nothing to undo. You can restore your latest recovery point instead.');

    const moved = playCommand(world, chosen.state, 'go left path').state;
    const undone = playCommand(world, moved, 'undo').state;
    expect(undone.stepsDone).toEqual(['head-left']);
    expect(undone.recoveryPoints).toEqual(chosen.state.recoveryPoints);

    const restored = playCommand(world, undone, 'restore');
    expect(restored.message).toContain('You return to your latest recovery point');
    expect(restored.state.stepsDone).toEqual([]);
    expect(restored.state.recoveryPoints).toHaveLength(1);
    expect(replayCommands(world, [
      'choose head left',
      'go left path',
      'undo',
      'restore',
    ])).toStrictEqual(restored.state);
  });

  it('keeps an ordinary checkpoint choice undoable', () => {
    const original = choiceWorld();
    const world: PlayWorld = {
      ...original,
      solution: {
        ...original.solution,
        steps: original.solution.steps.map((step) =>
          step.id === 'head-left' ? { ...step, recoveryPoint: true } : step),
      },
    };
    const start = startPlay(world);
    const chosen = playCommand(world, start, 'choose head left');

    expect(chosen.state.recoveryPoints).toHaveLength(1);
    expect(chosen.state.previous).toBe(start);
    expect(playCommand(world, chosen.state, 'undo').state).toEqual({
      ...start,
      recoveryPoints: chosen.state.recoveryPoints,
    });
  });

  it('reaches the goal along the chosen route', () => {
    const world = choiceWorld();
    const state = replayCommands(world, ['choose head left', 'go left path', 'go tower']);
    expect(state.goalReached).toBe(true);
    expect(playCommand(world, replayCommands(world, ['choose head left', 'go left path']), 'go tower')
      .message).toContain('You have reached your goal. Well done!');
  });

  it('keeps an ending hidden until its conditions hold, then wins when chosen', () => {
    const world = choiceWorld();
    const there = replayCommands(world, ['choose head right', 'go right path']);
    expect(choiceIds(world, there)).toEqual([]);
    expect(JSON.stringify(discoveredTargets(world, there))).not.toContain('wear crown');
    expect(JSON.stringify(discoveredTargets(world, there))).not.toContain('coronation');
    expect(playCommand(world, there, 'choose wear crown').state).toBe(there);
    const holding = playCommand(world, there, 'take crown').state;
    expect(playCommand(world, holding, 'use crown')).toEqual({
      state: holding,
      message: 'Nothing happens. Try: examine crown.',
    });
    expect(choiceIds(world, holding)).toEqual(['choice-3']);
    const won = playCommand(world, holding, 'choose wear crown');
    expect(won.message).toBe('You choose wear crown. Your adventure ends here, and you have won. Well done!');
    expect(won.state).toMatchObject({ goalReached: true, stepsDone: ['head-right', 'wear-crown'], turns: 4 });
    expect(playCommand(world, holding, 'choose coronation').state.goalReached).toBe(true);
    expect(playCommand(world, won.state, 'go gate').message)
      .toBe('You have already finished this adventure. Type undo to go back a turn.');
    expect(playCommand(world, won.state, 'undo').state).toBe(holding);
    expect(replayCommands(world, ['choose head right', 'go right path', 'take crown', 'choose wear crown']))
      .toEqual(won.state);
  });

  it('hides choices unlocked by a winning ending and restores them on undo', () => {
    const world: PlayWorld = {
       startPlaceId: 'room', places: [{ id: 'room' }, { id: 'goal' }], exits: [],
      items: [], clues: [],
      choiceNames: [{ id: 'win', name: 'finish' }, { id: 'secret', name: 'hidden finale' }],
      solution: {
        steps: [
          { id: 'win', placeId: 'room', conditions: {}, effects: [{ kind: 'end-adventure', endingId: 'done' }] },
          {
            id: 'secret', placeId: 'room', conditions: { stepsDone: ['win'] },
            effects: [{ kind: 'end-adventure', endingId: 'done' }],
          },
          { id: 'after-win', placeId: 'room', conditions: { stepsDone: ['win'] }, effects: [] },
        ],
        goal: { placeId: 'goal', conditions: {} },
        endings: [{ id: 'done', outcome: 'win' }],
      },
    };
    const start = startPlay(world);
    const won = playCommand(world, start, 'choose finish').state;
    expect(won.goalReached).toBe(true);
    expect(won.stepsDone).toEqual(['win']);
    expect(choiceIds(world, won)).toEqual([]);
    expect(playCommand(world, won, 'look').message).not.toContain('hidden finale');
    expect(playCommand(world, won, 'choose hidden finale').state).toBe(won);
    const undone = playCommand(world, won, 'undo').state;
    expect(undone).toBe(start);
    expect(choiceIds(world, undone)).toEqual(['choice-1']);
  });

  it('does not show choices on arrival when automatic steps finish the adventure', () => {
    const world: PlayWorld = {
       startPlaceId: 'outside', places: [{ id: 'outside' }, { id: 'inside' }],
      exits: [{ id: 'door', fromPlaceId: 'outside', toPlaceId: 'inside', locked: false }],
      items: [], clues: [],
      choiceNames: [{ id: 'secret-one', name: 'hidden route' }, { id: 'secret-two', name: 'hidden ending' }],
      solution: {
        steps: [
          { id: 'arrive', placeId: 'inside', conditions: {}, effects: [] },
          { id: 'secret-one', placeId: 'inside', conditions: {}, choiceId: 'route', effects: [] },
          { id: 'secret-two', placeId: 'inside', conditions: {}, choiceId: 'route', effects: [] },
        ],
        goal: { placeId: 'inside', conditions: { stepsDone: ['arrive'] } },
      },
    };
    const turn = playCommand(world, startPlay(world), 'go inside');
    expect(turn.state.goalReached).toBe(true);
    expect(turn.message).toContain('You have reached your goal.');
    expect(turn.message).not.toMatch(/hidden|choose/);
    expect(choiceIds(world, turn.state)).toEqual([]);
    expect(playCommand(world, turn.state, 'look').message).not.toMatch(/hidden|choose/);
  });

  it('shows choices made available by automatic steps after arriving', () => {
    const world: PlayWorld = {
       startPlaceId: 'outside', places: [{ id: 'outside' }, { id: 'inside' }],
      exits: [{ id: 'door', fromPlaceId: 'outside', toPlaceId: 'inside', locked: false }],
      items: [], clues: [],
      choiceNames: [{ id: 'stay', name: 'stay' }, { id: 'leave', name: 'leave' }],
      solution: {
        steps: [
          { id: 'arrive', placeId: 'inside', conditions: {}, effects: [] },
          {
            id: 'stay', placeId: 'inside', conditions: { stepsDone: ['arrive'] },
            choiceId: 'route', effects: [],
          },
          {
            id: 'leave', placeId: 'inside', conditions: { stepsDone: ['arrive'] },
            choiceId: 'route', effects: [{ kind: 'end-adventure', endingId: 'done' }],
          },
        ],
        goal: { placeId: 'inside', conditions: { stepsDone: ['stay'] } },
        endings: [{ id: 'done', outcome: 'win' }],
      },
    };
    const turn = playCommand(world, startPlay(world), 'go inside');
    expect(turn.message).toContain('You can choose stay and leave.');
    expect(choiceIds(world, turn.state)).toEqual(['choice-1', 'choice-2']);
    expect(playCommand(world, turn.state, 'choose stay').state.goalReached).toBe(true);
  });

  it('checks shared-item steps using the same local-exit preference as play', () => {
    const world: PlayWorld = {
       startPlaceId: 'room', places: [{ id: 'room' }, { id: 'away' }],
      exits: [{ id: 'gate', fromPlaceId: 'away', toPlaceId: 'room', locked: true }],
      items: [{ id: 'coin', placeId: 'room' }, { id: 'badge' }, { id: 'key' }], clues: [],
      solution: {
        steps: [
          {
            id: 'finish', placeId: 'room', conditions: { itemsHeld: ['coin'] },
            effects: [{ kind: 'give-item', itemId: 'badge' }],
          },
          {
            id: 'prepare', placeId: 'room', conditions: { itemsHeld: ['coin'] },
            effects: [{ kind: 'unlock-exit', exitId: 'gate' }, { kind: 'give-item', itemId: 'key' }],
          },
          {
            id: 'alternate', placeId: 'room', conditions: { itemsHeld: ['key'] },
            effects: [{ kind: 'end-adventure', endingId: 'early-win' }],
          },
        ],
        goal: { placeId: 'room', conditions: { itemsHeld: ['badge'] } },
        endings: [{ id: 'early-win', outcome: 'win' }],
      },
    };
    expect(checkWinnability(world)).toMatchObject({
      winnable: true, unreachableStepIds: ['prepare', 'alternate'], reachableEndingIds: [],
    });
    const holding = playCommand(world, startPlay(world), 'take coin').state;
    expect(runAction(world, holding, {
      kind: 'use', itemId: 'coin', targetId: 'gate', targetKind: 'exit',
    })).toEqual({ state: holding, message: 'That is not here.' });
    const finished = playCommand(world, holding, 'use coin').state;
    expect(finished.goalReached).toBe(true);
    expect(finished.stepsDone).toEqual(['finish']);

    const local: PlayWorld = {
      ...world,
      exits: [{ id: 'gate', fromPlaceId: 'room', toPlaceId: 'away', locked: true }],
    };
    expect(checkWinnability(local)).toMatchObject({
      winnable: true, unreachableStepIds: [], reachableEndingIds: ['early-win'],
    });
    const localHolding = playCommand(local, startPlay(local), 'take coin').state;
    expect(playCommand(local, localHolding, 'use coin').state.stepsDone).toEqual(['finish']);
    const prepared = playCommand(local, localHolding, 'use coin on gate').state;
    expect(prepared.stepsDone).toEqual(['prepare']);
    expect(prepared.goalReached).toBe(false);
    expect(playCommand(local, prepared, 'choose choice 1').state.goalReached).toBe(true);

    const awkward: PlayWorld = {
      ...local, items: [...local.items, { id: 'coin-on-gate', placeId: 'room' }],
    };
    const awkwardHolding = playCommand(awkward, startPlay(awkward), 'take coin').state;
    const targets = discoveredTargets(awkward, awkwardHolding);
    const coin = targets.find(({ kind, id }) => kind === 'item' && id === 'coin')!;
    const gate = targets.find(({ kind, id }) => kind === 'exit' && id === 'gate')!;
    const awkwardPrepared = playCommand(awkward, awkwardHolding, `use ${coin.name} on ${gate.name}`).state;
    expect(awkwardPrepared.stepsDone).toEqual(['prepare']);
    expect(playCommand(awkward, awkwardPrepared, 'choose choice 1').state.goalReached).toBe(true);
    expect(checkWinnability(awkward)).toMatchObject({ reachableEndingIds: ['early-win'] });

    const sameExit: PlayWorld = {
      ...local,
      solution: {
        ...local.solution,
        steps: local.solution.steps.map((step) => step.id === 'finish'
          ? { ...step, effects: [{ kind: 'unlock-exit' as const, exitId: 'gate' }, ...step.effects] }
          : step),
      },
    };
    const sameExitHolding = playCommand(sameExit, startPlay(sameExit), 'take coin').state;
    expect(playCommand(sameExit, sameExitHolding, 'use coin on gate').state.stepsDone).toEqual(['finish']);
    expect(checkWinnability(sameExit)).toMatchObject({
      winnable: true, unreachableStepIds: ['prepare', 'alternate'], reachableEndingIds: [],
    });

    const worldWithoutChoices: AdventureWorld = {
      ...local,
      solution: { steps: local.solution.steps.slice(0, 2), goal: local.solution.goal },
    };
    const noChoiceHolding = playCommand(worldWithoutChoices, startPlay(worldWithoutChoices), 'take coin').state;
    expect(playCommand(worldWithoutChoices, noChoiceHolding, 'use coin').state.stepsDone).toEqual(['finish']);
    expect(playCommand(worldWithoutChoices, noChoiceHolding, 'use coin on gate').state.stepsDone).toEqual(['prepare']);
    expect(checkWinnability(worldWithoutChoices)).toMatchObject({ winnable: true, unreachableStepIds: [] });
  });

  it('keeps the displayed fallback usable after taking an item and opening an exit', () => {
    const world = itemLabelWorld();
    const start = startPlay(world);
    const targets = discoveredTargets(world, start);
    const coin = targets.find(({ kind, id }) => kind === 'item' && id === 'coin')!;
    expect(coin.name).not.toBe('coin');
    expect(coin.name).not.toBe('item 2');
    expect(JSON.stringify(targets)).not.toContain('secret');
    expect(playCommand(world, start, 'look').message).toContain(coin.name);
    const taken = playCommand(world, start, `take ${coin.name}`);
    expect(taken.state.itemsHeld).toEqual(['coin']);
    expect(taken.message).toContain(coin.name);
    expect(playCommand(world, taken.state, 'inventory').message).toContain(coin.name);
    const opened = playCommand(world, taken.state, `use ${coin.name}`).state;
    expect(opened.stepsDone).toEqual(['open']);
    expect(discoveredTargets(world, opened).find(({ kind, id }) => kind === 'item' && id === 'coin')?.name)
      .toBe(coin.name);
    const won = playCommand(world, opened, `use ${coin.name}`).state;
    expect(won.goalReached).toBe(true);
    expect(replayCommands(world, [`take ${coin.name}`, `use ${coin.name}`, `use ${coin.name}`])).toEqual(won);
  });

  it('keeps item labels usable when taking them reveals a choice with the same name', () => {
    const base = itemLabelWorld();
    const examples = [
      base,
      { ...base, items: base.items.filter(({ id }) => id === 'coin' || id === 'secret-key') },
    ];
    for (const original of examples) {
      const label = discoveredTargets(original, startPlay(original))
        .find(({ kind, id }) => kind === 'item' && id === 'coin')!.name;
      const world: PlayWorld = {
        ...original,
        choiceNames: [{ id: 'secret-ending', name: label, aliases: ['hidden celebration'] }],
        solution: {
          ...original.solution,
          steps: [...original.solution.steps, {
            id: 'secret-ending', placeId: 'room', conditions: { itemsHeld: ['coin'] },
            effects: [{ kind: 'end-adventure', endingId: 'done' }],
          }],
          endings: [{ id: 'done', outcome: 'win' }],
        },
      };
      const start = startPlay(world);
      const before = discoveredTargets(world, start);
      expect(before.find(({ kind, id }) => kind === 'item' && id === 'coin')?.name).toBe(label);
      expect(JSON.stringify(before)).not.toMatch(/secret|hidden celebration/);
      const taken = playCommand(world, start, `take ${label}`);
      const after = discoveredTargets(world, taken.state);
      expect(taken.state.itemsHeld).toEqual(['coin']);
      expect(taken.message).toContain(label);
      expect(after.find(({ kind, id }) => kind === 'item' && id === 'coin')?.name).toBe(label);
      expect(after.find(({ kind }) => kind === 'choice')?.name).not.toBe(label);
      expect(playCommand(world, taken.state, 'choose hidden celebration').state.goalReached).toBe(true);
      const opened = playCommand(world, taken.state, `use ${label}`).state;
      expect(opened.stepsDone).toEqual(['open']);
      const won = playCommand(world, opened, `use ${label}`).state;
      expect(won.goalReached).toBe(true);
      expect(replayCommands(world, [`take ${label}`, `use ${label}`, `use ${label}`])).toEqual(won);
    }
  });

  it('keeps an item label usable after moving, including when a hidden name appears', () => {
    const base = itemLabelWorld();
    for (const hasAnotherExit of [false, true]) {
      const world: PlayWorld = {
        ...base,
        exits: hasAnotherExit
          ? [...base.exits, { id: 'door', fromPlaceId: 'away', toPlaceId: 'room', locked: true }]
          : base.exits,
        items: hasAnotherExit
          ? base.items.map((item) => item.id === 'secret-key' ? { ...item, id: 'coin-on-door' } : item)
          : base.items,
        solution: {
          ...base.solution,
          steps: base.solution.steps.map((step) => step.id === 'finish' ? {
            ...step, placeId: 'away',
            effects: hasAnotherExit ? [{ kind: 'unlock-exit' as const, exitId: 'door' }] : [],
          } : step),
          goal: { placeId: 'away', conditions: { stepsDone: ['finish'] } },
        },
      };
      const start = startPlay(world);
      const before = discoveredTargets(world, start);
      const label = before.find(({ kind, id }) => kind === 'item' && id === 'coin')!.name;
      expect(JSON.stringify(before)).not.toMatch(/secret|coin.on.door/);
      expect(playCommand(world, start, 'look').message).not.toContain('coin on door');
      const taken = playCommand(world, start, `take ${label}`).state;
      expect(taken.itemsHeld).toEqual(['coin']);
      const opened = playCommand(world, taken, `use ${label}`).state;
      const away = playCommand(world, opened, 'go away').state;
      expect(away.placeId).toBe('away');
      const after = discoveredTargets(world, away);
      expect(after.find(({ kind, id }) => kind === 'item' && id === 'coin')?.name).toBe(label);
      const door = after.find(({ kind, id }) => kind === 'exit' && id === 'door');
      const use = door ? `use ${label} on ${door.name}` : `use ${label}`;
      const won = playCommand(world, away, use).state;
      expect(won.stepsDone).toEqual(['open', 'finish']);
      expect(won.goalReached).toBe(true);
      expect(replayCommands(world, [`take ${label}`, `use ${label}`, 'go away', use])).toEqual(won);
    }
  });

  it('checks and plays local-exit preference with a punctuated item label', () => {
    const world: PlayWorld = {
       startPlaceId: 'room', places: [{ id: 'room' }, { id: 'away' }],
      exits: [{ id: 'gate', fromPlaceId: 'room', toPlaceId: 'away', locked: true }],
      items: [{ id: 'coin', placeId: 'room' }, { id: 'badge' }, { id: 'key' }], clues: [],
      names: {
        places: [], items: [{ id: 'coin', name: 'coin!' }], clues: [], people: [],
      },
      solution: {
        steps: [
          {
            id: 'finish', placeId: 'room', conditions: { itemsHeld: ['coin'] },
            effects: [{ kind: 'give-item', itemId: 'badge' }],
          },
          {
            id: 'prepare', placeId: 'room', conditions: { itemsHeld: ['coin'] },
            effects: [{ kind: 'unlock-exit', exitId: 'gate' }, { kind: 'give-item', itemId: 'key' }],
          },
          {
            id: 'alternate', placeId: 'room', conditions: { itemsHeld: ['key'] },
            effects: [{ kind: 'end-adventure', endingId: 'early-win' }],
          },
        ],
        goal: { placeId: 'room', conditions: { itemsHeld: ['badge'] } },
        endings: [{ id: 'early-win', outcome: 'win' }],
      },
    };
    expect(checkWinnability(world)).toMatchObject({
      winnable: true, unreachableStepIds: [], reachableEndingIds: ['early-win'],
    });
    const start = startPlay(world);
    const targets = discoveredTargets(world, start);
    const coin = targets.find(({ kind, id }) => kind === 'item' && id === 'coin')!;
    const gate = targets.find(({ kind, id }) => kind === 'exit' && id === 'gate')!;
    expect(coin.name).not.toBe('coin!');
    const holding = playCommand(world, start, `take ${coin.name}`).state;
    expect(playCommand(world, holding, `use ${coin.name}`).state.stepsDone).toEqual(['finish']);
    const prepared = playCommand(world, holding, `use ${coin.name} on ${gate.name}`).state;
    expect(prepared.stepsDone).toEqual(['prepare']);
    expect(prepared.goalReached).toBe(false);
    expect(playCommand(world, prepared, 'choose choice 1').state.goalReached).toBe(true);
  });

  it('uses displayed item and exit labels when another item ends in on', () => {
    const world: PlayWorld = {
       startPlaceId: 'room', places: [{ id: 'room' }, { id: 'gate' }],
      exits: [{ id: 'on-gate', fromPlaceId: 'room', toPlaceId: 'gate', locked: false }],
      items: [{ id: 'coin', placeId: 'room' }, { id: 'coin-on', placeId: 'room' }, { id: 'badge' }],
      clues: [],
      solution: {
        steps: [
          {
            id: 'finish', placeId: 'room', conditions: { itemsHeld: ['coin'] },
            effects: [{ kind: 'give-item', itemId: 'badge' }],
          },
          {
            id: 'prepare', placeId: 'room', conditions: { itemsHeld: ['coin'] },
            effects: [{ kind: 'unlock-exit', exitId: 'on-gate' }],
          },
        ],
        goal: { placeId: 'room', conditions: { itemsHeld: ['badge'] } },
      },
    };
    expect(checkWinnability(world)).toMatchObject({ winnable: true, unreachableStepIds: [] });
    const start = startPlay(world);
    const before = discoveredTargets(world, start);
    const coin = before.find(({ kind, id }) => kind === 'item' && id === 'coin')!;
    const gate = before.find(({ kind, id }) => kind === 'exit' && id === 'on-gate')!;
    expect(playCommand(world, start, 'look').message).toContain(coin.name);
    const holding = playCommand(world, start, `take ${coin.name}`).state;
    expect(holding.itemsHeld).toEqual(['coin']);
    const prepared = playCommand(world, holding, `use ${coin.name} on ${gate.name}`).state;
    expect(prepared.stepsDone).toEqual(['prepare']);
    expect(prepared.goalReached).toBe(false);
    const won = playCommand(world, prepared, `use ${coin.name}`).state;
    expect(won.goalReached).toBe(true);
    expect(replayCommands(world, [`take ${coin.name}`, `use ${coin.name} on ${gate.name}`, `use ${coin.name}`]))
      .toEqual(won);
  });

  it('checks a shared step that can be selected with a different held item', () => {
    const world: PlayWorld = {
       startPlaceId: 'room', places: [{ id: 'room' }], exits: [],
      items: [
        { id: 'coin', placeId: 'room' }, { id: 'token', placeId: 'room' }, { id: 'badge' }, { id: 'key' },
      ],
      clues: [],
      solution: {
        steps: [
          {
            id: 'finish', placeId: 'room', conditions: { itemsHeld: ['coin'] },
            effects: [{ kind: 'give-item', itemId: 'badge' }],
          },
          {
            id: 'prepare', placeId: 'room', conditions: { itemsHeld: ['coin', 'token'] },
            effects: [{ kind: 'give-item', itemId: 'key' }],
          },
          {
            id: 'alternate', placeId: 'room', conditions: { itemsHeld: ['key'] },
            effects: [{ kind: 'end-adventure', endingId: 'early-win' }],
          },
        ],
        goal: { placeId: 'room', conditions: { itemsHeld: ['badge'] } },
        endings: [{ id: 'early-win', outcome: 'win' }],
      },
    };
    expect(checkWinnability(world)).toMatchObject({
      winnable: true, unreachableStepIds: [], reachableEndingIds: ['early-win'],
    });
    const holding = replayCommands(world, ['take coin', 'take token']);
    const prepared = playCommand(world, holding, 'use token').state;
    expect(prepared.stepsDone).toEqual(['prepare']);
    expect(playCommand(world, prepared, 'choose choice 1').state.goalReached).toBe(true);
  });

  it('gives general hints that never name a choice or a closed route', () => {
    const world = choiceWorld();
    const start = startPlay(world);
    const first = playCommand(world, start, 'hint').state;
    const second = playCommand(world, first, 'hint').state;
    const atStart = playCommand(world, second, 'hint').message;
    expect(atStart).toBe('Try choosing head left.');
    const chosen = playCommand(world, start, 'choose head left').state;
    const chosenFirst = playCommand(world, chosen, 'hint').state;
    const chosenSecond = playCommand(world, chosenFirst, 'hint').state;
    expect(playCommand(world, chosenSecond, 'hint').message)
      .toBe('Try looking around.');
    const room: AdventureWorld = {
       startPlaceId: 'room', places: [{ id: 'room' }], exits: [],
      items: [{ id: 'lamp', placeId: 'room' }], clues: [],
      solution: {
        steps: [
          { id: 'light-lamp', placeId: 'room', conditions: { itemsHeld: ['lamp'] }, choiceId: 'mood', effects: [] },
          { id: 'sit-dark', placeId: 'room', conditions: {}, choiceId: 'mood', effects: [] },
        ],
        goal: { placeId: 'room', conditions: { stepsDone: ['light-lamp'] } },
      },
    };
    const roomStart = startPlay(room);
    let stage = playCommand(room, roomStart, 'hint').state;
    stage = playCommand(room, stage, 'hint').state;
    expect(playCommand(room, stage, 'hint').message)
      .toBe('Try looking around.');
    const dark = playCommand(room, roomStart, 'choose choice 2').state;
    stage = playCommand(room, dark, 'hint').state;
    stage = playCommand(room, stage, 'hint').state;
    expect(playCommand(room, stage, 'hint').message)
      .toBe('Try looking around.');

    const indirect: AdventureWorld = {
       startPlaceId: 'room', places: [{ id: 'room' }, { id: 'goal' }],
      exits: [{ id: 'way', fromPlaceId: 'room', toPlaceId: 'goal', locked: false }],
      items: [{ id: 'lamp', placeId: 'room' }], clues: [],
      solution: {
        steps: [
          { id: 'left', placeId: 'room', conditions: {}, choiceId: 'route', effects: [] },
          { id: 'right', placeId: 'room', conditions: {}, choiceId: 'route', effects: [] },
          {
            id: 'right-step', placeId: 'room',
            conditions: { itemsHeld: ['lamp'], stepsDone: ['right'] }, effects: [],
          },
        ],
        goal: { placeId: 'goal', conditions: {} },
      },
    };
    const left = playCommand(indirect, startPlay(indirect), 'choose choice 1').state;
    let indirectStage = playCommand(indirect, left, 'hint').state;
    indirectStage = playCommand(indirect, indirectStage, 'hint').state;
    expect(playCommand(indirect, indirectStage, 'hint').message)
      .toBe('Try looking around.');
  });

  it('only names a choice with a verified winning continuation', () => {
    const world: AdventureWorld = {
      startPlaceId: 'gate',
      places: [{ id: 'gate' }, { id: 'finish' }],
      exits: [],
      items: [],
      clues: [],
      solution: {
        steps: [
          { id: 'dead-end', placeId: 'gate', conditions: {}, choiceId: 'route', effects: [] },
          {
            id: 'winning-route', placeId: 'gate', conditions: {}, choiceId: 'route',
            effects: [{ kind: 'end-adventure', endingId: 'win' }],
          },
        ],
        goal: { placeId: 'finish', conditions: {} },
        endings: [{ id: 'win', outcome: 'win' }],
      },
    };
    const start = startPlay(world);
    let state = playCommand(world, start, 'hint').state;
    state = playCommand(world, state, 'hint').state;
    expect(playCommand(world, state, 'hint').message)
      .toBe('Try choosing choice 2.');
  });
});

describe('playing with typed commands', () => {
  it('does not duplicate leading articles in ID-derived names', () => {
    const world: AdventureWorld = {

      startPlaceId: 'the-garden',
      places: [{ id: 'the-garden' }],
      exits: [],
      items: [],
      clues: [],
      solution: { steps: [], goal: { placeId: 'the-garden', conditions: {} } },
    };

    expect(playCommand(world, startPlay(world), 'look').message)
      .toBe('You are at the garden. There is no way out.');
  });

  it('wins a hand-built world from start to goal using typed commands only', () => {
    const world = deepFreeze(sampleWorld());
    const commands = ['go study', 'take token', 'use token', 'go to entry', 'use key on door', 'go finish'];
    const { state, messages } = play(world, commands);
    expect(state.goalReached).toBe(true);
    expect(state.placeId).toBe('finish');
    expect(state.turns).toBe(6);
    expect(state.stepsDone).toEqual(['open-door', 'find-key', 'read-note']);
    expect(state.unlockedExits).toEqual(['door']);
    expect(messages[0]).toBe('You are at the study. You can see the token. '
      + 'You note the note as evidence. Ways out: the exit 5 to the entry. '
      + 'You note the answer as evidence.');
    expect(messages[2]).toBe('You use the token. You now have the key.');
    expect(messages[4]).toBe('You use the key on the door. The door is now open.');
    expect(messages[5]).toMatch(/You have reached your goal\. Well done!$/);
    expect(checkWinnability(world).winnable).toBe(true);
  });

  it('gives the same state when the same commands are replayed', () => {
    const world = sampleWorld();
    const first = replayCommands(world, winningCommands);
    expect(replayCommands(world, winningCommands)).toEqual(first);
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);
  });

  it('keeps failed commands inert and replays current forgiving commands', () => {
    const world = sampleWorld();
    const start = startPlay(world);
    expect(replayCommands(world, ['take unknown thing', 'dance'])).toEqual(start);
    const replayed = replayCommands(world, ['grab pebbl']);
    expect(replayed.itemsHeld).toContain('pebble');
    expect(replayed.turns).toBe(1);
  });

  it('exposes only the current command grammar', () => {
    expectTypeOf<Parameters<typeof playCommand>>().toEqualTypeOf<
      [world: PlayWorld, state: PlayState, input: string, responseWorld?: PlayWorld]
    >();

    const world = sampleWorld();
    const turn = Reflect.apply(playCommand, undefined, [
      world,
      startPlay(world),
      'grab pebbl',
      world,
      false,
    ]) as ReturnType<typeof playCommand>;
    expect(turn.state.itemsHeld).toContain('pebble');
  });

  it('never changes the input state or world', () => {
    const world = deepFreeze(sampleWorld());
    const states: PlayState[] = [deepFreeze(startPlay(world))];
    for (const input of [...winningCommands, 'look', 'i', 'hint', 'undo', 'help']) {
      const before = JSON.stringify(states.at(-1));
      states.push(deepFreeze(playCommand(world, states.at(-1)!, input).state));
      expect(JSON.stringify(states.at(-2))).toBe(before);
    }
  });

  it('returns parser problems without changing the state', () => {
    const world = sampleWorld();
    const state = startPlay(world);
    const turn = playCommand(world, state, 'take token');
    expect(turn.state).toBe(state);
    expect(turn.message).toBe(
      'That name is not one you have discovered. Try: take pebble.',
    );
  });
});

describe('discoveredTargets', () => {
  it('lists only things the player has found, as world IDs with a separate kind', () => {
    const world = sampleWorld();
    expect(discoveredTargets(world, startPlay(world))).toEqual([
      { id: 'entry', name: 'entry', kind: 'place' },
      { id: 'study', name: 'study', kind: 'place' },
      { id: 'to-study', name: 'exit 4', kind: 'exit', aliases: ['to study'] },
      { id: 'door', name: 'door', kind: 'exit' },
      { id: 'pebble', name: 'pebble', kind: 'item' },
    ]);
  });

  it('never lists hidden places, items elsewhere, unfound clues or solution data', () => {
    const world = sampleWorld();
    const keyOf = ({ kind, id }: { kind: string; id: string }) => `${kind}:${id}`;
    const ids = discoveredTargets(world, startPlay(world)).map(keyOf);
    for (const hidden of ['place:finish', 'item:token', 'item:key', 'clue:note', 'clue:answer',
      'open-door', 'find-key', 'read-note']) {
      expect(ids).not.toContain(hidden);
    }
    const later = replayCommands(world, ['go study', 'take token']);
    expect(discoveredTargets(world, later).map(keyOf)).toEqual([
      'place:entry', 'place:study', 'exit:to-entry', 'item:token', 'clue:note', 'clue:answer',
    ]);
  });

  it('keeps places and items with the same ID apart', () => {
    const world: AdventureWorld = {
      ...sampleWorld(),
      items: [{ id: 'study', placeId: 'entry' }],
      solution: { steps: [], goal: { placeId: 'study', conditions: { itemsHeld: ['study'] } } },
    };
    const { state, messages } = play(world, ['take study', 'go to study']);
    expect(messages[0]).toMatch(/^You take the study \(physical evidence\)\.$/);
    expect(state.goalReached).toBe(true);
  });

  it.each([
    ['red-key', 'red_key'],
    ['Red Key', 'red key'],
    ['the key', 'key'],
    ['the', 'a'],
    ['red-key', 'red_key', 'red key 4'],
  ])('wins using displayed names despite colliding IDs: %j', (...ids: string[]) => {
    const world: AdventureWorld = {

      startPlaceId: 'entry',
      places: [{ id: 'entry' }, { id: 'finish' }],
      exits: [{ id: 'door', fromPlaceId: 'entry', toPlaceId: 'finish', locked: true }],
      items: ids.map((id) => ({ id, placeId: 'entry' })),
      clues: [{ id: 'hidden-clue' }],
      solution: {
        steps: [{
          id: 'hidden-solution', placeId: 'entry',
          conditions: { itemsHeld: ids },
          effects: [{ kind: 'unlock-exit', exitId: 'door' }],
        }],
        goal: { placeId: 'finish', conditions: { stepsDone: ['hidden-solution'] } },
      },
    };
    expect(checkWinnability(world).winnable).toBe(true);
    const start = startPlay(world);
    const items = discoveredTargets(world, start).filter(({ kind }) => kind === 'item');
    const look = playCommand(world, start, 'look').message;
    const commands = items.map(({ name }) => {
      expect(look).toContain(name);
      return `take ${name}`;
    });
    commands.push(`use ${items[0].name} on door`, 'go finish');
    const won = replayCommands(world, commands);
    expect(won.itemsHeld).toEqual(ids);
    expect(won.goalReached).toBe(true);
    expect(replayCommands(world, commands)).toEqual(won);
    expect(discoveredTargets(world, start)).not.toContainEqual(
      expect.objectContaining({ id: 'hidden-clue' }),
    );
    expect(discoveredTargets(world, start)).not.toContainEqual(
      expect.objectContaining({ id: 'hidden-solution' }),
    );
  });

  it.each(['north', 'up', 'the'])('can walk to a place and exit both called %j', (id) => {
    const world: AdventureWorld = {
       startPlaceId: 'entry',
      places: [{ id: 'entry' }, { id }],
      exits: [{ id, fromPlaceId: 'entry', toPlaceId: id, locked: false }],
      items: [], clues: [],
      solution: { steps: [], goal: { placeId: id, conditions: {} } },
    };
    expect(checkWinnability(world).winnable).toBe(true);
    const start = startPlay(world);
    const names = discoveredTargets(world, start).filter(({ id: found }) => found === id)
      .map(({ name }) => name);
    expect(names).toHaveLength(2);
    for (const name of names) {
      expect(playCommand(world, start, `go ${name}`).state.goalReached).toBe(true);
    }
  });

  it('uses distinct names in movement hints when place IDs collide', () => {
    const world: AdventureWorld = {
       startPlaceId: 'entry',
      places: [{ id: 'entry' }, { id: 'red-room' }, { id: 'red_room' }],
      exits: [
        { id: 'wrong-way', fromPlaceId: 'entry', toPlaceId: 'red-room', locked: false },
        { id: 'right-way', fromPlaceId: 'entry', toPlaceId: 'red_room', locked: false },
      ],
      items: [], clues: [],
      solution: { steps: [], goal: { placeId: 'red_room', conditions: {} } },
    };
    const start = startPlay(world);
    const target = discoveredTargets(world, start).find(({ id }) => id === 'red_room')!;
    expect(playCommand(world, start, 'look').message).toContain(target.name);
    const first = playCommand(world, start, 'hint').state;
    const second = playCommand(world, first, 'hint').state;
    expect(playCommand(world, second, 'hint').message).toBe(`Try going to the ${target.name}.`);
    expect(playCommand(world, start, `go ${target.name}`).state.goalReached).toBe(true);
  });

  it('round-trips displayed movement names beginning with to to the exact target', () => {
    const world: AdventureWorld = {
       startPlaceId: 'entry',
      places: [{ id: 'entry' }, { id: 'to-red-room' }, { id: 'red-room' }],
      exits: [
        { id: 'to-path', fromPlaceId: 'entry', toPlaceId: 'to-red-room', locked: false },
        { id: 'path', fromPlaceId: 'entry', toPlaceId: 'red-room', locked: false },
      ],
      items: [], clues: [],
      solution: { steps: [], goal: { placeId: 'to-red-room', conditions: {} } },
    };
    const start = startPlay(world);
    for (const target of discoveredTargets(world, start)) {
      const turn = playCommand(world, start, `go ${target.name}`);
      const expected = target.kind === 'exit'
        ? world.exits.find(({ id }) => id === target.id)!.toPlaceId : target.id;
      expect(turn.state.placeId).toBe(expected);
    }
    const target = discoveredTargets(world, start).find(({ id }) => id === 'to-red-room')!;
    let state = playCommand(world, start, 'hint').state;
    state = playCommand(world, state, 'hint').state;
    expect(playCommand(world, state, 'hint').message).toBe(`Try going to the ${target.name}.`);
    expect(playCommand(world, start, `go ${target.name}`).state.goalReached).toBe(true);
  });

  it('wins using the displayed name of an item that overlaps an item-on-target command', () => {
    const world: AdventureWorld = {
       startPlaceId: 'entry',
      places: [{ id: 'entry' }, { id: 'ribbon' }],
      exits: [{ id: 'door', fromPlaceId: 'entry', toPlaceId: 'ribbon', locked: true }],
      items: [{ id: 'badge-on-ribbon', placeId: 'entry' }, { id: 'badge', placeId: 'entry' }],
      clues: [],
      solution: {
        steps: [{
          id: 'open', placeId: 'entry', conditions: { itemsHeld: ['badge-on-ribbon'] },
          effects: [{ kind: 'unlock-exit', exitId: 'door' }],
        }],
        goal: { placeId: 'ribbon', conditions: {} },
      },
    };
    expect(checkWinnability(world).winnable).toBe(true);
    const start = deepFreeze(startPlay(world));
    const target = discoveredTargets(world, start).find(({ id }) => id === 'badge-on-ribbon')!;
    expect(playCommand(world, start, 'look').message).toContain(target.name);
    const taken = playCommand(world, start, `take ${target.name}`).state;
    expect(playCommand(world, taken, 'inventory').message).toContain(target.name);
    const used = playCommand(world, taken, `use ${target.name}`).state;
    expect(used.stepsDone).toEqual(['open']);
    expect(playCommand(world, used, 'go ribbon').state.goalReached).toBe(true);
    expect(playByHints(world).goalReached).toBe(true);
  });
});

describe('runAction responses', () => {
  const world = sampleWorld();
  const start = startPlay(world);

  it('looks, examines and lists the inventory without spending a turn', () => {
    expect(runAction(world, start, { kind: 'look' })).toEqual({
      state: start,
      message: 'You are at the entry. You can see the pebble. Ways out: '
        + 'the exit 4 to the study, the door (locked).',
    });
    expect(runAction(world, start, { kind: 'examine', targetId: 'door', targetKind: 'exit' }).message)
      .toBe('The door is locked.');
    expect(runAction(world, start, { kind: 'examine', targetId: 'to-study', targetKind: 'exit' }).message)
      .toBe('The exit 4 leads to the study.');
    expect(runAction(world, start, { kind: 'examine', targetId: 'pebble', targetKind: 'item' }).message)
      .toBe('The pebble is here. You could take the pebble.');
    expect(runAction(world, start, { kind: 'examine', targetId: 'study', targetKind: 'place' }).message)
      .toBe('The study is nearby. Try going to the study.');
    expect(runAction(world, start, { kind: 'inventory' }).message).toBe('You are not carrying anything.');
    const later = replayCommands(world, ['take pebble', 'go study', 'take token']);
    expect(runAction(world, later, { kind: 'inventory' }).message)
      .toBe('You are carrying the token and the pebble.');
    expect(runAction(world, later, { kind: 'examine', targetId: 'note', targetKind: 'clue' }).message)
      .toBe('Your notes already include the note.');
  });

  it('explains moves that cannot happen', () => {
    expect(runAction(world, start, { kind: 'move', targetId: 'door', targetKind: 'exit' }).message).toBe('The door is locked.');
    expect(runAction(world, start, { kind: 'move', targetId: 'entry', targetKind: 'place' }).message).toBe('You are already here.');
    expect(runAction(world, start, { kind: 'move', targetId: 'finish', targetKind: 'place' }).message).toBe('The door is locked.');
    expect(runAction(world, replayCommands(world, ['go study']), { kind: 'move', targetId: 'finish', targetKind: 'place' }).message)
      .toBe('You cannot get to the finish directly from here.');
    expect(runAction(world, start, { kind: 'move', direction: 'north' }).message)
      .toBe('This adventure does not mark compass directions yet. Try go <place>.');
    expect(runAction(world, start, { kind: 'move', direction: 'north' }).state).toBe(start);
  });

  it('takes items once and only where they are', () => {
    const taken = runAction(world, start, { kind: 'take', targetId: 'pebble', targetKind: 'item' });
    expect(taken.message).toBe('You take the pebble.');
    expect(taken.state.itemsHeld).toEqual(['pebble']);
    expect(taken.state.turns).toBe(1);
    expect(runAction(world, taken.state, { kind: 'take', targetId: 'pebble', targetKind: 'item' }).message)
      .toBe('You already have the pebble.');
    expect(runAction(world, start, { kind: 'take', targetId: 'token', targetKind: 'item' }).message).toBe('That is not here.');
  });

  it('uses items only when a step here needs them', () => {
    const atStudy = replayCommands(world, ['go study']);
    expect(runAction(world, atStudy, { kind: 'use', itemId: 'token' }).message).toBe('Take the token first.');
    const holding = replayCommands(world, ['take pebble', 'go study', 'take token']);
    const nothing = runAction(world, holding, { kind: 'use', itemId: 'pebble' });
    expect(nothing).toEqual({ state: holding, message: 'Nothing happens.' });
    expect(runAction(world, holding, { kind: 'use', itemId: 'token', targetId: 'door', targetKind: 'exit' }).message)
      .toBe('That is not here.');
    expect(runAction(world, start, { kind: 'use', itemId: 'key' }).message).toBe('You are not carrying that.');
  });

  it('shows command help', () => {
    expect(runAction(world, start, { kind: 'help' })).toEqual({ state: start, message: commandHelp });
  });

  it('stops progress after the goal until the player undoes', () => {
    const won = replayCommands(world, winningCommands);
    expect(won.goalReached).toBe(true);
    expect(playCommand(world, won, 'go entry').message)
      .toBe('You have already finished this adventure. Type undo to go back a turn.');
    expect(playCommand(world, won, 'hint').message).toBe('You have already finished this adventure.');
  });
});

describe('undo', () => {
  const world = sampleWorld();

  it('restores the previous state, one turn at a time', () => {
    const one = replayCommands(world, ['go study']);
    const two = playCommand(world, one, 'take token').state;
    const undone = playCommand(world, two, 'undo');
    expect(undone).toEqual({ state: one, message: 'You undo your last turn.' });
    expect(playCommand(world, undone.state, 'u').state).toEqual(startPlay(world));
  });

  it('ignores free actions and says when there is nothing to undo', () => {
    const start = startPlay(world);
    const looked = replayCommands(world, ['look', 'i']);
    expect(looked).toEqual(start);
    const hinted = playCommand(world, start, 'hint');
    expect(hinted.state.hintStage).toBe(1);
    expect(playCommand(world, hinted.state, 'undo')).toEqual({
      state: hinted.state, message: 'There is nothing to undo.',
    });
  });
});

describe('replaying a long save', () => {
  // Regression: repeated target resolution made large saves slow to resume.
  it('replays thousands of commands on a long named world quickly', () => {
    const selected = privateCrimeMystery;
    const world: PlayWorld = {
      ...selected.world,
      names: worldNamesFrom(selected.pack, selected.world),
    };
    const commands = Array<string>(2000).fill('look');
    const started = Date.now();
    expect(replayCommands(world, commands)).toEqual(startPlay(world));
    expect(Date.now() - started).toBeLessThan(20_000);
  }, 20_000);
});

describe('hints', () => {
  it('keeps every Hint stage on the next unproved Story fact', () => {
    const world: PlayWorld = {
      ...sampleWorld(),
      storyFacts: [
        {
          id: 'what-happened',
          claim: 'The first case fact is proved.',
          question: 'What happened in the study?',
          sourceStepId: 'read-note',
        },
        {
          id: 'where-next',
          claim: 'The second case fact is proved.',
          question: 'Where does the key lead?',
          sourceStepId: 'find-key',
        },
      ],
      solution: {
        ...sampleWorld().solution,
        steps: [
          {
            ...sampleWorld().solution.steps[0],
          },
          {
            ...sampleWorld().solution.steps[1],
            itemChain: true,
          },
          {
            ...sampleWorld().solution.steps[2],
          },
        ],
      },
    };
    const first = playCommand(world, startPlay(world), 'hint');
    const second = playCommand(world, first.state, 'hint');
    const third = playCommand(world, second.state, 'hint');

    expect(first.message).toContain('Where does the key lead?');
    expect(second.message).toContain('study');
    expect(third.message).toBe('Try going to the study.');
  });

  it('progresses through three spoiler-free hint stages without changing turns', () => {
    const world = sampleWorld();
    const start = startPlay(world);
    const gentle = playCommand(world, start, 'hint');
    const direction = playCommand(world, gentle.state, 'hint');
    const action = playCommand(world, direction.state, 'hint');

    expect(gentle.message)
      .toBe('The next useful step still needs a visit to the study.');
    expect(direction.message)
      .toBe('The study is a useful Place to check for the next useful step.');
    expect(action.message).toBe('Try going to the study.');
    expect(action.state.turns).toBe(start.turns);
    expect(action.state.goalReached).toBe(false);
    expect({ ...action.state, hintStage: start.hintStage }).toEqual(start);
  });

  it('does not recommend undo in an unwinnable initial state', () => {
    const world: AdventureWorld = {
      ...sampleWorld(), exits: [],
      solution: { steps: [], goal: { placeId: 'finish', conditions: {} } },
    };
    const start = startPlay(world);
    expect(checkWinnability(world).winnable).toBe(false);
    expect(playCommand(world, start, 'hint').message)
      .toBe('The next useful step still needs a reachable route to the next destination.');
    const twice = playCommand(world, replayCommands(world, ['hint']), 'hint');
    expect(twice.message).toBe(
      'The entry is the discovered Place to review for the next step.',
    );
    const final = playCommand(world, replayCommands(world, ['hint', 'hint']), 'hint');
    expect(final.message).toBe('Try looking around.');
  });

  it('keeps hint stages coherent through undo and replay', () => {
    const world = sampleWorld();
    const hinted = replayCommands(world, ['hint', 'hint']);
    expect(hinted.hintStage).toBe(2);
    const undone = replayCommands(world, ['go study', 'hint', 'hint', 'undo']);
    expect(undone.hintStage).toBeUndefined();
    expect(replayCommands(world, ['hint', 'hint', 'hint']).hintStage).toBe(3);
  });

  it('gives a clue-direction hint for a required item in stage two', () => {
    const world = sampleWorld();
    const state = replayCommands(world, ['go study']);
    const gentle = playCommand(world, state, 'hint').state;
    const second = playCommand(world, gentle, 'hint');
    expect(second.message)
      .toBe('The token is nearby; it may help establish the next useful step.');
  });

  it('reports a required Place visit before the step is ready', () => {
    const world: AdventureWorld = {
      startPlaceId: 'entry',
      places: [{ id: 'entry' }, { id: 'archive' }],
      exits: [
        { id: 'to-archive', fromPlaceId: 'entry', toPlaceId: 'archive', locked: false },
        { id: 'to-entry', fromPlaceId: 'archive', toPlaceId: 'entry', locked: false },
      ],
      items: [],
      clues: [],
      solution: {
        steps: [{
          id: 'check-ledger',
          placeId: 'entry',
          conditions: { placesVisited: ['archive'] },
          effects: [],
        }],
        goal: {
          placeId: 'entry',
          conditions: { stepsDone: ['check-ledger'] },
        },
      },
    };
    const state = startPlay(world);
    const first = playCommand(world, state, 'hint');
    const second = playCommand(world, first.state, 'hint');

    expect(first.message).toBe('The next useful step still needs a visit to the archive.');
    expect(second.message)
      .toBe('The archive is a useful Place to check for the next useful step.');
  });

  it('keeps an optional item on the generic clue-direction hint in stage two', () => {
    const world = sampleWorld();
    const state = replayCommands(world, ['take pebble']);
    const gentle = playCommand(world, state, 'hint').state;
    const second = playCommand(world, gentle, 'hint');
    expect(second.message)
      .toBe('The study is a useful Place to check for the next useful step.');
  });

  it('point at the next useful step without naming puzzle answers', () => {
    const world = sampleWorld();
    const finalHint = (inputs: string[]) => {
      let state = replayCommands(world, inputs);
      state = playCommand(world, state, 'hint').state;
      state = playCommand(world, state, 'hint').state;
      return playCommand(world, state, 'hint').message;
    };
    expect(finalHint([])).toBe('Try going to the study.');
    expect(finalHint(['go study'])).toBe('Try taking the token.');
    expect(finalHint(['go study', 'take token'])).toBe(
      'Try comparing the token with the answer.',
    );
    expect(finalHint(['go study', 'take token', 'use token'])).toBe('Try going to the entry.');
    expect(finalHint(['go study', 'take token', 'use token', 'go entry']))
      .toBe('Try using the key here.');
  });

  it('skip items no step needs', () => {
    const world = sampleWorld();
    expect(playCommand(world, startPlay(world), 'hint').message).not.toMatch(/taking/);
  });

  it('avoid one-way dead ends and admit when there is no way forward', () => {
    const world: AdventureWorld = {
      startPlaceId: 'fork',
      places: [{ id: 'fork' }, { id: 'pit' }, { id: 'home' }],
      exits: [
        { id: 'slide', fromPlaceId: 'fork', toPlaceId: 'pit', locked: false },
        { id: 'path', fromPlaceId: 'fork', toPlaceId: 'home', locked: false },
      ],
      items: [], clues: [],
      solution: { steps: [], goal: { placeId: 'home', conditions: {} } },
    };
    const atStart = startPlay(world);
    expect(playCommand(world, atStart, 'hint').message)
      .toBe('The next useful step still needs a visit to the home.');
    const gentleState = playCommand(world, atStart, 'hint').state;
    const directionState = playCommand(world, gentleState, 'hint').state;
    expect(playCommand(world, directionState, 'hint').message).toBe('Try going to the home.');
    expect(playCommand(world, replayCommands(world, ['go pit', 'hint', 'hint']), 'hint').message)
      .toBe('Try looking around.');
  });
});

it('marks showing unavailable evidence as a refused action', () => {
  const world: PlayWorld = {
    ...sampleWorld(),
    names: {
      places: [
        { id: 'entry', name: 'Entry' },
        { id: 'study', name: 'Study' },
        { id: 'finish', name: 'Interview room' },
      ],
      items: [],
      clues: [],
      people: [{
        id: 'mara',
        name: 'Mara Fen',
        placeId: 'finish',
        evidenceResponses: [],
      }],
    },
  };
  const state = {
    ...startPlay(world),
    itemsHeld: ['token'],
  };

  const turn = runAction(world, state, {
    kind: 'show',
    evidenceKind: 'item',
    evidenceId: 'token',
    personId: 'mara',
  });

  expect(turn.state).toBe(state);
  expect(turn.accepted).toBe(false);
  expect(turn.message).toBe('That Character is not here.');
});

// A simple player that only types what the hints suggest. If the checker calls
// a world winnable, following the hints must win it with typed commands.
function playByHints(world: PlayWorld, commands: string[] = []): PlayState {
  let state = startPlay(world);
  for (let guard = 0; guard < 200 && !state.goalReached; guard++) {
    let message = '';
    while ((state.hintStage ?? 0) < 2) {
      commands.push('hint');
      const turn = playCommand(world, state, 'hint');
      state = turn.state;
      message = turn.message;
    }
    commands.push('hint');
    const finalTurn = playCommand(world, state, 'hint');
    state = finalTurn.state;
    message = finalTurn.message;
    const place = /^Try going to the (.+)\.$/.exec(message);
    const taking = /^Try taking the (.+)\.$/.exec(message);
    const using = /^Try using the (.+) here\.$/.exec(message);
    const comparing = /^Try comparing the (.+) with the (.+)\.$/.exec(message);
    const talking = /^Try talking to (.+) about (.+)\.$/.exec(message);
    let inputs: string[];
    if (place) {
      inputs = [`go ${place[1]}`];
    } else if (taking) {
      inputs = [`take ${taking[1]}`];
    } else if (using) {
      inputs = [`use ${using[1]}`];
    } else if (comparing) {
      inputs = [`compare ${comparing[1]} with ${comparing[2]}`];
    } else if (talking) {
      inputs = [`talk to ${talking[1]} about ${talking[2]}`];
    } else if (message.includes('worth taking')) {
      inputs = discoveredTargets(world, state)
        .filter((target) => target.kind === 'item' && !state.itemsHeld.includes(target.id))
        .map((target) => `take ${target.name}`);
    } else if (message.includes('could be useful here')) {
      inputs = discoveredTargets(world, state)
        .filter((target) => target.kind === 'item' && state.itemsHeld.includes(target.id))
        .map((target) => `use ${target.name}`);
    } else {
      break;
    }
    const before = state;
    for (const input of inputs) {
      commands.push(input);
      state = playCommand(world, state, input).state;
    }
    if (state === before) break;
  }
  return state;
}

describe('agreement with the winnability checker', () => {
  const chain = (length: number): AdventureWorld => {
    const places = Array.from({ length }, (_, index) => ({ id: `room-${index}` }));
    return {
       startPlaceId: 'room-0', places,
      exits: places.slice(1).flatMap(({ id }, index) => [
        { id: `gate-${index}`, fromPlaceId: `room-${index}`, toPlaceId: id, locked: index % 2 === 0 },
        { id: `back-${index}`, fromPlaceId: id, toPlaceId: `room-${index}`, locked: false },
      ]),
      items: places.map(({ id }, index) => ({ id: `charm-${index}`, placeId: id })),
      clues: [],
      solution: {
        steps: places.slice(0, -1).flatMap((_, index) => index % 2 === 0 ? [{
          id: `open-${index}`, placeId: `room-${index}`,
          conditions: { itemsHeld: [`charm-${index}`] },
          effects: [{ kind: 'unlock-exit' as const, exitId: `gate-${index}` }],
        }] : []),
        goal: { placeId: `room-${length - 1}`, conditions: {} },
      },
    };
  };

  it.each([
    ['the sample world', sampleWorld()],
    ['a long gated chain', chain(9)],
  ])('wins %s by following hints', (_, world) => {
    expect(checkWinnability(world).winnable).toBe(true);
    const commands: string[] = [];
    expect(playByHints(world, commands).goalReached, commands.join(' | ')).toBe(true);
  });

  it('cannot win a world the checker calls unwinnable', () => {
    const world: AdventureWorld = {
      ...sampleWorld(),
      exits: sampleWorld().exits.filter(({ id }) => id !== 'to-study'),
    };
    expect(checkWinnability(world).winnable).toBe(false);
    expect(playByHints(world).goalReached).toBe(false);
  });
});

// The sample world with pack-style names, a person and some aliases that must be ignored.
function namedWorld(): PlayWorld {
  return {
    ...sampleWorld(),
    names: {
      places: [
        { id: 'entry', name: 'Front hall' },
        { id: 'study', name: 'Quiet study', aliases: ['study', 'north'] },
        { id: 'finish', name: 'The garden' },
      ],
      items: [
        { id: 'key', name: 'Brass key', aliases: ['key', 'quiet study'] },
        { id: 'token', name: 'Silver token', aliases: ['token'] },
        { id: 'pebble', name: 'Round pebble' },
      ],
      clues: [{ id: 'note', name: 'Torn note' }, { id: 'answer', name: 'Hidden answer' }],
      people: [
        {
          id: 'guard', name: 'The old guard', placeId: 'entry', aliases: ['guard'],
          conversations: [{
            id: 'locked-door', label: 'The locked door',
          }],
        },
        { id: 'ghost', name: 'Ghost', placeId: 'elsewhere' },
      ],
      details: [
        {
          id: 'portrait',
          name: 'Portrait frame',
          aliases: ['portrait'],
          placeId: 'entry',
          description: 'A brass frame hangs above the hall table.',
        },
        {
          id: 'cabinet',
          name: 'Locked cabinet',
          aliases: ['cabinet'],
          placeId: 'study',
          description: 'The cabinet is locked with an old silver latch.',
        },
      ],
    },
  };
}

describe('play with content-pack names', () => {
  it('describes places with pack names and people, without naming unknown places', () => {
    const world = namedWorld();
    const look = playCommand(world, startPlay(world), 'look').message;
    expect(look).toBe('You are at the front hall. The old guard is here. You can see the round pebble. Nearby details include Portrait frame. '
      + 'Ways out: the way to the quiet study, the locked way.');
    expect(JSON.stringify(discoveredTargets(world, startPlay(world)))).not.toMatch(/garden|finish/);
  });

  it('exposes authored scene details only at their Place', () => {
    const world = namedWorld();
    const start = startPlay(world);

    expect(playCommand(world, start, 'inspect the portrait').message)
      .toBe('A brass frame hangs above the hall table.');
    expect(playCommand(world, start, 'look at cabinet')).toEqual({
      state: start,
      message: 'There is nothing unusual about the cabinet.',
    });
    const study = playCommand(world, start, 'go study').state;
    expect(playCommand(world, study, 'look at cabinet').message)
      .toBe('The cabinet is locked with an old silver latch.');
  });

  it('uses authored aliases without accepting generated partial nouns', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const atWalk = replayCommands(world, [
      'go Control room', 'go Staff room', 'go Transmitter walk',
    ]);

    expect(playCommand(world, atWalk, 'examine the clock photo').accepted)
      .not.toBe(false);
    const generatedPartial = playCommand(world, atWalk, 'examine the clock photograph');
    expect(generatedPartial.state).toBe(atWalk);
    expect(generatedPartial.message).toContain('clock photograph');
  });

  it('wins with pack names and aliases, naming the way once it opens', () => {
    const { state, messages } = play(namedWorld(), [
      'go study', 'take token', 'use silver token', 'go front hall', 'use key on locked way', 'go garden',
    ]);
    expect(state.goalReached).toBe(true);
    expect(messages[0]).toBe('You are at the quiet study. You can see the silver token. Nearby details include Locked cabinet. '
      + 'You note the torn note as evidence. Ways out: the way to the front hall. '
      + 'You note the hidden answer as evidence.');
    expect(messages[2]).toBe('You use the silver token. You now have the brass key.');
    expect(messages[4]).toBe('You use the brass key on the locked way. The way to the garden is now open.');
  });

  it('drops aliases that clash with a name or read as a direction', () => {
    const targets = discoveredTargets(namedWorld(), startPlay(namedWorld()));
    expect(targets.find(({ id }) => id === 'study')).toEqual(
      { id: 'study', kind: 'place', name: 'Quiet study', aliases: ['study'] });
    expect(targets.find(({ id }) => id === 'guard')).toEqual(
      { id: 'guard', kind: 'person', name: 'The old guard', aliases: ['guard'] });
    expect(targets.some(({ id }) => id === 'ghost')).toBe(false);
  });

  it('disambiguates generated exits against discovered names and aliases', () => {
    const base = namedWorld();
    const world: PlayWorld = {
      ...base,
      names: {
        ...base.names!,
        items: base.names!.items.map((item) =>
          item.id === 'pebble' ? { ...item, name: 'Locked way' } : item),
      },
    };
    const state = startPlay(world);
    const targets = discoveredTargets(world, state);
    const item = targets.find(({ id, kind }) => id === 'pebble' && kind === 'item')!;
    const exit = targets.find(({ id, kind }) => id === 'door' && kind === 'exit')!;

    expect(exit.name).not.toBe(item.name);
    expect(playCommand(world, state, `examine ${item.name}`).message).toContain('is here.');
    expect(playCommand(world, state, `examine ${exit.name}`).message).toContain('is locked.');
    expect(playCommand(world, state, 'look').message).toContain(`the ${exit.name}`);
  });

  it('disambiguates generated exits using the parser punctuation rules', () => {
    const base = namedWorld();
    const world: PlayWorld = {
      ...base,
      names: {
        ...base.names!,
        items: base.names!.items.map((item) =>
          item.id === 'pebble' ? { ...item, name: 'Locked way.' } : item),
      },
    };
    const state = startPlay(world);
    const targets = discoveredTargets(world, state);
    const item = targets.find(({ id, kind }) => id === 'pebble' && kind === 'item')!;
    const exit = targets.find(({ id, kind }) => id === 'door' && kind === 'exit')!;

    expect(exit.name).not.toBe(item.name);
    expect(playCommand(world, state, 'examine Locked way.').message).toContain('is here.');
    expect(playCommand(world, state, `examine ${exit.name}`).message).toContain('is locked.');
  });

  it.each([['key', 'pebble'], ['pebble', 'key']])(
    'keeps state-resolved item names stable when taking %j then %j', (...order: string[]) => {
      const base = namedWorld();
      const world: PlayWorld = {
        ...base,
        items: base.items.map((item) => item.id === 'key' ? { ...item, placeId: 'entry' } : item),
        names: {
          ...base.names!,
          items: base.names!.items.map((item) => item.id === 'key' ? { ...item, name: 'Badge' }
            : item.id === 'pebble' ? { ...item, name: 'Badge on locked way' } : item),
        },
        solution: {
          steps: [{
            id: 'finish', placeId: 'entry', conditions: { itemsHeld: ['pebble'] }, effects: [],
          }],
          goal: { placeId: 'entry', conditions: { stepsDone: ['finish'] } },
        },
      };
      const start = startPlay(world);
      const targets = discoveredTargets(world, start);
      const badge = targets.find(({ id, kind }) => id === 'key' && kind === 'item')!;
      const overlapping = targets.find(({ id, kind }) => id === 'pebble' && kind === 'item')!;
      let holding = start;
      for (const id of order) {
        const item = id === 'key' ? badge : overlapping;
        const taken = playCommand(world, holding, `take ${item.name}`);
        expect(taken.message.toLowerCase()).toContain(item.name.toLowerCase());
        holding = taken.state;
      }

      expect(overlapping.name).not.toBe('Badge on locked way');
      expect(playCommand(world, start, 'look').message.toLowerCase()).toContain(overlapping.name.toLowerCase());
      expect(playCommand(world, holding, 'inventory').message.toLowerCase())
        .toContain(overlapping.name.toLowerCase());
      expect(playCommand(world, holding, `use ${overlapping.name}`).state.goalReached).toBe(true);
    });

  it('does not name an undiscovered destination when a remote exit opens', () => {
    const base = namedWorld();
    const world: PlayWorld = {
      ...base,
      items: base.items.map((item) => item.id === 'key' ? { ...item, placeId: 'entry' } : item),
      exits: [
        { id: 'to-study', fromPlaceId: 'entry', toPlaceId: 'study', locked: false },
        { id: 'to-entry', fromPlaceId: 'study', toPlaceId: 'entry', locked: false },
        { id: 'secret-door', fromPlaceId: 'study', toPlaceId: 'finish', locked: true },
      ],
      solution: {
        steps: [{
          id: 'open-remote', placeId: 'entry', conditions: { itemsHeld: ['key'] },
          effects: [{ kind: 'unlock-exit', exitId: 'secret-door' }],
        }],
        goal: { placeId: 'finish', conditions: { stepsDone: ['open-remote'] } },
      },
      names: {
        ...base.names!,
        places: base.names!.places.map((place) =>
          place.id === 'finish' ? { ...place, name: 'Secret vault' } : place),
      },
    };
    const start = startPlay(world);
    const holding = playCommand(world, start, 'take brass key').state;
    const opened = playCommand(world, holding, 'use brass key');

    expect(opened.message).not.toContain('secret vault');
    expect(opened.message).toContain('A way is now open.');
    expect(discoveredTargets(world, opened.state).some(({ id }) => id === 'finish')).toBe(false);
    expect(playCommand(world, opened.state, 'go quiet study').message).toContain('secret vault');
  });

  it('keeps ID-only remote unlock wording unchanged', () => {
    const world: AdventureWorld = {

      startPlaceId: 'entry',
      places: [{ id: 'entry' }, { id: 'vault' }],
      exits: [{ id: 'secret-door', fromPlaceId: 'vault', toPlaceId: 'entry', locked: true }],
      items: [{ id: 'key', placeId: 'entry' }],
      clues: [],
      solution: {
        steps: [{
          id: 'open-remote', placeId: 'entry', conditions: { itemsHeld: ['key'] },
          effects: [{ kind: 'unlock-exit', exitId: 'secret-door' }],
        }],
        goal: { placeId: 'entry', conditions: { stepsDone: ['open-remote'] } },
      },
    };

    const holding = playCommand(world, startPlay(world), 'take key').state;
    expect(playCommand(world, holding, 'use key').message)
      .toContain('You use the key. The secret door is now open.');
  });

  it('lets the player talk to and examine people only where they are', () => {
    const world = namedWorld();
    const start = startPlay(world);
    expect(playCommand(world, start, 'talk to guard')).toMatchObject({
      message: 'The old guard greets you.',
      state: { conversation: { personId: 'guard', topicIdsUsed: [] } },
    });
    expect(playCommand(world, start, 'examine old guard').message).toBe('The old guard is here.');
    expect(runAction(world, start, { kind: 'talk', targetId: 'pebble', targetKind: 'item' }).message)
      .toBe('You can only talk to people.');
    const study = playCommand(world, start, 'go study').state;
    expect(discoveredTargets(world, study).some(({ kind }) => kind === 'person')).toBe(false);
    expect(runAction(world, study, { kind: 'talk', targetId: 'guard', targetKind: 'person' }).message)
      .toBe('There is no one here to talk to.');
    const finished = { ...start, goalReached: true };
    expect(playCommand(world, finished, 'talk to guard').message).toBe('The old guard greets you.');
  });

  it('matches authored topic aliases and gives a safe fallback for unknown topics', () => {
    const world = namedWorld();
    const start = startPlay(world);

    expect(playCommand(world, start, 'talk to guard about the locked door')).toMatchObject({
      message: 'The old guard greets you.',
      conversationOpening: 'The old guard greets you.',
    });
    expect(playCommand(world, start, 'talk to guard about sandwiches').message)
      .toBe('The old guard does not know about that. Try asking the old guard about The locked door.');
  });

  it('records, advances and restores a free Conversation without revealing evidence', () => {
    const world = namedWorld();
    const start = startPlay(world);
    const opened = playCommand(world, start, 'talk to old guard');
    const selected = playCommand(world, opened.state, 'talk to old guard about the locked door');
    const unknown = playCommand(world, selected.state, 'talk to old guard about sandwiches');
    const undone = playCommand(world, selected.state, 'undo');
    const replayed = replayCommands(world, [
      'talk to old guard',
      'talk to old guard about the locked door',
    ]);

    expect(opened.state).toMatchObject({
      turns: 0,
      conversation: { personId: 'guard', topicIdsUsed: [] },
    });
    expect(selected.state).toMatchObject({
      turns: 0,
      cluesRevealed: start.cluesRevealed,
      conversation: { personId: 'guard', topicIdsUsed: ['locked-door'] },
    });
    expect(unknown.state).toBe(selected.state);
    expect(undone.state).toBe(opened.state);
    expect(replayed).toMatchObject({
      turns: 0,
      conversation: { personId: 'guard', topicIdsUsed: ['locked-door'] },
    });
  });

  it('consumes an ordinary topic once and gives a clear repeat response', () => {
    const world = namedWorld();
    const opened = playCommand(world, startPlay(world), 'talk to old guard');
    const answered = playCommand(
      world, opened.state, 'talk to old guard about The locked door',
    );
    const repeated = playCommand(
      world, answered.state, 'talk to old guard about The locked door',
    );

    expect(availableConversationTopics(world, answered.state, 'guard')).toEqual([]);
    expect(repeated.state).toBe(answered.state);
    expect(repeated.message).toBe(
      'You and the old guard have already discussed The locked door.',
    );
  });

  it('records consequential Conversation topics as undoable mutually exclusive choices', () => {
    const world: PlayWorld = {
      startPlaceId: 'hall',
      places: [{ id: 'hall' }],
      exits: [],
      items: [],
      clues: [],
      names: {
        places: [{ id: 'hall', name: 'Hall' }],
        items: [],
        clues: [],
        people: [{
          id: 'mina',
          name: 'Mina Wren',
          placeId: 'hall',
          conversations: [
            { id: 'trust', label: 'Trust the explanation', choiceStepId: 'trust-clara' },
            { id: 'check', label: 'Check the records first', choiceStepId: 'check-clara' },
          ],
        }],
      },
      solution: {
        steps: [
          {
            id: 'trust-clara', placeId: 'hall', conditions: {},
            effects: [], choiceId: 'clara-trust',
          },
          {
            id: 'check-clara', placeId: 'hall', conditions: {},
            effects: [], choiceId: 'clara-trust',
          },
        ],
        goal: { placeId: 'hall', conditions: { choicesMade: ['clara-trust'] } },
      },
    };
    const start = startPlay(world);
    const opened = playCommand(world, start, 'talk to Mina Wren');
    const selected = playCommand(
      world, opened.state, 'talk to Mina Wren about Trust the explanation',
    );
    const closed = playCommand(
      world, selected.state, 'talk to Mina Wren about Check the records first',
    );

    expect(availableConversationTopics(world, opened.state, 'mina').map(({ id }) => id))
      .toEqual(['trust', 'check']);
    expect(discoveredTargets(world, opened.state).filter(({ kind }) => kind === 'choice'))
      .toEqual([]);
    expect(selected.state).toMatchObject({
      turns: 1,
      goalReached: true,
      stepsDone: ['trust-clara'],
      conversation: { personId: 'mina', topicIdsUsed: ['trust'] },
    });
    expect(closed.state).toBe(selected.state);
    expect(playCommand(world, selected.state, 'undo').state).toBe(opened.state);
    const hintStageTwo = playCommand(world, opened.state, 'hint').state;
    const hintStageThree = playCommand(world, playCommand(world, hintStageTwo, 'hint').state, 'hint');
    expect(hintStageThree.message).toBe('Try talking to Mina Wren about Trust the explanation.');
    expect(replayCommands(world, [
      'talk to Mina Wren',
      'talk to Mina Wren about Trust the explanation',
    ])).toMatchObject({
      turns: 1,
      goalReached: true,
      stepsDone: ['trust-clara'],
    });
  });

  it('does not start a Conversation when talk has several present Characters', () => {
    const world = namedWorld();
    const withGardener: PlayWorld = {
      ...world,
      names: {
        ...world.names!,
        people: [...world.names!.people, {
          id: 'gardener',
          name: 'The gardener',
          placeId: 'entry',
        }],
      },
    };
    const start = startPlay(withGardener);
    const turn = playCommand(withGardener, start, 'talk');

    expect(turn.state).toBe(start);
    expect(turn.message).toContain('Which person do you mean?');
    expect(turn.message).toContain('The old guard, The gardener.');
  });

  it('puts Story fact progress before hint directions without exposing pending claims', () => {
    const world = {
      ...sampleWorld(),
      storyFacts: [
        { id: 'found-note', claim: 'The secret answer has been found.', sourceStepId: 'read-note' },
        { id: 'opened-door', claim: 'The hidden vault is open.', sourceStepId: 'open-door' },
      ],
    };
    const start = startPlay(world);
    const first = playCommand(world, start, 'hint');
    const second = playCommand(world, first.state, 'hint');
    const final = playCommand(world, second.state, 'hint');

    expect(first.message).toBe(
      'Case progress: 0 of 2 facts proved. The next case fact still needs a visit to the study.',
    );
    expect(second.message).toBe(
      'Case progress: 0 of 2 facts proved. The study is a useful Place to check for the next case fact.',
    );
    expect(final.message).toBe('Try going to the study.');
    expect([first.message, second.message, final.message].join(' ')).not.toMatch(/secret|hidden vault/i);
  });

  it('includes only proved claims in the rendered first Hint', () => {
    const base = sampleWorld();
    const world: PlayWorld = {
      ...base,
      names: {
        places: base.places.map(({ id }) => ({ id, name: id })),
        items: base.items.map(({ id }) => ({ id, name: id })),
        clues: base.clues.map(({ id }) => ({ id, name: id })),
        people: [],
        renderProse: (prose) => typeof prose === 'string'
          ? prose
          : prose.filter((part): part is string => typeof part === 'string').join(''),
      },
      storyFacts: [
        { id: 'found-note', claim: 'The note was read.', sourceStepId: 'read-note' },
        { id: 'opened-door', claim: 'The vault is open.', sourceStepId: 'open-door' },
      ],
    };
    const state = replayCommands(world, ['go study']);

    expect(playCommand(world, state, 'hint').message)
      .toContain('Confirmed so far: The note was read.');
    expect(playCommand(world, state, 'hint').message)
      .not.toContain('The vault is open.');
  });

  it('points at the final goal after every Story fact is proved', () => {
    const world = {
      ...sampleWorld(),
      storyFacts: [
        { id: 'found-note', claim: 'The secret answer has been found.', sourceStepId: 'read-note' },
        { id: 'opened-door', claim: 'The hidden vault is open.', sourceStepId: 'open-door' },
      ],
    };
    const state = replayCommands(world, [
      'go study', 'take token', 'use token', 'go entry', 'use key',
    ]);
    const first = playCommand(world, state, 'hint');
    const second = playCommand(world, first.state, 'hint');
    const final = playCommand(world, second.state, 'hint');

    expect(first.message).toBe(
      'Case progress: 2 of 2 facts proved. The final Objective needs the completed case to be presented.',
    );
    expect(second.message).toBe(
      'Case progress: 2 of 2 facts proved. The finish is a useful Place to check for the final goal.',
    );
    expect(final.message).toBe('Try going to the finish.');
    expect([first.message, second.message, final.message].join(' '))
      .not.toMatch(/secret|hidden vault/i);
  });

  it('describes found clues as recorded evidence rather than room objects', () => {
    const world = sampleWorld();
    const atStudy = playCommand(world, startPlay(world), 'go study');

    expect(atStudy.message).toContain('You note the note as evidence.');
    expect(atStudy.message).not.toContain('Clues here:');
    expect(playCommand(world, atStudy.state, 'take note')).toMatchObject({
      state: atStudy.state,
      message: 'You can read note, but it is not something you can carry. Try: examine note.',
    });
    expect(playCommand(world, atStudy.state, 'examine note').message)
      .toBe('Your notes already include the note.');
  });

  it('names unrevealed room records that still need examination', () => {
    const world: PlayWorld = {
      ...sampleWorld(),
      clues: [
        { id: 'note', placeId: 'study', requiresExamination: true },
        { id: 'answer' },
      ],
      names: {
        places: [
          { id: 'entry', name: 'Entry' },
          { id: 'study', name: 'Study' },
          { id: 'finish', name: 'Finish' },
        ],
        items: [],
        clues: [
          { id: 'note', name: 'Torn note', requiresExamination: true },
          { id: 'answer', name: 'Answer' },
        ],
        people: [],
      },
    };
    const state = replayCommands(world, ['go study']);

    expect(playCommand(world, state, 'look').message)
      .toContain('Nearby details include Torn note.');
    expect(state.cluesRevealed).toEqual([]);
  });

  it('adds confirmed case facts when reading a carried evidence notebook', () => {
    const base = sampleWorld();
    const world: PlayWorld = {
      ...base,
      items: [...base.items, { id: 'notebook', placeId: 'entry' }],
      clues: base.clues.map((clue) =>
        clue.id === 'note' ? { ...clue, requiresExamination: true } : clue),
      names: {
        places: base.places.map(({ id }) => ({ id, name: id })),
        items: [
          ...base.items.map(({ id }) => ({ id, name: id })),
          { id: 'notebook', name: 'Evidence notebook', recordsClues: true },
        ],
        clues: base.clues.map(({ id }) => ({ id, name: id, reading: `${id} text` })),
        people: [],
        renderProse: (prose) => typeof prose === 'string'
          ? prose
          : prose.filter((part): part is string => typeof part === 'string').join(''),
      },
      storyFacts: [
        { id: 'found-note', claim: 'The note was read.', sourceStepId: 'read-note' },
      ],
    };
    const state = replayCommands(world, [
      'take Evidence notebook', 'go study', 'read note',
    ]);

    expect(playCommand(world, state, 'read Evidence notebook').message)
      .toContain('Confirmed case facts\nThe note was read.');
  });

  it('reads authored evidence contents instead of its inspect summary', () => {
    const base = sampleWorld();
    const world: PlayWorld = {
      ...base,
      names: {
        places: base.places.map(({ id }) => ({ id, name: id })),
        items: base.items.map(({ id }) => ({ id, name: id })),
        clues: base.clues.map(({ id }) => ({
          id,
          name: id,
          description: 'A short note.',
          reading: 'Entry 7: the west door was locked at midnight.',
        })),
        people: [],
      },
    };
    const state = playCommand(world, startPlay(world), 'go study').state;

    expect(playCommand(world, state, 'read note').message)
      .toBe('Entry 7: the west door was locked at midnight.');
    expect(playCommand(world, state, 'look at note').message)
      .toBe('Entry 7: the west door was locked at midnight.');
    expect(playCommand(world, state, 'examine note').message)
      .toBe('Entry 7: the west door was locked at midnight.');
  });

  it('does not announce a clue effect as new when arrival already found it', () => {
    const base = sampleWorld();
    const world: AdventureWorld = {
      ...base,
      clues: base.clues.map((clue) =>
        clue.id === 'answer' ? { ...clue, placeId: 'study' } : clue),
    };

    const arrival = playCommand(world, startPlay(world), 'go study');
    expect(arrival.message.match(/the answer/g)).toHaveLength(1);
    expect(arrival.message).toContain(
      'You note the note and the answer as evidence.',
    );
  });

  it('distinguishes fresh and previously seen clues found together', () => {
    const base = sampleWorld();
    const world: PlayWorld = {
      ...base,
      clues: base.clues.map((clue) =>
        clue.id === 'answer' ? { ...clue, placeId: 'study' } : clue),
      previouslySeenClues: new Set(['note']),
    };
    const arrival = playCommand(world, startPlay(world), 'go study');
    expect(arrival.message).toContain('You note the answer as evidence.');
    expect(arrival.message).toContain('The note is already in your notes.');
    expect(arrival.state.cluesRevealed).toEqual(expect.arrayContaining(['note', 'answer']));
  });

  it('announces a repeated automatic clue effect only once', () => {
    const base = sampleWorld();
    const world: AdventureWorld = {
      ...base,
      solution: {
        ...base.solution,
        steps: base.solution.steps.map((step) =>
          step.id === 'read-note'
            ? { ...step, effects: [...step.effects, ...step.effects] }
            : step),
      },
    };

    const arrival = playCommand(world, startPlay(world), 'go study');
    expect(arrival.message.match(
      /You note the answer as evidence\./g,
    )).toHaveLength(1);
  });

  it('keeps the same state as ID names for the same moves', () => {
    const named = replayCommands(namedWorld(), ['go study', 'take token', 'use token']);
    expect(named).toEqual(replayCommands(sampleWorld(), ['go study', 'take token', 'use token']));
  });


});
