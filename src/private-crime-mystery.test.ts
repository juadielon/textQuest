import { describe, expect, it } from 'vitest';
import { validateAuthoredAdventure } from './authored-adventure';
import { checkWinnability } from './winnability';
import { worldNamesFrom } from './content/world-names';
import {
  matchingEnding,
  matchesStoryConditions,
} from './content/story';
import type { ContentPack, Prose } from './content/format';
import {
  availableConversationTopics,
  discoveredTargets,
  playCommand,
  replayCommands,
  startPlay,
  type PlayWorld,
} from './engine/play';
import { findWinningCommands } from './solution';
import { privateCrimeMystery } from './private-crime-mystery';
import { privateStoryWinningCommands } from './private-story-route.fixture';
import { proseForState } from './play-screen';

function resolveProse(pack: ContentPack, prose: Prose): string {
  return prose.map((part) => {
    if (typeof part === 'string') return part;
    const entries = part.kind === 'place' ? pack.places
      : part.kind === 'character' ? pack.characters
        : part.kind === 'item' ? pack.items : pack.clues;
    return entries.find(({ id }) => id === part.id)!.name;
  }).join('');
}

function commandForHint(message: string): string | undefined {
  const patterns: readonly [RegExp, string][] = [
    [/^Try going to the (.+)\.$/, 'go $1'],
    [/^Try taking the (.+)\.$/, 'take $1'],
    [/^Try comparing the (.+) with the (.+)\.$/, 'compare $1 with $2'],
    [/^Try using the (.+) on the (.+)\.$/, 'use $1 on $2'],
    [/^Try using the (.+) here\.$/, 'use $1'],
    [/^Try looking around\.$/, 'look'],
    [/^Try choosing (.+)\.$/, 'choose $1'],
    [/^Try talking to (.+) about (.+)\.$/, 'talk to $1 about $2'],
  ];
  for (const [pattern, replacement] of patterns) {
    if (pattern.test(message)) return message.replace(pattern, replacement);
  }
  return undefined;
}

const winningRouteCache = new Map<string, readonly string[]>();
const sourceRubbingCommands = [
  'take Evidence notebook',
  'go Control room',
  'go Staff room',
  'take Carbon paper',
  'go Control room',
  'load Carbon paper into Evidence notebook',
  'use Evidence notebook on Embossed source plate',
] as const;
const throughFibreChainCommands = [
  ...sourceRubbingCommands,
  'go Receiving room',
  'go Tape archive',
  'take Recorded voice note',
  'use Recorded voice note on Listening machine',
  'go Receiving room',
  'go Control room',
  'go Staff room',
  'take Laundry fibre envelope',
  'take Service key tag',
  'go Transmitter walk',
  'take Green thread',
  'go Staff room',
  'use Green thread on Laundry fibre envelope',
] as const;
const fiveChainCommands = [
  ...throughFibreChainCommands,
  'go Control room',
  'go Receiving room',
  'read Duty log',
  'compare Service key tag with Duty log',
  'go Station office',
  'take Royalty sheet',
  'take Original approval copy',
  'read Original approval copy',
  'compare Royalty sheet with Original approval copy',
] as const;
const corroboratingRouteCommands = [
  ...fiveChainCommands,
  'read Rights docket',
  'read Bank advice',
  'use Evidence notebook',
  'go Receiving room',
  'go Control room',
  'read Console clock',
  'compare Duty log with Console clock record',
  'go Staff room',
  'take Locker photograph',
  'examine Locker photograph',
  'take Green work coat',
  'examine Green work coat',
  'examine Small laundry fibre envelope',
  'go Transmitter walk',
  'take Broken watch',
  'examine Broken watch',
  'take Mast clock photograph',
  'examine Mast clock photograph',
  'take Door sensor card',
  'examine Door sensor card',
  'go Staff room',
  'use Evidence notebook',
  'use Evidence notebook',
  'go Control room',
  'use Evidence notebook',
  'go Receiving room',
  'go Tape archive',
  'read Solicitor’s letter',
  'use Evidence notebook',
  'go Receiving room',
  'go Station office',
  'go Interview room',
  'choose Accuse Nia Bell, the producer',
] as const;

it('links every portable physical evidence source to its records', () => {
  const recordsByItem = Object.fromEntries(privateCrimeMystery.world.items.map(
    (item) => [item.id, item.revealClueIds],
  ));

  expect(recordsByItem).toMatchObject({
    'broken-watch': ['broken-watch-record'],
    'mast-clock-photograph': ['clock-photo-record'],
    'door-sensor-card': ['door-sensor-record'],
    'locker-photograph': ['locker-photo-record'],
    'green-work-coat': ['issued-coat-record', 'coat-label-record'],
    'original-approval-copy': ['original-approval-record'],
  });
});

it('records every private Story route command as a state-changing action', () => {
  const world: PlayWorld = {
    ...privateCrimeMystery.world,
    names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    storyFacts: privateCrimeMystery.proof.facts,
    choiceNames: privateCrimeMystery.decisionChoices.map(
      ({ stepId, label, response }) => ({
        id: stepId,
        name: label,
        response,
      }),
    ),
  };
  const recorded: string[] = [];
  let state = startPlay(world);
  for (const command of winningRoute(world)) {
    const turn = playCommand(world, state, command);
    if (turn.state !== state) recorded.push(command);
    state = turn.state;
  }
  expect(recorded).toEqual(privateStoryWinningCommands);
});

// Route inputs are immutable here, so identical searches need only one result.
function winningRoute(world: PlayWorld, from?: ReturnType<typeof startPlay>): readonly string[] {
  if (from === undefined
    && world.storyFacts?.length
    && world.choiceNames?.length) {
    return privateStoryWinningCommands;
  }
  const start = from ?? startPlay(world);
  const key = JSON.stringify([world, start]);
  let route = winningRouteCache.get(key);
  if (!route) {
    route = findWinningCommands(world, from);
    winningRouteCache.set(key, route);
  }
  return route;
}

describe('the private crime mystery', () => {
  it('shows 12-hour times in scene, record and comparison displays', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const control = playCommand(world, startPlay(world), 'go Control room').state;
    const clockDescription = privateCrimeMystery.pack.places
      .find(({ id }) => id === 'control-room')!
      .details!.find(({ id }) => id === 'console-clock')!.description;
    const scene = playCommand(world, control, 'look Console clock');
    const read = playCommand(world, scene.state, 'read Transmission log');
    const comparisonState = {
      ...startPlay(world),
      placeId: 'control-room',
      placesVisited: ['reception', 'control-room'],
      itemsHeld: ['evidence-notebook'],
      cluesRevealed: [
        'duty-log-record',
        'console-clock-record',
        'maintenance-source-record',
      ],
      stepsDone: ['prepare-source-rubbing', 'trace-playback-source'],
    };
    const compared = playCommand(
      world, comparisonState, 'compare Duty log with Console clock record',
    );

    expect(clockDescription).toContain('9:11 pm');
    expect(scene.message).toContain('9:11:36 pm');
    expect(read.message).toContain('9:20:00 pm — Final bulletin');
    expect(compared.message).toContain('8:17 pm');
    expect(compared.message).toContain('9:11:36 pm');
  });

  it('keeps every authored clock time explicit and 12-hour', () => {
    const authored = JSON.stringify(privateCrimeMystery).replaceAll(
      'Delay confirmed 00:08.',
      'Delay confirmed [duration].',
    );

    expect(authored).not.toMatch(
      /\b(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?\b(?!\s(?:am|pm)\b)/,
    );
  });

  it.each([
    ['Receiving room', [], ['Duty log', 'Evidence notebook', 'Control room']],
    ['Staff room', ['go Control room', 'go Staff room'], ['Service key tag', 'Green work coat', 'Edie Moss', 'Transmitter walk']],
    ['Station office', ['go Station office'], ['Filing drawer', 'Royalty sheet', 'Owen Reed', 'Interview room']],
    [
      'Transmitter walk',
      ['go Control room', 'go Staff room', 'go Transmitter walk'],
      ['Broken watch', 'Mast clock photograph', 'Door sensor card', 'Green thread', 'Ivo Hart'],
    ],
  ])('lets look recap visible targets in %s without reading evidence', (
    _name, route, visible,
  ) => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const state = route.reduce(
      (current, command) => playCommand(world, current, command).state,
      startPlay(world),
    );
    const looked = playCommand(world, state, 'look');

    for (const text of visible) {
      expect(looked.message.toLowerCase()).toContain(text.toLowerCase());
    }
    expect(looked.state.cluesRevealed).toEqual(state.cluesRevealed);
    expect(looked.message).not.toContain('8:17 pm — Service key 3');
    expect(looked.message).not.toMatch(/signed out|right cuff cut|Shift photograph/i);
  });

  it('opens with a mystery rather than explaining the live-broadcast contradiction', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const introduction = resolveProse(privateCrimeMystery.pack, privateCrimeMystery.plot.introduction);
    const looked = playCommand(world, startPlay(world), 'look');

    expect(introduction).toContain('Elias Rook is dead beside the radio mast');
    expect(introduction).not.toMatch(/already gone|voice went on air/i);
    expect(looked.message).toMatch(/Ways out:/);
    expect(looked.state.cluesRevealed).toEqual([]);
  });

  it('does not repeat a physical record when the player reads it', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const state = replayCommands(world, ['go Station office']);
    const turn = playCommand(world, state, 'read Rights docket');
    const line = 'Rights docket R-112: $4,200 approved for Station Broadcast Trust';

    expect(turn.message.split(line)).toHaveLength(2);
  });

  it('carries, examines and compares the Broken watch as physical evidence', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const state = replayCommands(world, [
      ...sourceRubbingCommands,
      'read Transmission log',
      'go Staff room',
      'go Transmitter walk',
      'take Broken watch',
      'examine Broken watch',
      'go Staff room',
      'go Control room',
    ]);
    const inventory = playCommand(world, state, 'inventory');
    const read = playCommand(world, state, 'read Broken watch');
    const compared = playCommand(
      world, state, 'compare Broken watch with Console printout',
    );

    expect(state.itemsHeld).toContain('broken-watch');
    expect(state.cluesRevealed).toContain('broken-watch-record');
    expect(inventory.message).toContain('the broken watch');
    expect(read.message).toBe(
      'Examine the broken watch instead of reading it. Try: examine Broken watch.',
    );
    expect(compared.message).toContain('Elias Rook’s watch: stopped 9:11:36 pm.');
    expect(compared.message).toContain(
      'Machine row 44 / 9:20:00 pm / reel 7 / PLAYBACK',
    );
  });

  it.each([
    [
      ['go Control room', 'go Staff room'],
      'Small laundry fibre envelope',
      'Laundry sack 3',
      'laundry-fibre-record',
      true,
      'examine',
    ],
    [
      ['go Control room', 'go Staff room'],
      'Green work coat',
      'Coat B12',
      'coat-label-record',
      true,
      'examine',
    ],
    [
      ['go Control room', 'go Staff room', 'go Transmitter walk'],
      'Door sensor card',
      'Gate S3',
      'door-sensor-record',
      true,
      'examine',
    ],
    [
      ['go Station office'],
      'Rights docket',
      'Rights docket R-112',
      'rights-docket-record',
      false,
      'read',
    ],
  ])('lets a player read the evidence by its visible scene name %s', (
    route, visibleName, reading, clueId, carry, command,
  ) => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const arrived = route.reduce(
      (current, command) => playCommand(world, current, command).state,
      startPlay(world),
    );
    const state = carry
      ? playCommand(world, arrived, `take ${visibleName}`).state
      : arrived;
    const place = privateCrimeMystery.pack.places.find(({ id }) =>
      id === state.placeId)!;

    const turn = playCommand(world, state, `${command} ${visibleName}`);

    expect(resolveProse(privateCrimeMystery.pack, place.description).toLowerCase())
      .toContain(visibleName.toLowerCase());
    expect(turn.message).toContain(reading);
    expect(turn.state.cluesRevealed).toContain(clueId);
  });

  it('keeps answered ordinary topics finished after leaving and returning', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const commands = [
      'go Control room',
      'talk to Nia Bell about Tonight’s handover',
      'go Receiving room',
      'go Control room',
      'talk to Nia Bell',
    ];
    let state = startPlay(world);
    for (const command of commands) state = playCommand(world, state, command).state;

    expect(availableConversationTopics(world, state, 'nia-bell')
      .map(({ label }) => label))
      .not.toContain('Tonight’s handover');
    const repeated = playCommand(
      world, state, 'talk to Nia Bell about Tonight’s handover',
    );
    expect(repeated.message)
      .toBe('You and Nia Bell have already discussed What happened at tonight’s handover.');
    expect(repeated.state).toBe(state);
    expect(replayCommands(world, commands)).toStrictEqual(state);
    expect(playCommand(world, state, 'undo').state).toStrictEqual(
      replayCommands(world, commands.slice(0, -1)),
    );
  });

  it.each([
    [
      ['go Control room', 'go Staff room', 'take Service key tag'],
      'show Service key tag to Edie Moss',
      'She did not say who sent her',
    ],
    [
      ['go Station office', 'take Royalty sheet'],
      'show Royalty sheet to Owen Reed',
      'I changed the account number',
    ],
  ])('gives a relevant reply when evidence is shown', (route, command, response) => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const state = replayCommands(world, route);

    const turn = playCommand(world, state, command);
    expect(turn.message)
      .toContain(`to ${command.includes('Edie Moss') ? 'Edie Moss' : 'Owen Reed'}.`);
    expect(turn.message).toContain(response);
  });

  it('gives an authored reply when shown evidence has no puzzle effect', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const state = replayCommands(world, [
      'take Evidence notebook',
      'go Control room',
    ]);

    const turn = playCommand(world, state, 'show Evidence notebook to Nia Bell');

    expect(turn.state).toBe(state);
    expect(turn.message).toContain(
      '“Tell me where you found it,” Nia says. '
      + '“I can speak to what I touched at the console, but I will not guess at the rest.”',
    );
    expect(turn.message).not.toMatch(/some evidence|item \d|Something changes here/i);
  });

  it('gives the Service key tag a distinct physical source and concrete fields', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const state = ['go Control room', 'go Staff room'].reduce(
      (current, command) => playCommand(world, current, command).state,
      startPlay(world),
    );
    const staffPlace = privateCrimeMystery.pack.places.find(({ id }) =>
      id === 'staff-room')!;
    const arrival = staffPlace.description.filter(
      (part): part is string => typeof part === 'string',
    ).join('');
    const presentRead = playCommand(world, state, 'read Service key tag');
    const carried = playCommand(world, state, 'take Service key tag').state;
    const examined = playCommand(world, carried, 'examine Service key tag');

    expect(arrival).toContain('Service key tag remains clipped near an empty hook');
    expect(presentRead.state).toBe(state);
    expect(presentRead.message).toBe(
      'Examine the service key tag instead of reading it. Try: take Service key tag.',
    );
    expect(examined.message).toMatch(/Service key/i);
    expect(examined.message).toContain(
      'taken at 8:17 pm by the station producer for a mast check.',
    );
    expect(examined.message).toContain('No return time was entered before the incident.');
    expect(examined.message).not.toContain('Duty log');
  });

  it('keeps physical records targetable without parser labels before and after discovery', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const fresh = startPlay(world);
    const read = playCommand(world, fresh, 'examine Duty log');
    const away = {
      ...playCommand(world, read.state, 'go Control room').state,
      itemsHeld: ['evidence-notebook'],
    };
    const readAway = playCommand(world, away, 'read Duty log');

    expect(read.message).toMatch(/^Duty log\n8:17 pm/);
    expect(readAway.message).toMatch(/^8:17 pm/);
    expect(read.message).not.toMatch(/\((?:clue|object|item) \d+\)/);
    expect(readAway.message).not.toMatch(/\((?:clue|object|item) \d+\)/);
  });

  it('keeps the fixed Transmission log as one target with three readable records', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const control = playCommand(world, startPlay(world), 'go Control room').state;
    const refused = playCommand(world, control, 'take Transmission log');
    const read = playCommand(world, control, 'read Transmission log');

    expect(refused.message)
      .toBe('The Transmission log is fixed to the console, so you read and inspect it here. '
        + 'Try: examine Transmission log.');
    expect(read.message).toBe([
      'Transmission log',
      '9:20:00 pm — Final bulletin. Source: reel 7. Mode: playback. Operator: Nia Bell.',
    ].join('\n') + '\n\n' + [
      'Console printout',
      'Machine row 44 / 9:20:00 pm / reel 7 / PLAYBACK / operator N. Bell.',
    ].join('\n') + '\n\n' + [
      'Rebroadcast slip',
      'REBROADCAST 9:20:00 pm from reel 7. Scheduled 9:19:52 pm. Delay confirmed 00:08. Initials: NB.',
    ].join('\n'));
    expect(read.state.itemsHeld).toEqual([]);
    expect(read.state.cluesRevealed).toEqual(expect.arrayContaining([
      'console-printout-record', 'rebroadcast-slip-record',
    ]));
    expect(read.state.cluesRevealed).not.toContain('playback-marker');
  });

  it('moves the Recorded voice note from the room to held inventory', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const archive = playCommand(world, startPlay(world), 'go Tape archive').state;
    expect(discoveredTargets(world, archive)).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'voice-note', kind: 'item' }),
    ]));
    expect(playCommand(world, archive, 'look').message)
      .toContain('recorded voice note');

    const taken = playCommand(world, archive, 'take Recorded voice note').state;
    const look = playCommand(world, taken, 'look');
    const machine = playCommand(world, taken, 'look at listening machine');
    const takeAgain = playCommand(world, taken, 'take Recorded voice note');
    const read = playCommand(world, taken, 'read Recorded voice note');

    expect(look.message).not.toContain('Recorded voice note');
    expect(machine.message).toContain(
      'Use the carried Recorded voice note on the Tape recorder',
    );
    expect(takeAgain.state).toBe(taken);
    expect(takeAgain.message).toBe(
      'You already have the recorded voice note. Try: examine Recorded voice note.',
    );
    expect(read.state.cluesRevealed).not.toContain('voice-print');
    expect(read.message).toContain(
      'Use the Recorded voice note on the Tape recorder',
    );
  });

  it('requires the recorded voice note to be played on the Tape recorder', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    const prepared = replayCommands(world, [
      ...sourceRubbingCommands,
      'go Receiving room',
      'go Tape archive',
      'take Recorded voice note',
    ]);
    const read = playCommand(world, prepared, 'read Recorded voice note');
    const unplaced = playCommand(world, read.state, 'use Recorded voice note');
    const wrongTarget = playCommand(
      world, read.state, 'use Recorded voice note on Mara Fen',
    );
    const played = playCommand(world, read.state, 'use Recorded voice note on Listening machine');

    expect(read.state.stepsDone).not.toContain('link-voice');
    expect(unplaced.state.stepsDone).toContain('play-voice-note');
    expect(playCommand(
      world, read.state, 'use Listening machine',
    ).message).toBe(
      'You can inspect Tape recorder, but it is not something you can carry. '
      + 'Try: use Recorded voice note on Tape recorder.',
    );
    expect(wrongTarget.state).toBe(read.state);
    expect(wrongTarget.message).toBe(
      'Use the recorded voice note on the tape recorder.',
    );
    expect(played.state.stepsDone).toContain('play-voice-note');
  });

  it('accepts the cassette name used in the voice-note description', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const atArchive = replayCommands(world, [
      ...sourceRubbingCommands,
      'go Receiving room',
      'go Tape archive',
    ]);
    const inspected = playCommand(world, atArchive, 'look at Recorded voice note');
    const taken = playCommand(world, atArchive, 'take cassette');

    expect(inspected.message).toContain('You could take the recorded voice note');
    expect(taken.state.itemsHeld).toContain('voice-note');
    const withCassette = playCommand(
      world,
      taken.state,
      'place cassette on Listening machine',
    );
    expect(withCassette.state.stepsDone).toContain('play-voice-note');
  });

  it('accepts all natural note and cassette playback forms', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    for (const command of [
      'use note on machine',
      'use cassette on voice recorder',
      'use cassette on Listening machine',
      'place note on listening machine',
      'place cassette into listening machine',
      'place cassette in listening device',
      'use cassette into listening device',
      'insert cassette into listening device',
      'play cassette into listening device',
      'load cassette into listening device',
      'listen to cassette',
    ]) {
      const state = replayCommands(world, [
        ...sourceRubbingCommands,
        'go Receiving room',
        'go Tape archive',
        'take cassette',
      ]);
      expect(playCommand(world, state, command).state.stepsDone)
        .toContain('play-voice-note');
    }
  });

  it('prepares a carried notebook, uses it for a source clue and replays the chain', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    const commands = [
      'take Evidence notebook',
      'go Control room',
      'go Staff room',
      'take Carbon paper',
      'go Control room',
    ];
    const carrying = replayCommands(world, commands);
    const missingNotebookState = replayCommands(world, [
      'go Control room',
      'go Staff room',
      'take Carbon paper',
      'go Control room',
    ]);
    const incomplete = playCommand(world, missingNotebookState, 'use Carbon paper');
    const wrongPreparationTarget = playCommand(
      world,
      carrying,
      'load Evidence notebook into Carbon paper',
    );

    expect(incomplete.state).toBe(missingNotebookState);
    expect(incomplete.message).toContain('Take the evidence notebook');
    expect(wrongPreparationTarget.state).toBe(carrying);
    expect(wrongPreparationTarget.message)
      .toContain('Use the carbon paper on the evidence notebook');

    const onlyNotebook = replayCommands(world, [
      'take Evidence notebook',
      'go Control room',
    ]);
    const missingPreparationItem = playCommand(
      world,
      onlyNotebook,
      'use Evidence notebook on Embossed source plate',
    );
    expect(missingPreparationItem.state).toBe(onlyNotebook);
    expect(missingPreparationItem.message).not.toContain('Carbon paper');
    expect(missingPreparationItem.message).toBe(
      'That is not ready to use yet. Look for what it needs first. '
      + 'Try: examine Evidence notebook.',
    );

    const unprepared = playCommand(
      world,
      carrying,
      'use Evidence notebook on Embossed source plate',
    );
    expect(unprepared.state).toBe(carrying);
    expect(unprepared.message).toContain('Finish preparing it first');

    const prepared = playCommand(
      world,
      carrying,
      'load Carbon paper into Evidence notebook',
    );
    expect(prepared.state.stepsDone).toContain('prepare-source-rubbing');
    expect(prepared.state.turns).toBe(carrying.turns + 1);

    const wrongFinalItem = playCommand(
      world,
      prepared.state,
      'use Carbon paper on Embossed source plate',
    );
    expect(wrongFinalItem.state).toBe(prepared.state);
    expect(wrongFinalItem.message)
      .toContain('Use the evidence notebook on the embossed source plate');

    const revealed = playCommand(
      world,
      prepared.state,
      'use Evidence notebook on Embossed source plate',
    );
    expect(revealed.state.stepsDone).toContain('trace-playback-source');
    expect(revealed.state.cluesRevealed).toContain('maintenance-source-record');
    expect(revealed.message).toContain('the maintenance source tag as evidence');

    const replayed = replayCommands(world, [
      ...commands,
      'load Carbon paper into Evidence notebook',
      'use Evidence notebook on Embossed source plate',
    ]);
    expect(replayed).toEqual(revealed.state);
    expect(replayCommands(world, [
      ...commands,
      'load Carbon paper into Evidence notebook',
      'use Evidence notebook on Embossed source plate',
      'undo',
    ])).toEqual(prepared.state);
  });

  it('hints at the missing notebook preparation without changing progress', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    const carrying = replayCommands(world, [
      'take Evidence notebook',
      'go Control room',
      'go Staff room',
      'take Carbon paper',
      'go Control room',
    ]);
    const first = playCommand(world, carrying, 'hint');
    const second = playCommand(world, first.state, 'hint');
    const final = playCommand(world, second.state, 'hint');

    expect(first.state.turns).toBe(carrying.turns);
    expect(second.message).toContain('carbon paper');
    expect(final.message).toBe(
      'Try using the carbon paper on the evidence notebook.',
    );
    expect(final.state.stepsDone).toEqual(carrying.stepsDone);

    const missingNotebook = replayCommands(world, [
      'go Control room',
      'go Staff room',
      'take Carbon paper',
      'go Control room',
    ]);
    const missingFirst = playCommand(world, missingNotebook, 'hint');
    const missingSecond = playCommand(world, missingFirst.state, 'hint');
    const missingFinal = playCommand(world, missingSecond.state, 'hint');
    expect(missingFirst.message).toContain('Was the final broadcast really live?');
    expect(missingFirst.message).not.toMatch(
      /a useful item|more recorded evidence|a different Place/i,
    );
    expect(missingSecond.message).toMatch(/receiving room/i);
    expect(missingFinal.message).toBe('Try going to the receiving room.');
  });

  it('starts fresh-run Hints with executable Item-chain discovery', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    const fresh = startPlay(world);
    const first = playCommand(world, fresh, 'hint');
    const second = playCommand(world, first.state, 'hint');
    const final = playCommand(world, second.state, 'hint');

    expect(first.message).toContain('Was the final broadcast really live?');
    expect(first.message).not.toMatch(
      /a useful item|more recorded evidence|a different Place/i,
    );
    expect(second.message).toMatch(/evidence notebook is nearby/i);
    expect(final.message).toBe('Try taking the evidence notebook.');
    expect(playCommand(world, final.state, 'take Evidence notebook').state.itemsHeld)
      .toContain('evidence-notebook');
  });

  it('explains blocked comparison Item chains in the authored sequence', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const keyState = replayCommands(world, [
      'go Control room',
      'go Staff room',
      'take Service key tag',
      'go Control room',
      'go Receiving room',
      'read Duty log',
    ]);
    const blockedKey = playCommand(
      world, keyState, 'compare Service key tag with Duty log',
    );
    expect(blockedKey.state).toBe(keyState);
    expect(blockedKey.message).toBe(
      'The Duty log can index the key after the rail sample has been preserved.',
    );

    const formState = replayCommands(world, [
      'go Station office',
      'take Royalty sheet',
      'take Original approval copy',
      'read Original approval copy',
    ]);
    const blockedForm = playCommand(
      world, formState, 'compare Royalty sheet with Original approval copy',
    );
    expect(blockedForm.state).toBe(formState);
    expect(blockedForm.message).toBe(
      'Finish tracing the service route before testing how the payment forms were changed.',
    );
  });

  it('rejects a wrong explicit target on an Item proof follow-up', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const state = replayCommands(world, [
      ...throughFibreChainCommands,
      'take Green work coat',
      'examine Green work coat',
    ]);
    const repeated = playCommand(
      world,
      state,
      'use Green thread on Laundry fibre envelope',
    );

    expect(repeated.state).toBe(state);
    expect(repeated.state.stepsDone).not.toContain('match-fabric');
    expect(repeated.message).toBe(
      'Use the green thread on the green work coat. Try: examine Laundry fibre envelope.',
    );
  });

  it('makes every visible take suggestion executable', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    for (const placeId of ['tape-archive', 'station-office', 'staff-room', 'transmitter-walk']) {
      const route = placeId === 'tape-archive' || placeId === 'station-office'
        ? [`go ${world.names!.places.find(({ id }) => id === placeId)!.name}`]
        : placeId === 'staff-room'
          ? ['go Control room', 'go Staff room']
          : ['go Control room', 'go Staff room', 'go Transmitter walk'];
      const state = replayCommands(world, route);
      for (const item of world.items.filter((entry) =>
        entry.placeId === placeId && entry.carryable !== false)) {
        const name = world.names!.items.find(({ id }) => id === item.id)!.name;
        const examined = playCommand(world, state, `look at ${name}`);
        const suggestion = /You could take (.+)\.$/.exec(examined.message)?.[1];

        expect(suggestion).toBeDefined();
        expect(playCommand(world, state, `take ${suggestion}`).state.itemsHeld)
          .toContain(item.id);
      }
    }
  });

  it('prefers the local photograph over a discovered remote photograph', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const atWalk = replayCommands(world, [
      'go Control room',
      'go Staff room',
      'take Locker photograph',
      'examine Locker photograph',
      'go Transmitter walk',
    ]);
    const holdingPhoto = playCommand(
      world, atWalk, 'take Mast clock photograph',
    ).state;

    const turn = playCommand(
      world, holdingPhoto, 'examine Mast clock photograph',
    );

    expect(turn.message).toContain('Mast clock photograph');
    expect(turn.message).not.toContain('Locker photograph');
    expect(turn.state.cluesRevealed).toEqual(
      expect.arrayContaining(['locker-photo-record', 'clock-photo-record']),
    );
  });

  it('names the person behind Mara’s recording account', () => {
    const response = privateCrimeMystery.pack.characters
      .find(({ id }) => id === 'mara-fen')!
      .conversations!.find(({ id }) => id === 'mara-threat')!.response;

    expect(resolveProse(privateCrimeMystery.pack, response)).toBe(
      '“I kept the only warning copy in the archive and knew exactly when Elias '
      + 'meant to make his claim,” Mara says. “I had a story to protect, and I '
      + 'could have hidden the warning. That does not make it mine.”',
    );
  });

  it('requires inspecting the source before reading an attached record', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const control = playCommand(world, startPlay(world), 'go Control room');

    const premature = playCommand(world, control.state, 'read Console clock record');
    expect(premature.state).toBe(control.state);
    expect(premature.message).toBe(
      'There is nothing unusual about the Console clock record.',
    );
    expect(premature.state.cluesRevealed).not.toContain('console-clock-record');

    const inspected = playCommand(world, premature.state, 'inspect Console clock');
    expect(inspected.state.cluesRevealed).toContain('console-clock-record');
    expect(playCommand(world, inspected.state, 'read Console clock record').message)
      .toContain('9:11:36 pm');
  });

  it('returns concrete proof when two records are compared', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const state = {
      ...startPlay(world),
      placeId: 'control-room',
      placesVisited: ['reception', 'control-room'],
      itemsHeld: ['evidence-notebook'],
      cluesRevealed: [
        'duty-log-record',
        'console-clock-record',
        'maintenance-source-record',
      ],
      stepsDone: ['prepare-source-rubbing', 'trace-playback-source'],
    };
    const compared = playCommand(
      world, state, 'compare Duty log with Console clock record',
    );

    expect(compared.message).toContain('8:17 pm');
    expect(compared.message).toContain('9:11:36 pm');
    expect(compared.state.stepsDone).toContain('confirm-console');
    const wrongItemComparison = playCommand(
      world, state, 'compare Evidence notebook with Console clock record',
    );
    expect(wrongItemComparison.state).toBe(state);
    expect(wrongItemComparison.message).toBe(
      'This physical evidence does not offer a clear comparison. '
      + 'Try: compare Maintenance source tag with Console clock record.',
    );
    const unsupported = playCommand(
      world, compared.state, 'compare Duty log with Console clock record',
    );
    expect(unsupported.state).toBe(compared.state);
    expect(unsupported.message).toBe(
      '8:17 pm — Key 3 issued to the station producer for a mast check. '
      + 'Night-desk counter-sign: E. Moss. Return time: blank. '
      + 'Stopped console clock: 9:11:36 pm. The display stopped while the '
      + 'transmission log shows playback at 9:20:00 pm.',
    );
  });

  it('uses one Green work coat identity for all inspection aliases', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const control = playCommand(world, startPlay(world), 'go Control room');
    const staff = playCommand(world, control.state, 'go Staff room');
    const arrived = playCommand(world, staff.state, 'look');
    const inspection = [
      'Green work coat',
      'Station issue B12: green work coat, right cuff cut 6 mm along the outer seam. '
      + 'Wet stone dust remains inside the cuff.',
    ].join('\n');

    expect(arrived.message).toContain('Green work coat');
    expect(arrived.message).not.toContain('Issued work coat');
    for (const input of [
      'check coat',
      'check work coat',
      'check green work coat',
      'check issued work coat',
    ]) {
      const inspected = playCommand(world, arrived.state, input);
      expect(inspected.message).toBe(inspection);
      expect(inspected.message.match(/Station issue B12/g)).toHaveLength(1);
      expect(inspected.message).not.toContain('Which one');
      expect(inspected.state.cluesRevealed.filter((id) =>
        id === 'issued-coat-record')).toHaveLength(1);
    }

    const once = playCommand(world, arrived.state, 'check coat');
    const repeated = playCommand(world, once.state, 'check coat');
    expect(repeated.message).toBe(inspection.split('\n')[1]);
  });

  it('does not auto-discover any physical record merely by arriving', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    expect(startPlay(world).cluesRevealed).toEqual([]);
    for (const place of ['Control room', 'Station office', 'Staff room', 'Transmitter walk', 'Tape archive']) {
      let state = startPlay(world);
      const route = place === 'Transmitter walk'
        ? ['go Control room', 'go Staff room', 'go Transmitter walk']
        : place === 'Staff room'
          ? ['go Control room', 'go Staff room']
          : [`go ${place}`];
      for (const command of route) state = playCommand(world, state, command).state;
      expect(state.cluesRevealed.filter((id) =>
        privateCrimeMystery.world.clues.find((clue) => clue.id === id)
          ?.placeId === state.placeId)).toEqual([]);
    }
  });

  it('points the final hint towards the remaining case fact', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
      choiceNames: privateCrimeMystery.decisionChoices.map(
        ({ stepId, label, response }) => ({
          id: stepId,
          name: label,
          response,
        }),
      ),
    };
    const provedCount = (state: ReturnType<typeof startPlay>) =>
      privateCrimeMystery.proof.facts.filter(({ sourceStepId, alternateStepIds }) =>
        [sourceStepId, ...alternateStepIds ?? []]
          .some((stepId) => state.stepsDone.includes(stepId))).length;
    let state = startPlay(world);
    for (const command of privateStoryWinningCommands) {
      if (provedCount(state) === 5) break;
      state = playCommand(world, state, command).state;
    }
    const second = playCommand(
      world,
      playCommand(world, state, 'hint').state,
      'hint',
    ).state;
    const final = playCommand(world, second, 'hint');

    expect(provedCount(state)).toBe(5);
    expect(final.state.stepsDone).toEqual(state.stepsDone);
    expect(final.message).toBe('Try going to the receiving room.');
    const command = commandForHint(final.message);
    expect(command).toBeDefined();
    expect(playCommand(world, final.state, command!).state).not.toStrictEqual(final.state);
  }, 60_000);

  it('points every hint stage towards missing physical evidence in a visited Place', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    const provedCount = (state: ReturnType<typeof startPlay>) =>
      privateCrimeMystery.proof.facts.filter(({ sourceStepId, alternateStepIds }) =>
        [sourceStepId, ...alternateStepIds ?? []]
          .some((stepId) => state.stepsDone.includes(stepId))).length;
    const state = replayCommands(world, [
      ...fiveChainCommands,
      'use Royalty sheet',
      'go Receiving room',
      'go Control room',
      'read Transmission log',
      'go Staff room',
      'go Transmitter walk',
      'take Broken watch',
      'examine Broken watch',
      'go Staff room',
      'go Control room',
      'compare Broken watch with Console printout',
      'go Receiving room',
      'go Station office',
    ]);
    const first = playCommand(world, state, 'hint');
    const second = playCommand(world, first.state, 'hint');
    const final = playCommand(world, second.state, 'hint');

    expect(provedCount(state)).toBe(3);
    expect(first.message).toContain(
      'Confirmed so far: The final speech was a recording, not a live broadcast.',
    );
    expect(second.message).toContain('The tape archive is a useful Place');
    expect(final.message).toBe('Try going to the receiving room.');
    expect([first.message, second.message, final.message].join(' '))
      .not.toContain('undo');
    const atWalk = [
      'go Control room',
      'go Staff room',
      'go Transmitter walk',
    ].reduce((current, command) =>
      playCommand(world, current, command).state, final.state);
    const atWalkFirst = playCommand(world, atWalk, 'hint');
    const atWalkSecond = playCommand(world, atWalkFirst.state, 'hint');
    const atWalkFinal = playCommand(world, atWalkSecond.state, 'hint');
    expect(atWalkFinal.message).toBe('Try going to the receiving room.');
    const atStaff = [
      'go Receiving room',
      'go Control room',
      'go Staff room',
    ].reduce((current, command) =>
      playCommand(world, current, command).state, atWalkFinal.state);
    const atStaffFirst = playCommand(world, atStaff, 'hint');
    const atStaffSecond = playCommand(world, atStaffFirst.state, 'hint');
    expect(playCommand(world, atStaffSecond.state, 'hint').message).toBe(
      'Try going to the control room.',
    );
  });

  it('suggests comparing the service issue tag with the Duty log', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    const beforeHint = [
      ...throughFibreChainCommands,
      'go Transmitter walk',
      'take Broken watch',
      'examine Broken watch',
      'go Staff room',
      'go Control room',
      'read Transmission log',
      'go Receiving room',
      'read Duty log',
    ] as const;
    const state = replayCommands(world, beforeHint);
    const hinted = replayCommands(world, [
      ...beforeHint,
      'hint',
      'hint',
    ]);
    const final = playCommand(world, hinted, 'hint');

    expect(final.message).toBe(
      'Try comparing the service key tag with the duty log.',
    );
    const wrongComparison = replayCommands(world, [
      'read Duty log',
      'go Control room',
      'go Staff room',
      'examine Green work coat',
      'take Service key tag',
    ]);
    expect(playCommand(
      world, wrongComparison, 'compare Service key tag with Green work coat',
    ).state).toBe(wrongComparison);
    expect(playCommand(world, state, 'compare Service key tag with Duty log')
      .state.stepsDone).toContain('index-service-key');
  });

  it('suggests comparing the indexed service key to prove access', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    const atStaff = replayCommands(world, [
      ...fiveChainCommands,
      'go Receiving room',
      'go Control room',
      'go Staff room',
    ]);
    const state = {
      ...atStaff,
      stepsDone: [
        ...atStaff.stepsDone,
        'check-playback',
        'confirm-timeline',
        'prove-forgery',
        'match-fabric',
        'link-voice',
      ],
    };
    const first = playCommand(world, state, 'hint');
    const second = playCommand(world, first.state, 'hint');
    const final = playCommand(world, second.state, 'hint');

    expect(final.message).toBe(
      'Try comparing the service key tag with the indexed service key.',
    );
  });

  it('starts with an empty inventory and only gains the notebook after taking it', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const start = startPlay(world);

    expect(start.itemsHeld).toEqual([]);
    expect(start.cluesRevealed).not.toContain('duty-log-record');

    const holding = playCommand(world, start, 'take Evidence notebook').state;
    expect(holding.itemsHeld).toEqual(['evidence-notebook']);
  });

  it('lets the player read the carried notebook and discovered Duty log', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const start = startPlay(world);
    const examined = playCommand(world, start, 'examine Duty log');
    const holding = playCommand(world, start, 'take Evidence notebook').state;
    const notebookText = resolveProse(
      privateCrimeMystery.pack,
      privateCrimeMystery.pack.items.find(({ id }) => id === 'evidence-notebook')!.reading!,
    );
    const dutyLogText = resolveProse(
      privateCrimeMystery.pack,
      privateCrimeMystery.pack.clues.find(({ id }) => id === 'duty-log-record')!.text,
    );

    expect(examined.state.cluesRevealed).toContain('duty-log-record');
    expect(examined.state.itemsHeld).toEqual([]);
    const holdingDiscovered = {
      ...holding,
      cluesRevealed: examined.state.cluesRevealed,
    };
    expect(playCommand(world, holdingDiscovered, 'read Evidence notebook').message)
      .toBe(`Duty log\n${dutyLogText}`);
    expect(notebookText)
      .toContain('discovered records appear under Evidence recorded');
    expect(playCommand(world, start, 'take Evidence notebook').state.itemsHeld)
      .toContain('evidence-notebook');
    expect(playCommand(world, playCommand(world, start, 'take Evidence notebook').state,
      'read Evidence notebook').message).toBe('The evidence notebook’s pages are blank.');
    expect(playCommand(world, holdingDiscovered, 'read Duty log').message)
      .toBe(dutyLogText);
    expect(dutyLogText)
      .toContain('8:17 pm — Key 3 issued to the station producer for a mast check.');
    expect(dutyLogText)
      .toContain('Night-desk counter-sign: E. Moss. Return time: blank.');
    expect(dutyLogText.match(/8:17 pm/g)).toHaveLength(1);
    expect(dutyLogText).not.toBe(
      'The signed station staff schedule records who carried the service kit.',
    );
  });

  it('discovers and fully reads the Duty log from one direct read in fresh state', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const dutyLogText = resolveProse(
      privateCrimeMystery.pack,
      privateCrimeMystery.pack.clues.find(({ id }) => id === 'duty-log-record')!.text,
    );

    const read = playCommand(world, startPlay(world), 'read Duty log');

    expect(read.state.cluesRevealed).toContain('duty-log-record');
    expect(read.message).toBe(`Duty log\n${dutyLogText}`);
    expect(read.message)
      .toContain('8:17 pm — Key 3 issued to the station producer for a mast check.');
    expect(read.message)
      .toContain('Night-desk counter-sign: E. Moss. Return time: blank.');
    expect(read.message)
      .not.toContain('The open station staff schedule records the service key handover.');
    expect(read.message.match(/8:17 pm/g)).toHaveLength(1);
  });

  it('keeps the night desk separate from direct Duty log inspection and reading', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const start = startPlay(world);
    const lookedAtDesk = playCommand(world, start, 'look night desk');
    const readDesk = playCommand(world, start, 'read night desk');
    const lookedAtLog = playCommand(world, start, 'look Duty log');
    const readLog = playCommand(world, start, 'read Duty log');
    const readAlias = playCommand(world, start, 'read log book');

    expect(lookedAtDesk).toEqual({
      state: start,
      message: 'The Duty log is open at tonight’s handover. The ink is still damp. '
        + 'Read the Duty log to record its entry.',
    });
    expect(readDesk).toEqual({
      state: start,
      message: 'The night desk is a surface, not a document. '
        + 'The open item to read is the Duty log. Try: examine Night desk.',
      accepted: false,
    });
    expect(lookedAtLog.message).toContain('8:17 pm — Key 3');
    expect(readLog.message).toContain('8:17 pm — Key 3');
    expect(readAlias.message).toContain('8:17 pm — Key 3');
    expect(lookedAtLog.state.cluesRevealed).toContain('duty-log-record');
    expect(readLog.state.cluesRevealed).toContain('duty-log-record');
    expect(readAlias.state.cluesRevealed).toContain('duty-log-record');
  });

  it('explains why the Duty log stays at the desk while the notebook remains takeable', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const start = startPlay(world);

    const refused = playCommand(world, start, 'take Duty log');
    const taken = playCommand(world, start, 'take Evidence notebook');

    expect(refused).toEqual({
      state: start,
      message: 'The Duty log stays at the night desk, so you read it here instead of carrying it away. '
        + 'Try: examine Duty log.',
    });
    const discovered = playCommand(world, start, 'read Duty log').state;
    expect(playCommand(world, discovered, 'take Duty log')).toEqual({
      state: discovered,
      message: 'The Duty log stays at the night desk, so you read it here instead of carrying it away. '
        + 'Try: examine Duty log.',
    });
    expect(taken.state.itemsHeld).toEqual(['evidence-notebook']);
    expect(taken.message).toBe('You take the evidence notebook.');
  });

  it('withholds the Coat label name until the Character has been discovered', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const start = startPlay(world);
    const atStaffRoom = {
      ...start,
      placeId: 'staff-room',
      placesVisited: ['reception', 'staff-room'],
      cluesRevealed: [],
    };

    const hidden = playCommand(
      world,
      playCommand(world, atStaffRoom, 'take Green work coat').state,
      'examine Green work coat',
    );
    const discovered = playCommand(world, playCommand(world, {
      ...atStaffRoom,
      placesVisited: ['reception', 'control-room', 'staff-room'],
    }, 'take Green work coat').state, 'examine Green work coat');

    expect(hidden.message).toContain(
      'Coat B12 issue label: issued to someone at 6:30 pm; role: producer.',
    );
    expect(hidden.message).not.toContain('Nia Bell');
    expect(discovered.message).toContain(
      'Coat B12 issue label: issued to Nia Bell at 6:30 pm; role: producer.',
    );
  });

  it('renders mixed Prose when an item or Clue is read directly', () => {
    const pack = {
      ...privateCrimeMystery.pack,
      items: privateCrimeMystery.pack.items.map((item) => item.id === 'evidence-notebook'
        ? {
          ...item,
          reading: ['The first page is assigned to ', {
            kind: 'character',
            id: 'nia-bell',
          } as const, '.'],
        }
        : item),
      clues: privateCrimeMystery.pack.clues.map((clue) => clue.id === 'coat-label-record'
        ? {
          ...clue,
          text: ['The stitched coat label names ', {
            kind: 'character',
            id: 'nia-bell',
          } as const, '.'],
        }
        : clue),
    } satisfies ContentPack;
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(pack, privateCrimeMystery.world),
    };
    const start = {
      ...startPlay(world),
      itemsHeld: ['evidence-notebook'],
      cluesRevealed: ['coat-label-record'],
    };

    expect(playCommand(world, start, 'read Evidence notebook').message)
      .toBe('Coat label\nThe stitched coat label names someone.');
    expect(playCommand(world, start, 'read Coat label').message)
      .toBe('The stitched coat label names someone.');
  });

  it('selects the authored ending from replayed progress', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
      choiceNames: privateCrimeMystery.decisionChoices.map(
        ({ stepId, label, response }) => ({
          id: stepId,
          name: label,
          response,
        }),
      ),
    };
    const commands = winningRoute(world);
    const replayed = replayCommands(world, commands);

    expect(resolveProse(
      privateCrimeMystery.pack,
      matchingEnding(
        privateCrimeMystery.pack,
        privateCrimeMystery.plot,
        replayed,
      )!.text,
    )).toBe(resolveProse(
      privateCrimeMystery.pack,
      privateCrimeMystery.pack.endings
        .find(({ id }) => id === 'case-closed')!.text,
    ));
    const article = resolveProse(
      privateCrimeMystery.pack,
      matchingEnding(
        privateCrimeMystery.pack,
        privateCrimeMystery.plot,
        replayed,
      )!.text,
    );
    expect(article).toContain('THE NORTH COAST CHRONICLE');
    expect(article).toContain('DETECTIVE BREAKS LAST BROADCAST CASE');
    expect(article).toContain('Elias Rook died before the final speech went to air');
    expect(article).toContain('Nia Bell killed Elias');
    expect(article).toContain('Careful checking and excellent stationery');
  }, 60_000);

  it('has deterministic private identity and spoiler-safe story-card metadata', () => {
    expect(privateCrimeMystery.id).toMatch(/^story-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(privateCrimeMystery.metadata).toEqual({
      title: expect.any(String),
      description: expect.any(String),
      genre: 'Crime mystery',
      qualitativeLength: 'Standard',
    });
    expect(privateCrimeMystery.metadata.title.trim()).not.toBe('');
    expect(privateCrimeMystery.metadata.description.trim()).not.toBe('');
    expect(privateCrimeMystery.metadata.description).toMatch(/remote radio station/i);
    expect(privateCrimeMystery.metadata.description)
      .not.toMatch(/Nia Bell|service key|diverted/i);
    expect(Object.keys(privateCrimeMystery.metadata)).toEqual([
      'title',
      'description',
      'genre',
      'qualitativeLength',
    ]);
    const cardDescription = privateCrimeMystery.metadata.description.toLocaleLowerCase();
    for (const { name } of privateCrimeMystery.pack.characters) {
      expect(cardDescription).not.toContain(name.toLocaleLowerCase());
    }
  });

  it('rejects evidence responses for pack-only evidence the player cannot present', () => {
    const [character, ...rest] = privateCrimeMystery.pack.characters;
    const invalid = {
      ...privateCrimeMystery,
      pack: {
        ...privateCrimeMystery.pack,
        items: [
          ...privateCrimeMystery.pack.items,
          { id: 'pack-only-ledger', name: 'Pack-only ledger', description: [] },
        ],
        characters: [{
          ...character,
          evidenceResponses: [{
            evidenceKind: 'item' as const,
            evidenceId: 'pack-only-ledger',
            response: 'A useful reply.',
          }],
        }, ...rest],
      },
    };

    expect(() => validateAuthoredAdventure(invalid))
      .toThrow(/needs known evidence and player-facing text/);
  }, 30_000);

  it('requires an authored fallback for evidence shown to a Character', () => {
    const [character, ...rest] = privateCrimeMystery.pack.characters;
    const invalid = {
      ...privateCrimeMystery,
      pack: {
        ...privateCrimeMystery.pack,
        characters: [{ ...character, evidenceFallback: '' }, ...rest],
      },
    };

    expect(() => validateAuthoredAdventure(invalid))
      .toThrow(/needs an authored reply for other evidence/);
  }, 30_000);

  it('has a complete, reachable and causally proved Adventure', () => {
    expect(() => validateAuthoredAdventure(privateCrimeMystery)).not.toThrow();
    const result = checkWinnability(privateCrimeMystery.world);
    expect(result).toMatchObject({ winnable: true });
    expect(result).toMatchObject({ canGetStuck: false });
    expect(result).not.toHaveProperty('tooLarge');
    if (!('tooLarge' in result)) {
      expect(result.unreachableStepIds).not.toContain('prepare-source-rubbing');
      expect(result.unreachableStepIds).not.toContain('trace-playback-source');
    }
  }, 20_000);

  it('rejects an ordinary choice that can block the Objective', () => {
    const invalid = {
      ...privateCrimeMystery,
      world: {
        ...privateCrimeMystery.world,
        solution: {
          ...privateCrimeMystery.world.solution,
          steps: privateCrimeMystery.world.solution.steps.map((step) =>
            step.id === 'accuse-nia-bell'
              ? {
                ...step,
                conditions: { ...step.conditions, stepsDone: ['hear-nia-first'] },
              }
              : step),
        },
      },
    };

    expect(checkWinnability(invalid.world)).toMatchObject({
      winnable: true,
      canGetStuck: true,
    });
    expect(() => validateAuthoredAdventure(invalid))
      .toThrow(/ordinary action.*Blocked state/i);
  }, 30_000);

  it('requires exactly five Item chains in one dependency sequence', () => {
    const chainStepIds = [
      'trace-playback-source',
      'play-voice-note',
      'seal-rail-fibre',
      'index-service-key',
      'overlay-account-forms',
    ] as const;
    const dependencies = privateCrimeMystery.plot.dependencies;
    const steps = new Map(privateCrimeMystery.world.solution.steps.map(
      (step) => [step.id, step],
    ));

    expect(chainStepIds.filter((id) => dependencies[id] !== undefined))
      .toEqual(chainStepIds);
    expect(privateCrimeMystery.world.solution.steps
      .filter(({ itemChain }) => itemChain)
      .map(({ id }) => id))
      .toEqual(chainStepIds);
    expect(chainStepIds.map((id) => dependencies[id])).toEqual([
      ['prepare-source-rubbing'],
      ['trace-playback-source'],
      ['play-voice-note'],
      ['seal-rail-fibre'],
      ['index-service-key'],
    ]);
    for (const stepId of chainStepIds) {
      expect(steps.get(stepId)?.useItemId ?? steps.get(stepId)?.conditions.itemsHeld?.[0])
        .toBeDefined();
      expect(steps.get(stepId)?.effects.some(({ kind }) =>
        kind === 'reveal-clue')).toBe(true);
    }
    expect(Object.keys(dependencies).filter((id) =>
      !steps.get(id)?.conditions.itemsHeld?.length
      && !steps.get(id)?.useItemId
      && chainStepIds.includes(id as (typeof chainStepIds)[number])))
      .toEqual([]);
  });

  it('plays all five Item chains through normal typed commands', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    const afterSource = replayCommands(world, sourceRubbingCommands);
    const blockedVoice = playCommand(
      world,
      replayCommands(world, ['go Tape archive', 'take Recorded voice note']),
      'use Recorded voice note on Listening machine',
    );
    expect(blockedVoice.state.stepsDone).not.toContain('play-voice-note');
    expect(blockedVoice.message).toMatch(/console first/i);

    const beforeIndexCommands = [
      ...sourceRubbingCommands,
      'go Receiving room',
      'go Tape archive',
      'take Recorded voice note',
      'use Recorded voice note on Listening machine',
      'go Receiving room',
      'go Control room',
      'go Staff room',
      'take Laundry fibre envelope',
      'take Service key tag',
      'go Transmitter walk',
      'take Green thread',
      'go Staff room',
      'use Green thread on Laundry fibre envelope',
      'go Control room',
      'go Receiving room',
      'read Duty log',
    ] as const;
    const atDutyLog = replayCommands(world, beforeIndexCommands.slice(0, -1));
    const examinedDutyLog = playCommand(
      world, atDutyLog, beforeIndexCommands.at(-1)!,
    );
    expect(examinedDutyLog.message).toContain('Duty log');
    const beforeIndex = examinedDutyLog.state;
    expect(beforeIndex.itemsHeld).toContain('service-key-tag');
    expect(beforeIndex.cluesRevealed).toEqual(expect.arrayContaining([
      'duty-log-record',
      'sealed-rail-fibre',
    ]));
    expect(beforeIndex.stepsDone).toContain('seal-rail-fibre');
    const indexed = playCommand(
      world, beforeIndex, 'compare Service key tag with Duty log',
    );
    expect(indexed.message).toContain('the indexed service key as evidence');
    const beforeOverlay = replayCommands(world, [
      ...beforeIndexCommands,
      'compare Service key tag with Duty log',
      'go Station office',
      'take Royalty sheet',
      'take Original approval copy',
      'read Original approval copy',
    ]);
    const overlaid = playCommand(
      world, beforeOverlay, 'compare Royalty sheet with Original approval copy',
    );
    expect(overlaid.message).toContain('the approval overlay as evidence');
    const state = overlaid.state;

    expect(state.stepsDone).toEqual(expect.arrayContaining([
      'trace-playback-source',
      'play-voice-note',
      'seal-rail-fibre',
      'index-service-key',
      'overlay-account-forms',
    ]));
    expect(state.cluesRevealed).toEqual(expect.arrayContaining([
      'maintenance-source-record',
      'voice-print',
      'sealed-rail-fibre',
      'indexed-service-key',
      'approval-overlay',
    ]));
    expect(replayCommands(world, [
      ...beforeIndexCommands,
      'compare Service key tag with Duty log',
      'go Station office',
      'take Royalty sheet',
      'take Original approval copy',
      'read Original approval copy',
      'compare Royalty sheet with Original approval copy',
      'undo',
    ])).toEqual(replayCommands(world, [
      ...beforeIndexCommands,
      'compare Service key tag with Duty log',
      'go Station office',
      'take Royalty sheet',
      'take Original approval copy',
      'read Original approval copy',
    ]));
    expect(afterSource.stepsDone).toContain('trace-playback-source');
  });

  it('spreads plausible suspicion across all five Characters without an early sole culprit', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
      choiceNames: privateCrimeMystery.decisionChoices.map(
        ({ stepId, label, response }) => ({
          id: stepId,
          name: label,
          response,
        }),
      ),
    };
    const run = (
      state: ReturnType<typeof startPlay>,
      commands: readonly string[],
    ) => commands.reduce(
      (current, command) => playCommand(world, current, command).state,
      state,
    );
    const replyFor = (
      state: ReturnType<typeof startPlay>,
      characterId: string,
      topicId: string,
    ) => {
      const topic = privateCrimeMystery.pack.characters
        .find(({ id }) => id === characterId)!
        .conversations!
        .find(({ id }) => id === topicId)!;
      return resolveProse(privateCrimeMystery.pack, proseForState(
        topic.response,
        topic.responseVariants,
        privateCrimeMystery.pack,
        state,
      ));
    };

    const source = playCommand(
      world,
      run(startPlay(world), sourceRubbingCommands.slice(0, -1)),
      sourceRubbingCommands.at(-1)!,
    );
    const nia = playCommand(
      world,
      source.state,
      'talk to Nia Bell about What happened at tonight’s handover?',
    );
    const voice = playCommand(
      world,
      run(nia.state, [
        'go Receiving room',
        'go Tape archive',
        'take Recorded voice note',
      ]),
      'use Recorded voice note on Listening machine',
    );
    const mara = playCommand(
      world,
      voice.state,
      'talk to Mara Fen about What had Elias planned to announce?',
    );
    const letter = playCommand(world, mara.state, 'read Solicitor’s letter');
    expect(letter.message).not.toContain('Nia Bell');
    expect(letter.message).toMatch(/linked the final recording.*altered account/i);
    expect(letter.message).not.toContain('service route');
    const atWalk = run(mara.state, [
      'go Receiving room',
      'go Control room',
      'go Staff room',
      'take Laundry fibre envelope',
      'take Service key tag',
      'go Transmitter walk',
      'take Green thread',
    ]);
    const ivo = playCommand(
      world,
      atWalk,
      'talk to Ivo Hart about What happened to the broken railing?',
    );
    const fibre = playCommand(
      world,
      run(ivo.state, ['go Staff room']),
      'use Green thread on Laundry fibre envelope',
    );
    const edie = playCommand(
      world,
      fibre.state,
      'talk to Edie Moss about Who took the service key?',
    );
    const key = playCommand(
      world,
      run(edie.state, ['go Control room', 'go Receiving room', 'read Duty log']),
      'compare Service key tag with Duty log',
    );
    const accountReady = run(key.state, [
      'go Station office',
      'take Royalty sheet',
      'take Original approval copy',
      'examine Original approval copy',
    ]);
    const accounts = playCommand(
      world,
      accountReady,
      'compare Royalty sheet with Original approval copy',
    );
    const owen = playCommand(
      world,
      accounts.state,
      'talk to Owen Reed about What happened to the missing money?',
    );
    const chainMessages = [
      playCommand(world, source.state, 'read Maintenance source tag').message,
      playCommand(world, voice.state, 'read The final recording').message,
      playCommand(world, fibre.state, 'read Preserved rail fibre').message,
      playCommand(world, key.state, 'read Indexed service key').message,
      playCommand(world, accounts.state, 'read Approval overlay').message,
    ];

    expect(chainMessages[0]).toMatch(/producer and the engineer/);
    expect(chainMessages[1]).toMatch(/Mara Fen had control of the warning copy/);
    expect(chainMessages[2]).toMatch(/wearer and the caretaker/);
    expect(chainMessages[3]).toMatch(/Nia Bell and Edie Moss/);
    expect(chainMessages[4]).toMatch(/Owen Reed changed the destination.*producer/);
    for (const message of chainMessages) {
      expect(message).not.toMatch(/killed Elias|sole culprit|proved guilt|responsible Character/i);
    }
    expect([
      replyFor(nia.state, 'nia-bell', 'nia-hand-over'),
      replyFor(mara.state, 'mara-fen', 'mara-threat'),
      replyFor(ivo.state, 'ivo-hart', 'ivo-rail'),
      replyFor(edie.state, 'edie-moss', 'edie-key'),
      replyFor(owen.state, 'owen-reed', 'owen-accounts'),
    ]).toEqual([
      expect.stringContaining('I queued the final reel from the console'),
      expect.stringContaining('I kept the only warning copy'),
      expect.stringContaining('I knew the bolts were loose because I reported them'),
      expect.stringContaining('I countersigned key 3 for Nia'),
      expect.stringContaining('I changed the payment destination'),
    ]);

    const proved = replayCommands(world, privateStoryWinningCommands);
    const article = resolveProse(
      privateCrimeMystery.pack,
      matchingEnding(privateCrimeMystery.pack, privateCrimeMystery.plot, proved)!.text,
    );
    expect(article).toContain('Nia Bell killed Elias');
    for (const name of ['Mara Fen', 'Ivo Hart', 'Edie Moss', 'Owen Reed']) {
      expect(article).not.toContain(name);
    }
    expect(replayCommands(world, privateStoryWinningCommands)).toStrictEqual(proved);
  }, 60_000);

  it('gives every critical deduction a reachable corroborating evidence route', () => {
    const endingConditions = privateCrimeMystery.plot.endingIds.flatMap((endingId) => {
      const ending = privateCrimeMystery.pack.endings.find(({ id }) => id === endingId);
      return ending ? [ending.conditions] : [];
    });
    const result = checkWinnability(privateCrimeMystery.world, endingConditions);
    expect(result).not.toHaveProperty('tooLarge');
    expect(result.winnable).toBe(true);
    if ('tooLarge' in result) return;

    const unreachable = new Set(result.unreachableStepIds);
    expect(privateCrimeMystery.evidenceRoutes.map(({ factId }) => factId))
      .toEqual(privateCrimeMystery.proof.facts.map(({ id }) => id));
    for (const { sourceStepId, corroboratingStepId } of privateCrimeMystery.evidenceRoutes) {
      expect(sourceStepId).not.toBe(corroboratingStepId);
      expect(unreachable.has(sourceStepId)).toBe(false);
      expect(unreachable.has(corroboratingStepId), corroboratingStepId).toBe(false);
      const source = privateCrimeMystery.world.solution.steps
        .find(({ id }) => id === sourceStepId)!;
      const corroborating = privateCrimeMystery.world.solution.steps
        .find(({ id }) => id === corroboratingStepId)!;
      expect(corroborating.conditions.stepsDone ?? []).not.toContain(sourceStepId);
      expect((corroborating.conditions.itemsHeld ?? []).some((id) =>
        source.conditions.itemsHeld?.includes(id))).toBe(false);
    }
  }, 20_000);

  it('rejects an automatic or goal-incompatible alternate proof route', () => {
    const automatic = {
      ...privateCrimeMystery,
      world: {
        ...privateCrimeMystery.world,
        solution: {
          ...privateCrimeMystery.world.solution,
          steps: privateCrimeMystery.world.solution.steps.map((step) =>
            step.id === 'confirm-console'
              ? { ...step, conditions: { itemsHeld: [], cluesRevealed: [] } }
              : step),
        },
      },
    };
    expect(() => validateAuthoredAdventure(automatic)).toThrow(/automatic alternate/);

    const incompatible = {
      ...privateCrimeMystery,
      world: {
        ...privateCrimeMystery.world,
        solution: {
          ...privateCrimeMystery.world.solution,
          goal: {
            ...privateCrimeMystery.world.solution.goal,
            conditions: {
              ...privateCrimeMystery.world.solution.goal.conditions,
              oneOfStepsDone: privateCrimeMystery.world.solution.goal.conditions
                .oneOfStepsDone?.map((group) =>
                  group.includes('check-playback')
                    ? group.filter((stepId) => stepId !== 'confirm-console')
                    : group),
            },
          },
        },
      },
    };
    expect(() => validateAuthoredAdventure(incompatible)).toThrow(/interchangeable in the goal/);
  }, 40_000);

  it('ends an under-proof responsible Accusation at a recoverable checkpoint', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts.map(
        ({ id, claim, sourceStepId, alternateStepIds }) => ({
          id,
          claim,
          sourceStepId,
          ...(alternateStepIds ? { alternateStepIds } : {}),
        }),
      ),
      choiceNames: privateCrimeMystery.decisionChoices.map(({ stepId, label, response }) => ({
        id: stepId,
        name: label,
        response,
      })),
    };
    let state = startPlay(world);
    state = playCommand(world, state, 'go Station office').state;
    state = playCommand(world, state, 'go Interview room').state;
    const failed = playCommand(
      world,
      state,
      'choose Accuse Nia Bell, the producer',
    );
    expect(failed.state.goalReached).toBe(false);
    expect(failed.state.failureReached).toBe(true);
    expect(failed.state.recoveryPoints).toHaveLength(1);
    expect(failed.message).toContain('This choice ends this path');
    expect(replayCommands(world, [
      'go Station office',
      'go Interview room',
      'choose Accuse Nia Bell, the producer',
    ])).toStrictEqual(failed.state);
    expect(matchingEnding(
      privateCrimeMystery.pack,
      privateCrimeMystery.plot,
      failed.state,
    )?.id).toBe('nia-accusation-unsupported');
    expect(playCommand(world, failed.state, 'restore').state)
      .toMatchObject({ placeId: state.placeId, failureReached: false });
  }, 60_000);

  it('ends a wrong accusation with a recoverable failure', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
      choiceNames: privateCrimeMystery.decisionChoices.map(
        ({ stepId, label, response }) => ({
          id: stepId,
          name: label,
          response,
        }),
      ),
    };
    const route = winningRoute(world);
    const ready = replayCommands(world, route.slice(0, -1));
    const failed = playCommand(world, ready, 'choose Accuse Mara Fen, the journalist');

    expect(failed.state.failureReached).toBe(true);
    expect(failed.state.recoveryPoints).toHaveLength(1);
    expect(failed.state.recoveryPoints.at(-1)?.label)
      .toBe('Accuse Mara Fen, the journalist');
    expect(failed.message).toContain('You file the accusation against Mara Fen');
    expect(failed.message).toContain('replacement investigator reopens the case');
    expect(matchingEnding(
      privateCrimeMystery.pack,
      privateCrimeMystery.plot,
      failed.state,
    )?.id).toBe('wrong-accusation');
    const article = privateCrimeMystery.pack.endings
      .find(({ id }) => id === 'wrong-accusation')!
      .text.join('');
    expect(article).toContain('showed what Mara Fen could access, not what she did');
    expect(article).not.toContain('The final speech was prerecorded');
    expect(article).not.toContain('The victim died before it went to air');
    expect(article).not.toContain('The station payment trail had been altered');
    expect(article).not.toContain('reached the mast unseen');
    expect(article).not.toContain('A frozen archive reel');
    expect(article).toContain('Reconsidered claims');
    expect(article).toContain('The new review did not publish a replacement conclusion');
    expect(article).not.toContain('Nia Bell');
    const restored = playCommand(world, failed.state, 'restore').state;
    expect(restored.failureReached).toBe(false);
    expect(playCommand(world, restored, route.at(-1)!).state.goalReached)
      .toBe(true);
  }, 60_000);

  it.each([
    [
      'Hear my account first',
      'hear-nia-first',
      'nia-records-first',
      '“You can check every word against the records,” Nia says. “I will give you the full sequence now, while it is still fresh.”',
      'The account Nia gave at the console has been written in a separate folder. This is now a place to test each account against the evidence.',
      '“You have heard Nia’s account,” Mara says. “Now set it beside the recording Elias kept for the solicitor. He was ready to name one person on the station.”',
    ],
    [
      'Check the station records first',
      'keep-nia-records-first',
      'nia-heard-first',
      '“Then start with the handover log,” Nia says. “I do not want my version standing where the station’s records should be.”',
      'The station records lie beside the five written statements, ready to check each account against the paper trail.',
      '“Keep the order intact,” Mara says. “Elias’s recording and the station records should be tested together before anyone’s account sets the conclusion.”',
    ],
  ])('keeps the %s choice deterministic and changes later story prose', (
    topicLabel,
    selectedStepId,
    closedTopicId,
    expectedDialogue,
    expectedScene,
    expectedConversation,
  ) => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    let state = playCommand(world, startPlay(world), 'go Control room').state;

    expect(availableConversationTopics(world, state, 'nia-bell').map(({ label }) => label))
      .toEqual(expect.arrayContaining([
        'Hear my account first',
        'Check the station records first',
      ]));
    const chosen = playCommand(world, state, `talk to Nia Bell about ${topicLabel}`);
    state = chosen.state;

    expect(state.stepsDone).toContain(selectedStepId);
    const selectedTopic = privateCrimeMystery.pack.characters
      .find(({ id }) => id === 'nia-bell')!
      .conversations!.find(({ label }) => label === topicLabel)!;
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      selectedTopic.response,
      selectedTopic.responseVariants,
      privateCrimeMystery.pack,
      state,
    ))).toBe(expectedDialogue);
    expect(availableConversationTopics(world, state, 'nia-bell').map(({ id }) => id))
      .not.toContain(closedTopicId);
    const interviewRoom = privateCrimeMystery.pack.places.find(
      ({ id }) => id === 'interview-room',
    )!;
    const laterScene = (interviewRoom.descriptionVariants ?? []).find(({ conditions }) =>
      conditions.stepsDone?.includes(selectedStepId));
    const laterConversation = privateCrimeMystery.pack.characters
      .find(({ id }) => id === 'mara-fen')!
      .conversations!.find(({ id }) => id === 'mara-threat')!
      .responseVariants?.find(({ conditions }) =>
        conditions.stepsDone?.includes(selectedStepId));
    expect(laterScene).toBeDefined();
    expect(laterConversation).toBeDefined();
    if (!laterScene || !laterConversation) {
      throw new Error('The selected choice needs later scene and Conversation prose.');
    }

    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      interviewRoom.description,
      interviewRoom.descriptionVariants,
      privateCrimeMystery.pack,
      state,
    ))).toBe(expectedScene);
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      privateCrimeMystery.pack.characters
        .find(({ id }) => id === 'mara-fen')!
        .conversations!.find(({ id }) => id === 'mara-threat')!.response,
      privateCrimeMystery.pack.characters
        .find(({ id }) => id === 'mara-fen')!
        .conversations!.find(({ id }) => id === 'mara-threat')!.responseVariants,
      privateCrimeMystery.pack,
      state,
    ))).toBe(expectedConversation);
    expect(matchesStoryConditions(
      privateCrimeMystery.pack,
      laterScene.conditions,
      state,
    )).toBe(true);
    expect(matchesStoryConditions(
      privateCrimeMystery.pack,
      laterConversation.conditions,
      state,
    )).toBe(true);
    expect(playCommand(world, state, 'undo').state.stepsDone).not.toContain(selectedStepId);
    const replayed = replayCommands(world, [
      'go Control room',
      `talk to Nia Bell about ${topicLabel}`,
    ]);
    expect(replayed).toMatchObject({
      stepsDone: expect.arrayContaining([selectedStepId]),
      turns: 2,
    });
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      interviewRoom.description,
      interviewRoom.descriptionVariants,
      privateCrimeMystery.pack,
      replayed,
    ))).toBe(expectedScene);
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      selectedTopic.response,
      selectedTopic.responseVariants,
      privateCrimeMystery.pack,
      replayed,
    ))).toBe(expectedDialogue);
  });

  it.each([
    [
      'Let Nia hear the complete case',
      'give-nia-final-voice',
      'case-closed-heard',
      '“Put the full account in front of her,” Owen says. “She should hear every proved part and answer it without the gaps being filled in for her.”',
    ],
    [
      'Keep the final account formal',
      'keep-final-account-formal',
      'case-closed-formal',
      '“Give Nia the written account and let the record speak,” Owen says. “That keeps the conclusion clear without making a spectacle of it.”',
    ],
  ])('keeps %s in the same replayable Ending proof', (
    topicLabel,
    selectedStepId,
    endingId,
    expectedDialogue,
  ) => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    let state = playCommand(world, startPlay(world), 'go Station office').state;

    expect(availableConversationTopics(world, state, 'owen-reed').map(({ label }) => label))
      .not.toEqual(expect.arrayContaining([
        'Let Nia hear the complete case',
        'Keep the final account formal',
      ]));
    state = playCommand(world, state, 'go Receiving room').state;
    state = playCommand(world, state, 'take Evidence notebook').state;
    state = playCommand(world, state, 'go Control room').state;
    state = playCommand(world, state, 'talk to Nia Bell about Hear Nia’s account first').state;
    const proofCommands = [
      ...privateStoryWinningCommands.slice(4, -1),
      'go Station office',
    ];
    state = replayCommands(world, [
      ...privateStoryWinningCommands.slice(0, 4),
      ...proofCommands,
    ]);

    expect(availableConversationTopics(world, state, 'owen-reed').map(({ label }) => label))
      .toEqual(expect.arrayContaining([
        'Let Nia hear the complete case',
        'Keep the final account formal',
      ]));
    const selected = playCommand(
      world,
      state,
      `talk to Owen Reed about ${topicLabel}`,
    );
    state = selected.state;
    expect(state.stepsDone).toContain(selectedStepId);
    const selectedTopic = privateCrimeMystery.pack.characters
      .find(({ id }) => id === 'owen-reed')!
      .conversations!.find(({ label }) => label === topicLabel)!;
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      selectedTopic.response,
      selectedTopic.responseVariants,
      privateCrimeMystery.pack,
      state,
    ))).toBe(expectedDialogue);

    const endingRoute = [
      'go to Interview room',
      'choose choice 1',
    ] as const;
    const ending = endingRoute.reduce(
      (current, command) => playCommand(world, current, command).state,
      state,
    );
    expect(matchingEnding(
      privateCrimeMystery.pack,
      privateCrimeMystery.plot,
      ending,
    )?.id).toBe(endingId);
    expect(state.recoveryPoints).toHaveLength(1);
    expect(playCommand(world, state, 'restore').state.stepsDone)
      .not.toContain(selectedStepId);
    const replayed = replayCommands(world, [
      ...privateStoryWinningCommands.slice(0, 4),
      ...proofCommands,
      `talk to Owen Reed about ${topicLabel}`,
    ]);
    expect(replayed.stepsDone).toContain(selectedStepId);
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      selectedTopic.response,
      selectedTopic.responseVariants,
      privateCrimeMystery.pack,
      replayed,
    ))).toBe(expectedDialogue);
  }, 60_000);

  it('can prove the case using only the corroborating evidence routes', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts.map(
        ({ id, claim, sourceStepId, alternateStepIds }) => ({
          id,
          claim,
          sourceStepId,
          ...(alternateStepIds ? { alternateStepIds } : {}),
        }),
      ),
      choiceNames: privateCrimeMystery.decisionChoices.map(({ stepId, label, response }) => ({
        id: stepId,
        name: label,
        response,
      })),
    };
    const final = corroboratingRouteCommands.reduce(
      (state, command) => playCommand(world, state, command).state,
      startPlay(world),
    );

    const unproved = privateCrimeMystery.proof.facts.filter(
      ({ sourceStepId, alternateStepIds }) =>
        ![sourceStepId, ...alternateStepIds ?? []]
          .some((stepId) => final.stepsDone.includes(stepId)),
    );
    expect(unproved.map(({ id }) => id)).toEqual([]);
    expect(final.goalReached).toBe(true);
    for (const { sourceStepId } of privateCrimeMystery.evidenceRoutes) {
      expect(final.stepsDone).not.toContain(sourceStepId);
    }
    for (const { corroboratingStepId } of privateCrimeMystery.evidenceRoutes) {
      expect(final.stepsDone).toContain(corroboratingStepId);
    }
    expect(matchingEnding(
      privateCrimeMystery.pack,
      privateCrimeMystery.plot,
      final,
    )?.id).toBe('case-closed');
  });

  it('does not let the clock-only corroborating route prove when Elias died', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
      choiceNames: privateCrimeMystery.decisionChoices.map(
        ({ stepId, label, response }) => ({
          id: stepId, name: label, response,
        }),
      ),
    };
    const commands = corroboratingRouteCommands.filter(
      (command) => !['take Broken watch', 'examine Broken watch'].includes(command),
    );
    const final = commands.reduce(
      (state, command) => playCommand(world, state, command).state,
      startPlay(world),
    );

    expect(final.stepsDone).not.toContain('confirm-clock');
    expect(final.goalReached).toBe(false);
    expect(final.failureReached).toBe(true);
    expect(matchingEnding(
      privateCrimeMystery.pack,
      privateCrimeMystery.plot,
      final,
    )?.id).toBe('nia-accusation-unsupported');
  });

  it('keeps each final hint executable along the authored primary and corroborating routes', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
      choiceNames: privateCrimeMystery.decisionChoices.map(
        ({ stepId, label, response }) => ({
          id: stepId, name: label, response,
        }),
      ),
    };
    const checkRoute = (route: readonly string[]) => {
      let state = startPlay(world);
      for (const command of route) {
        if (state.goalReached) return;
        let hinted = state;
        let finalHint = '';
        for (let stage = 0; stage < 3; stage += 1) {
          const turn = playCommand(world, hinted, 'hint');
          hinted = turn.state;
          finalHint = turn.message;
        }
        const suggestion = commandForHint(finalHint);
        expect(suggestion, finalHint).toBeDefined();
        if (suggestion === 'look') continue;
        if (suggestion) {
          const turn = playCommand(world, hinted, suggestion);
          expect(turn.accepted, `${finalHint} -> ${suggestion}`).not.toBe(false);
          expect(turn.message).not.toContain('not one you have discovered');
          expect(turn.message).not.toContain('Nothing happens');
          expect([
            turn.state.placeId,
            ...turn.state.itemsHeld,
            ...turn.state.cluesRevealed,
            ...turn.state.stepsDone,
          ], `${finalHint} -> ${suggestion}`).not.toEqual([
            hinted.placeId,
            ...hinted.itemsHeld,
            ...hinted.cluesRevealed,
            ...hinted.stepsDone,
          ]);
        }
        state = playCommand(world, state, command).state;
      }
    };

    checkRoute(winningRoute(world));
    checkRoute(corroboratingRouteCommands);
  }, 120_000);

  it('does not complete corroborating routes by travel alone', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const commands = [
      'go Control room',
      'go Staff room',
      'go Transmitter walk',
      'go Interview room',
      'go Station office',
      'go Receiving room',
      'go Tape archive',
    ];
    const final = commands.reduce(
      (state, command) => playCommand(world, state, command).state,
      startPlay(world),
    );

    for (const { corroboratingStepId } of privateCrimeMystery.evidenceRoutes) {
      expect(final.stepsDone).not.toContain(corroboratingStepId);
    }
    expect(final.goalReached).toBe(false);
  });

  it('points a hint at a ready alternate evidence route', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    let state = startPlay(world);
    state = playCommand(world, state, 'take Evidence notebook').state;
    state = playCommand(world, state, 'go Control room').state;
    state = playCommand(world, state, 'hint').state;
    const hint = playCommand(world, state, 'hint');

    expect(hint.message).toMatch(/transmission log/i);
  });
});
