// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  createNewAdventureSettings,
  encodeShareWord,
  parseShareWord,
  type RandomValueSource,
} from './adventure-settings';
import { createAdventureLink } from './share-links';
import { puzzleCompletions, resolveProse, storyView } from './content/story';
import { playCommand, replayCommands, startPlay } from './engine/play';
import { renderPlayScreen } from './play-screen';
import { createSave, exportSaveFile, importSaveFile } from './saves';
import { worldNamesFrom } from './content/world-names';
import { findWinningCommands } from './solution';
import { checkWinnability } from './winnability';
import {
  fixedSettingsMatching,
  selectFixedAdventure,
  validateFixedAdventure,
} from './fixed-adventures';

const fixedSource: RandomValueSource = {
  getRandomValues(array) {
    array[0] = 0;
    return array;
  },
};

function expectReadableRenderedCopy(target: HTMLElement): void {
  expect(target.textContent).not.toMatch(
    /\b(?:an?|the) item\b|\bits an item\b|\b(?:an?|the) something\b|\bits something\b|\bsome evidence\b|\bsomewhere (?:hook|bay|stand)\b/i,
  );
}

const alteredShortCommands = [
  'talk to Mina Wren about Hear Clara out',
  'go Pantry office',
  'talk to Clara Cobb about Let Clara explain',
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

const alteredShortLegacyCommands = [
  'go Pantry office',
  'take Official pantry tally',
  'use Official pantry tally',
  'go Bee yard',
  'take Dispatch note',
  'use Dispatch note',
  'go School kitchen',
  'take Transfer slip',
  'use Transfer slip',
  'go Print shop',
  'take Carbon correction copy',
  'go Orchard path',
  'go Honey store',
  'go Record desk',
  'use Carbon correction copy',
] as const;

const alteredMediumCommands = [
  'take Evidence folio',
  'go Pantry office',
  'use Evidence folio',
  'go Bee yard',
  'use Evidence folio',
  'go Weighing room',
  'use Evidence folio',
  'go School gate',
  'go School kitchen',
  'use Evidence folio',
  'go School pantry',
  'use Evidence folio',
  'go Cart shed',
  'use Evidence folio',
  'go Market lane',
  'go Print shop',
  'use Evidence folio',
  'go Cobb study',
  'go Bridge path',
  'go Honey store',
  'go Council room',
  'go Ledger cabinet',
  'go Record desk',
  'use Evidence folio',
] as const;

const alteredLongCommands = [
  'take Evidence folio',
  'go Pantry office',
  'use Evidence folio',
  'go Bee yard',
  'use Evidence folio',
  'go Weighing room',
  'use Evidence folio',
  'go Seal station',
  'use Evidence folio',
  'go School gate',
  'go School kitchen',
  'use Evidence folio',
  'go School pantry',
  'use Evidence folio',
  'go Cooking classroom',
  'use Evidence folio',
  'go Cart shed',
  'use Evidence folio',
  'go Wheel track',
  'use Evidence folio',
  'go Market lane',
  'go Honey stall',
  'use Evidence folio',
  'go Print shop',
  'use Evidence folio',
  'go Press room',
  'go Clerk passage',
  'go Cobb study',
  'go Bridge path',
  'go Honey store',
  'go Rose garden',
  'go Council room',
  'go Archive room',
  'go Ledger cabinet',
  'go Record desk',
  'use Evidence folio',
] as const;

function withBorrowedHoneyChoices(
  commands: readonly string[],
  early: 'Hear Clara out' | 'Keep to the records',
  handling: 'Ask for Nell’s full account' | 'Keep Nell to the record facts',
  treatment: 'Give Clara room to put it right' | 'Keep the correction formal',
): readonly string[] {
  const result = [
    `talk to Mina Wren about ${early}`,
    ...commands,
  ];
  const schoolIndex = result.indexOf('go School kitchen');
  const schoolUseIndex = result.indexOf('use Evidence folio', schoolIndex);
  result.splice(
    schoolUseIndex + 1,
    0,
    `talk to Nell Mallow about ${handling}`,
  );
  const studyIndex = result.indexOf('go Cobb study');
  const accountTopic = result.includes('go Seal station')
    ? 'The changed tally'
    : 'The balanced page';
  result.splice(
    studyIndex + 1,
    0,
    `talk to Clara Cobb about ${accountTopic}`,
    `talk to Clara Cobb about ${treatment}`,
  );
  return result;
}

const jamChoiceRoutes = {
  short: [
    '{trust}',
    'go Bandstand',
    'take Jammy repair note',
    'go Bakehouse',
    'use Jammy repair note',
    'talk to Pip Alder about The cake trolley',
    '{coordination}',
    'go Orchard lane',
    'go Repair bench',
    'use Broken caster',
    'go Festival equipment shed',
    'use Equipment-shed chit',
    'go Tea tent',
    '{treatment}',
    'go Festival field',
    'use Brass turning handle',
  ],
  medium: [
    '{trust}',
    'go Bandstand',
    'take Flour-covered token',
    'go Bakehouse',
    'use Flour-covered token',
    'talk to Pip Alder about The missing crank',
    '{coordination}',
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
    '{treatment}',
    'go Festival equipment shed',
    'use Equipment storage chit',
    'go Field kitchen',
    'use Brass turning handle',
    'go Music room',
    'go Community garden',
    'go Festival field',
    'use Start bell',
  ],
  long: [
    '{trust}',
    'take Flour-covered token',
    'go Bakehouse',
    'use Flour-covered token',
    'talk to Pip Alder about The rescue',
    '{coordination}',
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
    '{treatment}',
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
} as const;

const routes = {
  short: [
    'go Lending library',
    'take Signed borrowing card',
    'go Village green',
    'go Primrose tea room',
    'use Signed borrowing card',
    'go Village green',
    'go Lending library',
    'go Post office',
    'take Repair ticket',
    'go Bramble antique shop',
    'use Repair ticket',
    'take Potting-shed key',
    'go Allotment potting shed',
    'use Potting-shed key',
    'go Garden path',
    'go Fete tent',
    'use Silver Teapot',
  ],
  medium: [
    'go Lending library',
    'take Signed borrowing card',
    'go Primrose tea room',
    'use Signed borrowing card',
    'go Market stall',
    'take Auction rumour slip',
    'go Old auction room',
    'use Auction rumour slip',
    'go Post office',
    'take Repair label',
    'go Pells’ repair workshop',
    'use Repair label',
    'go Parish hall',
    'take Handover receipt',
    'go Delivery yard',
    'use Handover receipt',
    'go Flower stall',
    'take Storage tag',
    'go Village allotment',
    'use Storage tag',
    'go Allotment potting shed',
    'take Cupboard key',
    'go Clean cupboard',
    'use Cupboard key',
    'go Display table',
    'take Inspection stamp',
    'go Judging tent',
    'use Inspection stamp',
    'go Fete tent',
    'use Silver Teapot',
  ],
  long: [
    'go Lending library',
    'take Signed borrowing card',
    'go Primrose tea room',
    'use Signed borrowing card',
    'go Button bakery',
    'take Witness note',
    'go Parish hall',
    'use Witness note',
    'go Post office',
    'take Repair label',
    'go Pells’ repair workshop',
    'use Repair label',
    'go Market stall',
    'take Auction rumour slip',
    'go Old auction room',
    'use Auction rumour slip',
    'go Village courier office',
    'take Intake docket',
    'go Repair counter',
    'use Intake docket',
    'go Polishing room',
    'take Repair completion seal',
    'go Inspection bench',
    'use Repair completion seal',
    'go Bramble antique shop',
    'take Maker’s sketch',
    'go Silver archive',
    'use Maker’s sketch',
    'go Records hall',
    'take Helper handover slip',
    'go Delivery yard',
    'use Helper handover slip',
    'go Flower stall',
    'take Storage tag',
    'go Village allotment',
    'use Storage tag',
    'go Allotment tool shed',
    'take Cupboard key',
    'go Clean cupboard',
    'use Cupboard key',
    'go Judges’ table',
    'take Inspection stamp',
    'go Judging tent',
    'use Inspection stamp',
    'go Fete tent',
    'use Silver Teapot',
  ],
} as const;

const brambleBellShortCommands = [
  'go Committee room',
  'take Motive notes',
  'use Motive notes',
  'go Village hall',
  'go Loading yard',
  'take Parcel card',
  'use Parcel card',
  'go Clock shop',
  'take Work ticket',
  'use Work ticket',
  'go Loading yard',
  'go Village hall',
  'go Tea platform',
  'use Repaired handbell',
] as const;

const brambleBellMediumCommands = [
  'take Motive notes',
  'go Baker kitchen',
  'go Pantry landing',
  'go Treasurer office',
  'go Roof ledger room',
  'go Print room',
  'go Delivery desk',
  'use Motive notes',
  'go Print room',
  'go Roof ledger room',
  'use Motive notes',
  'go Treasurer office',
  'go Pantry landing',
  'use Motive notes',
  'go Treasurer office',
  'go Roof ledger room',
  'go Print room',
  'go Delivery desk',
  'go Committee room',
  'go Loading yard',
  'take Repair file',
  'use Repair file',
  'go Parcel store',
  'go Witness court',
  'use Repair file',
  'go Clock shop',
  'go Tool bench',
  'use Repair file',
  'go Caretaker cupboard',
  'use Repair file',
  'go Garden path',
  'go Tea platform',
  'use Repaired handbell',
] as const;

const brambleBellLongCommands = [
  'take Motive dossier',
  'go Baker kitchen',
  'go Cooling room',
  'use Motive dossier',
  'go Pantry landing',
  'use Motive dossier',
  'go Village hall',
  'go Treasurer office',
  'go Roof ledger room',
  'use Motive dossier',
  'go Accounts desk',
  'use Motive dossier',
  'go Village hall',
  'go Print room',
  'go Proof bench',
  'use Motive dossier',
  'go Delivery desk',
  'use Motive dossier',
  'go Village hall',
  'go Committee room',
  'go Loading yard',
  'take Repair dossier',
  'use Repair dossier',
  'go Parcel store',
  'go Repair desk',
  'use Repair dossier',
  'go Witness court',
  'use Repair dossier',
  'go Clock shop',
  'go Inspection alcove',
  'use Repair dossier',
  'go Tool bench',
  'go Caretaker cupboard',
  'use Repair dossier',
  'go Music corner',
  'go Kitchen passage',
  'go Garden path',
  'go Judges table',
  'go Tea platform',
  'use Repaired handbell',
] as const;

const brambleChoiceCases = [
  {
    shareWord: 'bramblebell-short',
    commands: brambleBellShortCommands,
  },
  {
    shareWord: 'bramblebell-medium',
    commands: brambleBellMediumCommands,
  },
  {
    shareWord: 'bramblebell-long',
    commands: brambleBellLongCommands,
  },
] as const;

function brambleCommandsWithChoices(
  testCase: typeof brambleChoiceCases[number],
  early: 'Ask Ada openly' | 'Keep suspicion quiet',
  handling: 'Hear Kit’s account' | 'Ask for the repair facts',
  treatment: 'Thank Kit for acting safely' | 'Set a formal repair rule',
): readonly string[] {
  const commands = testCase.commands.flatMap((command) => {
    const additions: string[] = [command];
    if (command === 'go Baker kitchen' && testCase.shareWord !== 'bramblebell-short') {
      additions.push(`talk to Ada Purl about ${early}`);
    }
    if (command === 'go Clock shop') {
      additions.push(
        `talk to Kit Vale about ${handling}`,
        `talk to Kit Vale about ${treatment}`,
      );
    }
    return additions;
  });
  if (testCase.shareWord === 'bramblebell-short') {
    commands.splice(
      0,
      0,
      'go Baker kitchen',
      `talk to Ada Purl about ${early}`,
      'go Village hall',
    );
  }
  return commands;
}

describe('fixed Adventures', () => {
  it.each(brambleChoiceCases)(
    'keeps $shareWord Character choices in public PlayState and its proof',
    (testCase) => {
      const selected = selectFixedAdventure(parseShareWord(testCase.shareWord));
      const world = {
        ...selected.world,
        names: worldNamesFrom(selected.pack, selected.world),
      };
      const branches = [
        {
          early: 'Ask Ada openly',
          handling: 'Hear Kit’s account',
          treatment: 'Thank Kit for acting safely',
          ending: 'The committee thanks Kit for acting before the danger',
        },
        {
          early: 'Keep suspicion quiet',
          handling: 'Ask for the repair facts',
          treatment: 'Set a formal repair rule',
          ending: 'The committee records a clear repair rule',
        },
      ] as const;

      expect(() => validateFixedAdventure(selected)).not.toThrow();
      const checked = checkWinnability(selected.world);
      const coreWorld = {
        ...selected.world,
        solution: {
          ...selected.world.solution,
          steps: selected.world.solution.steps.filter(({ choiceId }) =>
            choiceId === undefined),
        },
      };
      expect(checked).toMatchObject({
        winnable: true,
        unreachableStepIds: [],
      });
      const checkedCore = checkWinnability(coreWorld);
      if ('tooLarge' in checked || 'tooLarge' in checkedCore) {
        throw new Error('The Bramble Bell worlds exceed the winnability limit.');
      }
      expect(checked.canGetStuck).toBe(checkedCore.canGetStuck);
      const atAda = playCommand(
        world,
        playCommand(world, startPlay(world), 'go Baker kitchen').state,
        'talk to Ada Purl about Ask Ada openly',
      ).state;
      expect(playCommand(world, atAda, 'undo').state.stepsDone).toEqual([]);

      for (const branch of branches) {
        const commands = brambleCommandsWithChoices(
          testCase,
          branch.early,
          branch.handling,
          branch.treatment,
        );
        let state = startPlay(world);
        for (const command of commands) {
          state = playCommand(world, state, command).state;
        }
        const view = storyView(selected.pack, selected.settings, state);

        expect(state.goalReached).toBe(true);
        expect(view.objective).toBe(selected.proof.objective.text);
        expect(view.ending).toContain(branch.ending);
        expect(selected.proof.facts.every(({ sourceStepId }) =>
          state.stepsDone.includes(sourceStepId))).toBe(true);
        expect(state.stepsDone.filter((id) => /^(?:ask-ada-openly|keep-suspicion-quiet)$/.test(id)))
          .toHaveLength(1);
        expect(state.stepsDone.filter((id) => /^(?:hear-kit-account|ask-kit-for-facts)$/.test(id)))
          .toHaveLength(1);
        expect(state.stepsDone.filter((id) =>
          /^(?:thank-kit-for-safety|set-repair-reporting-rule)$/.test(id)))
          .toHaveLength(1);
        expect(replayCommands(world, commands, commands.map(() => 'content')))
          .toEqual(state);
        const rendered = document.createElement('main');
        renderPlayScreen(rendered, selected.settings, {
          commands,
          commandModes: commands.map(() => 'content'),
        });
        expect(rendered.querySelector('.play-authored-ending')?.textContent)
          .toContain(branch.ending);
        expect(rendered.querySelector('.play-description')?.textContent)
          .toMatch(branch.early === 'Ask Ada openly'
            ? /Ada.*open/i
            : /Ada.*(?:quiet|records)/i);
        expect(rendered.querySelector('.play-people-involved')?.textContent)
          .toContain(branch.early === 'Ask Ada openly'
            ? 'Ada said the handbell suspicion should be checked openly.'
            : 'Ada said the suspicion should stay quiet while the records are checked.');
      }
    },
    15_000,
  );

  it('does not generate an Adventure when the catalogue identity is missing', () => {
    const target = document.createElement('main');
    const legacySettings = {
      seed: 0,
      length: 'short',
      genre: 'light-fantasy',
    } as unknown as Parameters<typeof renderPlayScreen>[1];

    expect(renderPlayScreen(target, legacySettings)).toBe(false);
  });

  it('chooses the disrupted-event short Adventure from the fixed pool', () => {
    expect(fixedSettingsMatching('cosy-mystery', 'short')[1]).toMatchObject({
      catalogueId: 'disrupted-event-short',
      genre: 'cosy-mystery',
      length: 'short',
    });
  });

  it.each([
    [
      'silverteapot-short',
      'The festival is ready, but the Silver Teapot stand is empty. Mrs Finch checks the clock beside her list of records.',
    ],
    [
      'disruptedevent-short',
      'Etta Mallow waits beside the closed program board, watching the silent Bandstand.',
    ],
    [
      'falseaccusation-short',
      'Ada Quill waits beside the Accusation card and holds an empty basket while Mr Bramble’s claim is checked.',
    ],
    [
      'bramblebell-short',
      'The empty handbell stand waits beside the tea schedule. Afternoon tea cannot start without the Bramble Hall handbell.',
    ],
    [
      'alteredledger-short',
      'Mina Wren waits beside the honey-cake display while the pantry count is checked.',
    ],
  ] as const)('renders a concrete opening room for %s', (shareWord, description) => {
    const target = document.createElement('main');

    renderPlayScreen(target, parseShareWord(shareWord));

    expect(target.querySelector('.play-description')?.textContent).toBe(description);
  });

  it.each([
    'silverteapot-short', 'silverteapot-medium', 'silverteapot-long',
    'disruptedevent-short', 'disruptedevent-medium', 'disruptedevent-long',
    'falseaccusation-short', 'falseaccusation-medium', 'falseaccusation-long',
    'bramblebell-short', 'bramblebell-medium', 'bramblebell-long',
    'alteredledger-short', 'alteredledger-medium', 'alteredledger-long',
  ] as const)('gives every named Character useful conversation in %s', (shareWord) => {
    const { pack } = selectFixedAdventure(parseShareWord(shareWord));

    for (const character of pack.characters) {
      expect(character.conversations?.length, character.name).toBeGreaterThan(0);
      for (const conversation of character.conversations ?? []) {
        expect(resolveProse(pack, conversation.response)).not.toMatch(
          /\b(?:an?|the) item\b|\bsomething\b|\bsome evidence\b/i,
        );
      }
    }
  });

  it.each([
    ['disruptedevent-short', 'short', 'disrupted-event-short', 8, 4],
    ['disruptedevent-medium', 'medium', 'disrupted-event-medium', 16, 8],
    ['disruptedevent-long', 'long', 'disrupted-event-long', 24, 12],
  ] as const)(
    'selects and validates the %s disrupted-event Adventure',
    (shareWord, length, catalogueId, placeCount, stepCount) => {
      const settings = parseShareWord(shareWord);
      const selected = selectFixedAdventure(settings);

      expect(selected).toMatchObject({
        id: catalogueId,
        shareWord,
        settings: { genre: 'cosy-mystery', length },
      });
      expect(selected.world.places).toHaveLength(placeCount);
      expect(selected.world.solution.steps.filter(({ choiceId }) =>
        choiceId === undefined)).toHaveLength(stepCount);
      expect(() => validateFixedAdventure(selected)).not.toThrow();
    },
  );

  it.each([
    {
      shareWord: 'disruptedevent-short',
      introduction: 'The Jam-and-Jingles festival should be starting with music and cake judging, but the bandstand canopy will not open. Etta needs to know why the crank is missing so the event can begin without blaming the wrong person.',
      objective: 'Find out why the bandstand crank is missing, recover it and use it to start the festival.',
      completions: [
        'The flour prints match Pip’s. You now know he moved the crank, but you still need to learn why.',
        'The snapped caster and wheel marks show that Pip used the crank to keep the cake trolley upright. The disappearance has a clear, urgent cause.',
        'The crisis box contains the crank. It is clean, intact and ready to go back to the bandstand.',
        'You fit the crank and raise the canopy. The band starts to play, the cakes are safe and the festival can begin.',
      ],
    },
    {
      shareWord: 'disruptedevent-medium',
      introduction: 'The Jam-and-Jingles festival cannot start: the bandstand canopy is closed and three raffle crates are missing from the judging area. Etta needs a clear account of what went wrong so the helpers can finish setting up.',
      objective: 'Find out what disrupted the set-up, repair the cake trolley, return the bandstand crank and restart the festival.',
      completions: [
        'The token matches Pip’s bakehouse set. You now know he moved the crank, but you still need to prove why.',
        'The caster pin failed under the load. Pip needed a strong lever before the cake trolley tipped.',
        'The three raffle crates were stacked with the cakes, overloading the trolley and causing the caster to fail.',
        'The equipment-shed record shows that Pip opened the lock after the trolley accident. The evidence rules out an earlier theft or deliberate damage.',
        'Hettie fits the spare axle and checks the wheels. The repaired trolley can carry the cakes safely again.',
        'The crisis box opens. The crank is clean, intact and ready to return to the bandstand.',
        'You test the crank, fit it to the stand and raise the canopy. The bandstand is ready for the opening.',
        'You ring the start bell. The band tunes up, the judges open their books and the cake trolley rolls into place.',
      ],
    },
    {
      shareWord: 'disruptedevent-long',
      introduction: 'The Jam-and-Jingles festival is stuck: the bandstand is closed, the cake trolley is damaged and the program has gone to the wrong tents. Etta asks you to work out how the problems connect and get each part ready to open.',
      objective: 'Find the cause of the disruptions, coordinate the repairs and restore the canopy, program and opening bell.',
      completions: [
        'The token identifies Pip as the person who took the crank. His request for help now needs checking against the trolley evidence.',
        'The short pin bent out of its mount while the trolley carried too much sideways weight. The trolley failed before anyone moved the crank.',
        'The final three raffle crates were stacked with the cakes and pushed the wheel against the kerb. You have found the extra load that caused the failure.',
        'The timing record shows that Pip collected the crank several minutes after the trolley alarm. The tool run was a response, not the start of the disruption.',
        'Nell, Etta and Pip give the same account of the emergency: the trolley tipped with the prize cake and three raffle crates aboard.',
        'Hettie replaces the damaged axle. Nell tests the trolley with its full load and confirms that it stays level.',
        'The chit opens the crisis box. The complete crank is clean and its serial number is still visible.',
        'The serial number matches. You fit the crank and raise the canopy to the safe stop described in the library note.',
        'You relabel the mixed papers and put the band roster and judging sheets into the right bundles.',
        'The judges receive the correct sheets and the band receives its running order. Every tent now has the right program.',
        'Ollie checks the clapper’s swing and secures it in the bell. The opening bell is ready to ring.',
        'You ring the opening bell. The canopy holds, the correct program reaches each tent and the cake trolley arrives level.',
      ],
    },
  ] as const)(
    'presents clear disrupted-event copy for $shareWord',
    ({ shareWord, introduction, objective, completions }) => {
      const settings = parseShareWord(shareWord);
      const selected = selectFixedAdventure(settings);
      const view = storyView(selected.pack, settings);
      const before = {
        itemsHeld: [],
        placesVisited: [],
        stepsDone: [],
        cluesRevealed: [],
      };
      const visibleText = [
        view.introduction,
        view.objective,
        ...selected.pack.places.flatMap(({ description }) =>
          [resolveProse(selected.pack, description)]),
        ...selected.pack.characters.flatMap(({ description, motive, conversations = [] }) => [
          resolveProse(selected.pack, description),
          resolveProse(selected.pack, motive),
          ...conversations.map(({ response }) => resolveProse(selected.pack, response)),
        ]),
        ...selected.pack.items.map(({ description }) =>
          resolveProse(selected.pack, description)),
        ...selected.pack.clues.map(({ text }) => resolveProse(selected.pack, text)),
        ...selected.pack.puzzles.flatMap(({ prompt, completion }) => [
          resolveProse(selected.pack, prompt),
          resolveProse(selected.pack, completion),
        ]),
      ].join(' ');
      const authoredNames = [
        ...selected.pack.places.map(({ name }) => name),
        ...selected.pack.characters.map(({ name }) => name),
        ...selected.pack.items.map(({ name }) => name),
        ...selected.pack.clues.map(({ name }) => name),
      ].map((name) => name.toLowerCase());

      expect(view.introduction).toBe(introduction);
      expect(view.objective).toBe(objective);
      expect(selected.pack.clues.every(({ text }) =>
        resolveProse(selected.pack, text).startsWith('Recorded evidence:'))).toBe(true);
      expect(selected.pack.characters.every(({ conversations = [] }) =>
        conversations.length > 0)).toBe(true);
      expect(selected.pack.characters.flatMap(({ conversations = [] }) => conversations)
        .every(({ response }) => authoredNames.some((name) =>
          resolveProse(selected.pack, response).toLowerCase().includes(name)))).toBe(true);
      expect(visibleText).not.toMatch(/\b(?:an?|the) item\b/i);
      expect(visibleText).not.toMatch(/\b(?:culprit|sabotage|conspiracy|explicitly)\b/i);
      expect(visibleText).not.toMatch(/\b(?:fete|village|allotment|programme|curb)\b/i);
      expect(selected.pack.puzzles.every(({ prompt }) =>
        /^Use /.test(resolveProse(selected.pack, prompt)))).toBe(true);
      expect(selected.pack.puzzles.filter(({ family }) =>
        family === 'compare-clues').every(({ prompt }) =>
        !/compare|match|check/i.test(resolveProse(selected.pack, prompt)))).toBe(true);

      selected.pack.puzzles.forEach((_, index) => {
        const after = { ...before, stepsDone: [selected.pack.puzzles[index].id] };
        expect(puzzleCompletions(selected.pack, before, after)).toEqual([completions[index]]);
      });
    },
  );

  it.each([
    ['disruptedevent-short', 11],
    ['disruptedevent-medium', 23],
    ['disruptedevent-long', 37],
  ] as const)(
    'never masks the public disrupted-event problem as something or an item in %s',
    (shareWord, commandCount) => {
      const settings = parseShareWord(shareWord);
      const selected = selectFixedAdventure(settings);
      const commands = {
        'disruptedevent-short': [
          'go bandstand', 'take jammy note', 'go bakehouse', 'use jammy note',
          'go orchard lane', 'go repair bench', 'use broken caster', 'go prop shed',
          'use prop chit', 'go tea tent', 'go fete field', 'use brass crank',
        ],
        'disruptedevent-medium': [
          'go bandstand', 'take flour token', 'go bakehouse', 'use flour token',
          'go flour store', 'go orchard lane', 'go repair bench', 'use caster pin',
          'go printery', 'use delivery slip', 'go clock kiosk', 'go committee hut',
          'use lock register', 'go bicycle shed', 'use spare axle', 'go tea tent',
          'go prop shed', 'use prop chit', 'go field kitchen', 'use brass crank',
          'go music room', 'go allotment', 'go fete field', 'use start bell',
        ],
        'disruptedevent-long': [
          'take flour token', 'go bakehouse', 'use flour token', 'go orchard lane',
          'go repair bench', 'use caster pin', 'go flour store', 'go allotment',
          'use delivery slip', 'go committee hut', 'go clock kiosk', 'use clock tag',
          'go tea tent', 'use witness card', 'go bicycle shed', 'use spare axle',
          'go field kitchen', 'go tool store', 'go prop shed', 'use prop chit',
          'go village library', 'go bandstand', 'use brass crank', 'go flower tent',
          'go printery', 'go score table', 'use corrected labels', 'go duck pond',
          'go marquee', 'use programme bundle', 'go parcel office', 'go bell gallery',
          'use bell clapper', 'go music room', 'go fete field', 'use start bell',
        ],
      }[shareWord];

      for (let index = 0; index <= commandCount; index += 1) {
        const target = document.createElement('main');
        expect(renderPlayScreen(target, settings, {
          commands: commands.slice(0, index),
          commandModes: commands.slice(0, index).map(() => 'id'),
        })).toBe(true);
        expect(target.querySelector('.play-place')?.textContent).not.toMatch(
          /\bsomething\b|\b(?:an?|the) item\b/i,
        );
      }
      expect(selected.id).toBe(settings.catalogueId);
    },
    120_000,
  );

  it.each([
    {
      shareWord: 'disruptedevent-short',
      prefix: ['go Bandstand'],
      item: 'Jammy repair note',
      finalHint: 'Try taking the jammy repair note.',
      hidden: /Pip|broken caster|brass (?:crank|turning handle)|prop shed|repair bench/i,
      remaining: [
        'take Jammy repair note',
        'go Bakehouse',
        'use Jammy repair note',
        'go Orchard lane',
        'go Repair bench',
        'use Broken caster',
        'go Festival equipment shed',
        'use Equipment-shed chit',
        'go Tea tent',
        'go Festival field',
        'use Brass turning handle',
      ],
    },
    {
      shareWord: 'silverteapot-short',
      prefix: ['go Lending library'],
      item: 'Signed borrowing card',
      finalHint: 'Try taking the signed borrowing card.',
      hidden: /Mabel borrowed|repair ticket|polish sample|potting-shed|cupboard note/i,
      remaining: [
        'take Signed borrowing card',
        'go Village green',
        'go Primrose tea room',
        'use Signed borrowing card',
        'go Village green',
        'go Lending library',
        'go Post office',
        'take Repair ticket',
        'go Bramble antique shop',
        'use Repair ticket',
        'take Potting-shed key',
        'go Allotment potting shed',
        'use Potting-shed key',
        'go Garden path',
        'go Fete tent',
        'use Silver Teapot',
      ],
    },
    {
      shareWord: 'bramblebell-short',
      prefix: ['go Committee room'],
      item: 'Motive notes',
      finalHint: 'Try taking the motive notes.',
      hidden: /Kit moved|parcel card|wheel tracks|clock shop|splitting grip/i,
      remaining: [
        'take Motive notes',
        'use Motive notes',
        'go Village hall',
        'go Loading yard',
        'take Parcel card',
        'use Parcel card',
        'go Clock shop',
        'take Work ticket',
        'use Work ticket',
        'go Loading yard',
        'go Village hall',
        'go Tea platform',
        'use Repaired handbell',
      ],
    },
  ] as const)(
    'gives every state-aware hint stage during $shareWord and still completes the run',
    ({ shareWord, prefix, item, finalHint, hidden, remaining }) => {
      const target = document.createElement('main');
      const settings = parseShareWord(shareWord);
      expect(renderPlayScreen(target, settings, {
        commands: prefix,
        commandModes: prefix.map(() => 'content'),
      })).toBe(true);
      const enter = (command: string) => {
        target.querySelector<HTMLInputElement>('#play-command')!.value = command;
        target.querySelector<HTMLFormElement>('.play-command')!.requestSubmit();
        return target.querySelector('.play-log')?.lastElementChild?.lastElementChild?.textContent ?? '';
      };

      const hints = [enter('hint'), enter('hint'), enter('hint')];
      expect(hints[0]).toMatch(/Case progress: .*next case fact.*useful item to carry/i);
      expect(hints[1]).toMatch(new RegExp(`${item}.*nearby`, 'i'));
      expect(hints[2]).toBe(finalHint);
      expect(hints.join(' ')).not.toMatch(hidden);
      expect(enter('hint')).not.toBe(hints[2]);

      remaining.forEach(enter);
      expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
      expect(target.querySelector('.play-case-progress')?.textContent).toContain('4 of 4 facts proved');
    },
    120_000,
  );

  it.each([
    ['short', 'silver-teapot-short', 8, 4],
    ['medium', 'silver-teapot-medium', 16, 8],
    ['long', 'silver-teapot-long', 24, 12],
  ] as const)('selects the complete Silver Teapot %s Adventure', (
    length,
    id,
    placeCount,
    stepCount,
  ) => {
    const settings = createNewAdventureSettings(
      length,
      fixedSource,
      'cosy-mystery',
    );
    const selected = selectFixedAdventure(settings);

    expect(selected.id).toBe(id);
    expect(selected.settings).toEqual(settings);
    expect(selected.plot.id).toBe(id);
    expect(selected.world.places).toHaveLength(placeCount);
    expect(selected.world.solution.steps.filter(({ choiceId }) =>
      choiceId === undefined)).toHaveLength(stepCount);
    expect(() => validateFixedAdventure(selected)).not.toThrow();
  });

  it.each(['short', 'medium', 'long'] as const)(
    'authors three connected Character choices for the Silver Teapot %s Adventure',
    (length) => {
      const selected = selectFixedAdventure(parseShareWord(`silverteapot-${length}`));
      const choiceSteps = selected.world.solution.steps.filter(({ choiceId }) =>
        choiceId !== undefined);

      expect(new Set(choiceSteps.map(({ choiceId }) => choiceId))).toEqual(new Set([
        'silver-teapot-approach',
        'silver-teapot-handling',
        'silver-teapot-treatment',
      ]));
      expect(choiceSteps).toHaveLength(6);
      expect(selected.plot.endingIds).toHaveLength(3);
      expect(selected.proof.consequenceFacts).toHaveLength(2);
      expect(() => validateFixedAdventure(selected)).not.toThrow();
    },
  );

  it.each([
    {
      length: 'short',
      handling: ['Let Mabel explain', 'Ask Mabel for the bare facts'],
      treatment: ['Thank Mabel openly', 'Keep the handover quiet'],
      treatmentItem: 'Repair ticket',
      endingTone: [
        'Mabel is thanked openly for getting the teapot repaired.',
        'Mabel’s careful repair is recorded without a public fuss.',
      ],
    },
    {
      length: 'medium',
      handling: ['Let Mabel explain the loan', 'Ask Mabel for the bare facts'],
      treatment: ['Credit Mabel’s care', 'Keep the handover formal'],
      treatmentItem: 'Repair label',
      endingTone: [
        'Mabel is praised for protecting the prize from further damage.',
        'Mabel’s part is recorded formally with the verified handover.',
      ],
    },
    {
      length: 'long',
      handling: ['Let Mabel explain the risk', 'Ask Mabel for the bare facts'],
      treatment: ['Invite Mabel to the return', 'Keep the return formal'],
      treatmentItem: 'Helper handover slip',
      endingTone: [
        'Mabel stands beside the teapot when it is returned.',
        'Mabel is treated fairly in a plain record of the return.',
      ],
    },
  ] as const)(
    'keeps every Silver Teapot $length choice branch on one proof and identity',
    ({ length, handling, treatment, treatmentItem, endingTone }) => {
      const selected = selectFixedAdventure(parseShareWord(`silverteapot-${length}`));
      const world = {
        ...selected.world,
        names: worldNamesFrom(selected.pack, selected.world),
      };
      const route = findWinningCommands({
        ...world,
        solution: {
          ...world.solution,
          steps: world.solution.steps.filter(({ choiceId }) => choiceId === undefined),
        },
      });
      const approach = ['Give the borrower a fair hearing', 'Keep to the records first'] as const;

      const legacyState = replayCommands(
        world, route, route.map(() => 'content'),
      );
      expect(legacyState.goalReached).toBe(true);
      expect(storyView(selected.pack, selected.settings, legacyState).ending)
        .toBe(resolveProse(selected.pack, selected.pack.endings.find(({ id }) =>
          id === selected.plot.endingIds[0])!.text));
      for (const early of approach) {
        for (const account of handling) {
          for (const [treatmentIndex, finalChoice] of treatment.entries()) {
            const commands = [`talk to Mrs Finch about ${early}`];
            let handlingAdded = false;
            let treatmentAdded = false;
            for (const command of route) {
              commands.push(command);
              if (!handlingAdded && command.includes('Primrose tea room')) {
                commands.push(`talk to Mabel about ${account}`);
                handlingAdded = true;
              }
              if (!treatmentAdded && command.startsWith('use ')
                && command.includes(treatmentItem)) {
                commands.push(`talk to ${
                  length === 'long' ? 'Tobin' : 'Mr Pells'
                } about ${finalChoice}`);
                treatmentAdded = true;
              }
            }
            expect(handlingAdded).toBe(true);
            expect(treatmentAdded).toBe(true);
            const state = replayCommands(world, commands, commands.map(() => 'content'));
            const view = storyView(selected.pack, selected.settings, state);

            expect(state.goalReached).toBe(true);
            expect(view.objective).toBe(selected.proof.objective.text);
            expect(view.ending).toContain(endingTone[treatmentIndex]);
            expect(selected.proof.facts.every(({ sourceStepId }) =>
              state.stepsDone.includes(sourceStepId))).toBe(true);
            expect(selected.id).toBe(`silver-teapot-${length}`);
            expect(selected.shareWord).toBe(`silverteapot-${length}`);
          }
        }
      }
    },
    60_000,
  );

  it.each([
    [
      'short',
      'The Silver Teapot is missing just before the village festival. Find out who borrowed it, why it was taken, where it is now, and return it before judging.',
      'Find out who borrowed the Silver Teapot, prove why it was taken, find where it is, and return it before judging.',
    ],
    [
      'medium',
      'The Silver Teapot is missing, and two stories compete for attention: it went for a repair or it was taken to a secret sale. Mrs Finch asks you to follow both stories, prove who borrowed it and why, find where it is stored, verify it, and return it before judging.',
      'Find out who borrowed the Silver Teapot, prove why, check the sale rumour, find where it is stored, and return it before judging.',
    ],
    [
      'long',
      'The Silver Teapot is missing before the festival. People say it was stolen, sold or replaced. Test the stories, find out who borrowed it and why, trace where it went, verify the teapot and return it before judging.',
      'Find out who borrowed the Silver Teapot, prove why and who gave permission, trace where it went, check it is genuine, and return it.',
    ],
  ] as const)(
    'makes the Silver Teapot %s story proof clear without spoiling the opening',
    (length, expectedIntroduction, expectedObjective) => {
      const settings = parseShareWord(`silverteapot-${length}`);
      const selected = selectFixedAdventure(settings);
      const story = storyView(selected.pack, settings);
      const empty = {
        itemsHeld: [],
        placesVisited: [],
        stepsDone: [],
        cluesRevealed: [],
      };
      const completed = puzzleCompletions(selected.pack, empty, {
        ...empty,
        stepsDone: selected.world.solution.steps.map(({ id }) => id),
      }).join(' ');
      const ending = resolveProse(
        selected.pack,
        selected.pack.endings.find(({ id }) => selected.plot.endingIds.includes(id))!.text,
      );

      expect(story.introduction).toBe(expectedIntroduction);
      expect(story.objective).toBe(expectedObjective);
      expect(story.introduction).not.toContain('Mabel');
      expect(completed).toMatch(/Mabel borrowed the Silver Teapot/i);
      expect(completed).toMatch(/loose spout|loose collar/i);
      expect(completed).toMatch(/clean cupboard/i);
      expect(completed).toMatch(/returned the (?:genuine )?Silver Teapot/i);
      expect(ending).toMatch(/Mabel borrowed the Silver Teapot/i);
      expect(ending).toMatch(/loose spout/i);
      expect(ending).toMatch(/clean cupboard/i);
      expect(ending).toMatch(/returned (?:it|the (?:genuine )?Silver Teapot)/i);
      const returnPrompt = selected.pack.puzzles.find(({ id }) =>
        id === 'return-teapot');
      expect(resolveProse(selected.pack, returnPrompt!.prompt))
        .toContain('Return the Silver Teapot to its stand');
      expect(resolveProse(selected.pack, returnPrompt!.prompt))
        .toContain('use Silver Teapot');

      const authoredCopy = [
        story.introduction,
        story.objective,
        ...selected.pack.places.map(({ description }) => resolveProse(selected.pack, description)),
        ...selected.pack.characters.flatMap(({ description, motive, conversations = [] }) => [
          resolveProse(selected.pack, description),
          resolveProse(selected.pack, motive),
          ...conversations.map(({ response }) => resolveProse(selected.pack, response)),
        ]),
        ...selected.pack.items.map(({ description }) => resolveProse(selected.pack, description)),
        ...selected.pack.clues.map(({ text }) => resolveProse(selected.pack, text)),
        ...selected.pack.puzzles.flatMap(({ prompt, completion }) => [
          resolveProse(selected.pack, prompt),
          resolveProse(selected.pack, completion),
        ]),
        ending,
      ].join(' ');

      expect(authoredCopy).not.toMatch(/\b(?:an|the) item\b/i);
      const itemAndClueCopy = [
        ...selected.pack.items.map(({ description }) =>
          resolveProse(selected.pack, description)),
        ...selected.pack.clues.map(({ text }) => resolveProse(selected.pack, text)),
      ].join(' ');
      expect(itemAndClueCopy).not.toMatch(/Silver Teapot(?:'s|’s)? (?:loan|loose spout)/i);
    },
  );

  it.each([
    {
      input: 'Bramble Bell Short',
      id: 'bramble-bell-short',
      places: 8,
      steps: 4,
      commands: brambleBellShortCommands,
      introduction: 'The Bramble Hall handbell is missing before afternoon tea starts. Find out who moved it and why, check the evidence, bring it back and ring it to start afternoon tea.',
      objective: 'Find who moved the handbell and why, check the evidence, bring it back and ring it to start afternoon tea.',
      ending: 'Ada needed the handbell on time. Oswin had no authority to sell it, and Lottie had already fixed the programmes.',
    },
    {
      input: 'Bramble Bell Medium',
      id: 'bramble-bell-medium',
      places: 16,
      steps: 8,
      commands: brambleBellMediumCommands,
      introduction: 'The Bramble Hall handbell has gone missing before afternoon tea. Find out who moved it and why. Check Ada’s baking, Oswin’s accounts and Lottie’s delivery records before you follow the handbell itself.',
      objective: 'Find who moved the handbell and why, check the three possible reasons, recover it and ring it to start afternoon tea.',
      ending: 'Ada’s records show why a delay would hurt her. Oswin’s rejected proposal blocks a sale, and Lottie’s delivery receipt ends the printing theory.',
    },
    {
      input: 'Bramble Bell Long',
      id: 'bramble-bell-long',
      places: 24,
      steps: 12,
      commands: brambleBellLongCommands,
      introduction: 'The Bramble Hall handbell has vanished before the busiest afternoon tea of the season. Find out who moved it and why. Test each possible reason in full, then follow the surviving evidence to the handbell and bring it back safely.',
      objective: 'Find who moved the handbell and why, test all three possible reasons, recover it and explain the evidence at afternoon tea.',
      ending: 'Ada’s timing, Oswin’s accounts and Lottie’s printing each offer a reason at first, then fail when you compare the facts.',
    },
  ])('round-trips the $input identity, proof and Ending', ({
    input, id, places, steps, commands, introduction, objective, ending,
  }) => {
    const settings = parseShareWord(input);
    const selected = selectFixedAdventure(settings);
    const word = encodeShareWord(settings);
    const link = createAdventureLink(settings, 'https://example.com/game/');
    const shared = parseShareWord(
      new URL(link).searchParams.get('adventure')!,
    );
    const save = createSave(
      `Solved ${input}`,
      settings,
      commands,
      new Date('2026-12-12T00:00:00.000Z'),
      commands.map(() => 'content'),
    );
    const resumed = importSaveFile(exportSaveFile(save));
    const world = {
      ...selected.world,
      names: worldNamesFrom(selected.pack, selected.world),
    };
    const state = replayCommands(world, resumed.commands, resumed.commandModes);
    const story = storyView(selected.pack, resumed.settings, state);

    expect(parseShareWord(word)).toEqual(settings);
    expect(shared).toEqual(settings);
    expect(resumed.settings).toEqual(settings);
    expect(selected.id).toBe(id);
    expect(selected.world.places).toHaveLength(places);
    expect(selected.world.solution.steps.filter(({ choiceId }) =>
      choiceId === undefined)).toHaveLength(steps);
    expect(state.goalReached).toBe(true);
    expect(story.introduction).toBe(introduction);
    expect(story.objective).toBe(objective);
    expect(story.ending).toContain(ending);
    expect(`${story.introduction} ${story.objective}`).toMatch(
      /who moved the handbell and why/i,
    );
    expect(`${story.introduction} ${story.objective}`).not.toContain('Kit');
    const target = document.createElement('main');
    renderPlayScreen(target, resumed.settings, {
      commands: resumed.commands,
      commandModes: resumed.commandModes,
    });
    expectReadableRenderedCopy(target);
  }, 15_000);

  it.each([
    'bramblebell-short',
    'bramblebell-medium',
    'bramblebell-long',
  ] as const)('keeps %s copy direct and spoiler-safe', (word) => {
    const selected = selectFixedAdventure(parseShareWord(word));
    const { pack } = selected;
    const visibleCopy = [
      pack.places.flatMap(({ description }) => description),
      pack.characters.flatMap((character) => [
        ...character.description,
        ...character.motive,
        ...(character.conversations ?? []).flatMap(({ response }) => response),
      ]),
      pack.items.flatMap(({ description }) => description),
      pack.clues.flatMap(({ text }) => text),
      pack.puzzles.flatMap(({ prompt, completion }) => [...prompt, ...completion]),
      pack.plots.flatMap(({ name, introduction }) => [name, ...introduction]),
      pack.endings.flatMap(({ text }) => text),
      selected.proof.storyPurpose.text,
      selected.proof.objective.text,
    ].flat();
    const copy = visibleCopy
      .map((part) => typeof part === 'string' ? part : resolveProse(pack, [part]))
      .join(' ');
    const kitConversation = pack.characters
      .find(({ id }) => id === 'kit')
      ?.conversations
      ?.flatMap(({ response }) => response)
      .map((part) => typeof part === 'string' ? part : resolveProse(pack, [part]))
      .join(' ');

    expect(copy).not.toMatch(
      /test the loud motives|loud motives|trace the (?:missing )?(?:handbell|bell)|\b(?:an|the) item\b|\bbrass object\b|\bsomething\b/i,
    );
    expect(kitConversation).not.toMatch(/\bI moved it\b|\bI carried it\b/i);
    for (const puzzle of pack.puzzles) {
      const step = selected.world.solution.steps.find(({ id }) => id === puzzle.id);
      const itemId = step?.conditions.itemsHeld?.[0];
      const item = pack.items.find(({ id }) => id === itemId);
      const prompt = puzzle.prompt
        .map((part) => typeof part === 'string' ? part : resolveProse(pack, [part]))
        .join('');

      expect(prompt).toMatch(
        item ? new RegExp(`^Use the ${item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) : /^Use /,
      );
    }
  });

  it('rejects a Story fact without an authored open question', () => {
    const selected = selectFixedAdventure(parseShareWord('silverteapot-short'));
    const facts = selected.proof.facts.map((fact, index) =>
      index === 0 ? { ...fact, question: '' } : fact);
    expect(() => validateFixedAdventure({
      ...selected, proof: { ...selected.proof, facts },
    })).toThrow('The Story fact "mabel-borrowed" needs an open question.');
  });

  it('rejects a winnable route that does not prove every Story claim', () => {
    const selected = selectFixedAdventure(createNewAdventureSettings(
      'short',
      fixedSource,
      'cosy-mystery',
    ));
    const broken: typeof selected = {
      ...selected,
      world: {
        ...selected.world,
        items: selected.world.items.map((item) => item.id === 'silver-teapot'
          ? { ...item, placeId: 'potting-shed' }
          : item),
        solution: {
          ...selected.world.solution,
          steps: selected.world.solution.steps.map((step) => step.id === 'return-teapot'
            ? { ...step, conditions: { itemsHeld: ['silver-teapot'] } }
            : step),
          goal: {
            ...selected.world.solution.goal,
            conditions: { stepsDone: ['return-teapot'] },
          },
        },
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'A winning route need not prove the Story fact "mabel-borrowed".',
    );
  });

  it('rejects an Objective that claims a result without all required facts', () => {
    const selected = selectFixedAdventure(createNewAdventureSettings(
      'short',
      fixedSource,
      'cosy-mystery',
    ));
    const broken = {
      ...selected,
      proof: {
        ...selected.proof,
        objective: {
          ...selected.proof.objective,
          factIds: ['mabel-borrowed'],
        },
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'The Objective must require the Story fact "spout-repair".',
    );
  });

  it('rejects an Ending claim that the proof does not support', () => {
    const selected = selectFixedAdventure(createNewAdventureSettings(
      'short',
      fixedSource,
      'cosy-mystery',
    ));
    const broken = {
      ...selected,
      proof: {
        ...selected.proof,
        ending: {
          ...selected.proof.ending,
          parts: selected.proof.ending.parts.map((part) => ({
            ...part,
            factIds: [...part.factIds, 'polished-by-starlight'],
          })),
        },
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'A Story claim refers to the unknown fact "polished-by-starlight".',
    );
  });

  it('rejects an Ending variant without linked Story facts', () => {
    const selected = selectFixedAdventure(parseShareWord('alteredledger-short'));
    const variant = selected.proof.endingVariants![0];
    const broken = {
      ...selected,
      proof: {
        ...selected.proof,
        endingVariants: selected.proof.endingVariants?.map((ending, index) =>
          index === 0 ? {
            ...ending,
            parts: variant.parts.map((part, partIndex) =>
              partIndex === variant.parts.length - 1 ? { ...part, factIds: [] } : part),
          } : ending),
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'Every displayed Ending part must link to a Story fact.',
    );
  });

  it('requires Ending treatment claims to link a choice-backed fact', () => {
    const selected = selectFixedAdventure(parseShareWord('alteredledger-short'));
    const variant = selected.proof.endingVariants![0];
    const broken = {
      ...selected,
      proof: {
        ...selected.proof,
        endingVariants: selected.proof.endingVariants?.map((ending, index) =>
          index === 0 ? {
            ...ending,
            parts: ending.parts.map((part, partIndex) =>
              partIndex === variant.parts.length - 1
                ? { ...part, factIds: ['clara-corrected'] }
                : part),
          } : ending),
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'Ending treatment claims must link a choice consequence Story fact.',
    );
  });

  it('rejects a consequence fact misplaced outside its treatment prose part', () => {
    const selected = selectFixedAdventure(parseShareWord('alteredledger-short'));
    const variant = selected.proof.endingVariants![0];
    const broken = {
      ...selected,
      proof: {
        ...selected.proof,
        endingVariants: selected.proof.endingVariants?.map((ending, index) =>
          index === 0 ? {
            ...ending,
            parts: ending.parts.map((part, partIndex) =>
              partIndex === 0
                ? {
                  ...part,
                  factIds: [...part.factIds, 'clara-room-given'],
                }
                : partIndex === variant.parts.length - 1
                  ? { ...part, factIds: ['clara-corrected'] }
                  : part),
          } : ending),
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'Ending treatment claims must link a choice consequence Story fact.',
    );
  });

  it('requires choicesMade-conditioned Endings to prove their treatment choice', () => {
    const selected = selectFixedAdventure(parseShareWord('alteredledger-short'));
    const pack = {
      ...selected.pack,
      endings: selected.pack.endings.map((ending) =>
        ending.id === 'ledger-set-right-short-room'
          ? {
            ...ending,
            conditions: { choicesMade: ['clara-treatment'] },
          }
          : ending),
    };
    const choiceGroupEnding = { ...selected, pack };
    const variant = choiceGroupEnding.proof.endingVariants![0];
    const broken = {
      ...choiceGroupEnding,
      proof: {
        ...choiceGroupEnding.proof,
        endingVariants: choiceGroupEnding.proof.endingVariants?.map((ending, index) =>
          index === 0 ? {
            ...ending,
            parts: ending.parts.map((part, partIndex) =>
              partIndex === variant.parts.length - 1
                ? { ...part, factIds: ['clara-corrected'] }
                : part),
          } : ending),
      },
    };

    expect(() => validateFixedAdventure(choiceGroupEnding)).not.toThrow();
    expect(() => validateFixedAdventure(broken)).toThrow(
      'Ending treatment claims must link a choice consequence Story fact.',
    );
  });

  it('rejects a Story fact that settles without an explicit player action', () => {
    const selected = selectFixedAdventure(createNewAdventureSettings(
      'short',
      fixedSource,
      'cosy-mystery',
    ));
    const broken: typeof selected = {
      ...selected,
      world: {
        ...selected.world,
        solution: {
          ...selected.world.solution,
          steps: selected.world.solution.steps.map((step) => step.id === 'prove-borrower'
            ? { ...step, conditions: { cluesRevealed: ['tea-order'] } }
            : step),
        },
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'The Story fact "mabel-borrowed" is not proved by an explicit player action.',
    );
  });

  it.each([
    ['short', 'silverteapot-short'],
    ['medium', 'silverteapot-medium'],
    ['long', 'silverteapot-long'],
  ] as const)('round-trips the fixed %s Adventure through its share word and link', (
    length,
    expectedWord,
  ) => {
    const settings = createNewAdventureSettings(
      length,
      fixedSource,
      'cosy-mystery',
    );
    const word = encodeShareWord(settings);
    const link = createAdventureLink(settings, 'https://example.com/game/?ignored=true');

    expect(word).toBe(expectedWord);
    expect(parseShareWord(expectedWord.replace('teapot', ' Teapot '))).toEqual(settings);
    expect(new URL(link).searchParams.get('adventure')).toBe(word);
    expect(selectFixedAdventure(parseShareWord(word))).toEqual(selectFixedAdventure(settings));
  });

  it.each([
    ['disruptedevent-short', 'disrupted-event-short', 4],
    ['disruptedevent-medium', 'disrupted-event-medium', 8],
    ['disruptedevent-long', 'disrupted-event-long', 12],
  ] as const)(
    'adds three connected Character choice groups to the $0 proof',
    (shareWord, catalogueId, factCount) => {
      const selected = selectFixedAdventure(parseShareWord(shareWord));
      const choiceSteps = selected.world.solution.steps.filter(({ choiceId }) =>
        choiceId !== undefined);
      const choiceGroups = [...new Set(choiceSteps.map(({ choiceId }) => choiceId))];

      expect(() => validateFixedAdventure(selected)).not.toThrow();
      expect(choiceGroups).toEqual([
        'pip-trust',
        'pip-coordination',
        'pip-treatment',
      ]);
      expect(choiceSteps).toHaveLength(6);
      expect(selected.proof.consequenceFacts).toHaveLength(2);
      expect(selected.proof.endingVariants?.map(({ endingId }) => endingId)).toEqual([
        `${catalogueId}-pip-thanked`,
        `${catalogueId}-pip-handover`,
      ]);
      expect(selected.proof.facts).toHaveLength(factCount);
      expect(selected.id).toBe(catalogueId);
      expect(selected.shareWord).toBe(shareWord);
    },
  );

  it.each([
    {
      shareWord: 'disruptedevent-short',
      length: 'short',
      people: ['Etta Mallow', 'Pip Alder', 'Nell Moss'],
      trustChoices: [
        ['Hear Pip out', 'pip-trust-listen'],
        ['Check the evidence first', 'pip-trust-records'],
      ],
      coordinationChoices: [
        ['Bring Pip into the repairs', 'pip-coordination-join'],
        ['Keep Pip at the Bakehouse', 'pip-coordination-stall'],
      ],
      treatmentChoices: [
        ['Thank Pip for the rescue', 'pip-treatment-thanks', 'thanked for saving the cakes'],
        ['Record a careful handover', 'pip-treatment-handover', 'careful handover'],
      ],
    },
    {
      shareWord: 'disruptedevent-medium',
      length: 'medium',
      people: ['Etta Mallow', 'Pip Alder', 'Nell Moss'],
      trustChoices: [
        ['Hear Pip’s account', 'pip-trust-listen'],
        ['Put the records first', 'pip-trust-records'],
      ],
      coordinationChoices: [
        ['Coordinate Pip with Hettie', 'pip-coordination-join'],
        ['Keep Pip at the Bakehouse', 'pip-coordination-stall'],
      ],
      treatmentChoices: [
        ['Include Pip in the opening', 'pip-treatment-thanks', 'joins Hettie and Nell'],
        ['Record the committee handover', 'pip-treatment-handover', 'committee handover'],
      ],
    },
    {
      shareWord: 'disruptedevent-long',
      length: 'long',
      people: ['Etta Mallow', 'Pip Alder', 'Nell Moss'],
      trustChoices: [
        ['Give Pip room to explain', 'pip-trust-listen'],
        ['Keep every helper to the records', 'pip-trust-records'],
      ],
      coordinationChoices: [
        ['Coordinate Pip, Nell and Hettie', 'pip-coordination-join'],
        ['Keep Pip at the Bakehouse', 'pip-coordination-stall'],
      ],
      treatmentChoices: [
        ['Thank Pip with the helpers', 'pip-treatment-thanks', 'shared opening'],
        ['File the rescue handover', 'pip-treatment-handover', 'checked handover'],
      ],
    },
  ] as const)(
    'plays, undoes and replays every connected $shareWord Character branch',
    ({
      shareWord, length, people,
      trustChoices, coordinationChoices, treatmentChoices,
    }) => {
      const selected = selectFixedAdventure(parseShareWord(shareWord));
      const world = {
        ...selected.world,
        names: worldNamesFrom(selected.pack, selected.world),
      };
      const route = jamChoiceRoutes[length];

      for (const [trust, trustStep] of trustChoices) {
        for (const [coordination, coordinationStep] of coordinationChoices) {
          for (const [treatment, treatmentStep, endingTone] of treatmentChoices) {
            const choices = {
              '{trust}': `talk to ${people[0]} about ${trust}`,
              '{coordination}': `talk to ${people[1]} about ${coordination}`,
              '{treatment}': `talk to ${people[2]} about ${treatment}`,
            };
            const commands = route.map((command) =>
              choices[command as keyof typeof choices] ?? command);
            let state = startPlay(world);

            for (const command of commands) {
              const nextState = playCommand(world, state, command).state;
              if (command === choices['{treatment}']) {
                expect(playCommand(world, nextState, 'undo').state).toEqual(state);
              }
              state = nextState;
            }

            expect(state.goalReached).toBe(true);
            expect(state.stepsDone).toEqual(expect.arrayContaining([
              trustStep, coordinationStep, treatmentStep,
            ]));
            expect(selected.proof.facts.every(({ sourceStepId }) =>
              state.stepsDone.includes(sourceStepId))).toBe(true);
            expect(storyView(selected.pack, selected.settings, state).ending)
              .toContain(endingTone);
            expect(replayCommands(
              world,
              commands,
              commands.map(() => 'content'),
            )).toEqual(state);
            const save = createSave(
              `${shareWord} choice replay`,
              selected.settings,
              commands,
              new Date('2026-12-12T00:00:00.000Z'),
              commands.map(() => 'content'),
            );
            const resumed = importSaveFile(exportSaveFile(save));
            expect(replayCommands(
              world,
              resumed.commands,
              resumed.commandModes,
            )).toEqual(state);
          }
        }
      }
    },
    60_000,
  );

  it.each([
    {
      shareWord: 'disruptedevent-short',
      ending: 'Pip used the brass crank to rescue a cake trolley after its caster snapped. You proved the reason for the delay, recovered the crank and fitted it back into the bandstand. The band starts to play, the cakes are safe and the festival can begin.',
      commands: [
        'go bandstand',
        'take jammy note',
        'go bakehouse',
        'use jammy note',
        'go orchard lane',
        'go repair bench',
        'use broken caster',
        'go prop shed',
        'use prop chit',
        'go tea tent',
        'go fete field',
        'use brass crank',
      ],
    },
    {
      shareWord: 'disruptedevent-medium',
      ending: 'Pip moved the crank to rescue a cake trolley after three raffle crates overloaded it and a short caster pin failed. You proved the order of events, repaired the trolley, recovered and tested the crank, then rang the start bell. The band and judges can now open together.',
      commands: [
        'go bandstand',
        'take flour token',
        'go bakehouse',
        'use flour token',
        'go flour store',
        'go orchard lane',
        'go repair bench',
        'use caster pin',
        'go printery',
        'use delivery slip',
        'go clock kiosk',
        'go committee hut',
        'use lock register',
        'go bicycle shed',
        'use spare axle',
        'go tea tent',
        'go prop shed',
        'use prop chit',
        'go field kitchen',
        'use brass crank',
        'go music room',
        'go allotment',
        'go fete field',
        'use start bell',
      ],
    },
    {
      shareWord: 'disruptedevent-long',
      ending: 'The disruptions came from one rushed cake rescue: three raffle crates overloaded the trolley, a caster pin failed and Pip used the bandstand crank to stop the cakes tipping. A stopped clock and mixed labels hid the sequence, not a planned scheme. You arranged the axle repair, recovered and tested the crank, restored the canopy and returned the program, clapper and start bell. The festival begins with everyone knowing what happened.',
      commands: [
        'take flour token',
        'go bakehouse',
        'use flour token',
        'go orchard lane',
        'go repair bench',
        'use caster pin',
        'go flour store',
        'go allotment',
        'use delivery slip',
        'go committee hut',
        'go clock kiosk',
        'use clock tag',
        'go tea tent',
        'use witness card',
        'go bicycle shed',
        'use spare axle',
        'go field kitchen',
        'go tool store',
        'go prop shed',
        'use prop chit',
        'go village library',
        'go bandstand',
        'use brass crank',
        'go flower tent',
        'go printery',
        'go score table',
        'use corrected labels',
        'go duck pond',
        'go marquee',
        'use programme bundle',
        'go parcel office',
        'go bell gallery',
        'use bell clapper',
        'go music room',
        'go fete field',
        'use start bell',
      ],
    },
  ])(
    'plays, shares and resumes the $shareWord disrupted event',
    ({ shareWord, ending, commands }) => {
      const settings = parseShareWord(shareWord);
      const selected = selectFixedAdventure(settings);
      const word = encodeShareWord(settings);
      const save = createSave(
        `${selected.plot.name} solved`,
        settings,
        commands,
        new Date('2026-12-12T00:00:00.000Z'),
        commands.map(() => 'id'),
      );
      const resumed = importSaveFile(exportSaveFile(save));
      const state = replayCommands(selected.world, resumed.commands, resumed.commandModes);
      const view = storyView(selected.pack, resumed.settings, state);

      expect(word).toBe(shareWord);
      expect(resumed.settings).toEqual(settings);
      expect(state.goalReached).toBe(true);
      expect(view.objective).toBe(selected.proof.objective.text);
      expect(view.ending).toBe(ending);
      const target = document.createElement('main');
      renderPlayScreen(target, settings, {
        commands,
        commandModes: commands.map(() => 'id'),
      });
      expectReadableRenderedCopy(target);
    },
    15_000,
  );

  it('plays the fixed Silver Teapot short route to its authored Ending', () => {
    const settings = createNewAdventureSettings(
      'short',
      fixedSource,
      'cosy-mystery',
    );
    const target = document.createElement('main');

    expect(renderPlayScreen(target, settings, {
      commands: routes.short,
      commandModes: routes.short.map(() => 'content'),
    })).toBe(true);
    expect(target.textContent).toContain(
      'Objective: Find out who borrowed the Silver Teapot, prove why it was taken, find where it is, and return it before judging.',
    );
    expect(target.textContent).toContain(
      'Mabel borrowed the Silver Teapot to repair its loose spout.',
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
  });

  it('renders clear Silver Teapot opening and proof copy', () => {
    const target = document.createElement('main');
    const commands = [
      'talk to Mrs Finch about the missing Silver Teapot',
      ...routes.short,
    ] as const;

    renderPlayScreen(target, parseShareWord('silverteapot-short'), {
      commands,
      commandModes: commands.map(() => 'content'),
    });

    expect(target.querySelector('.play-log')?.textContent).toContain(
      'Go to the Lending library and inspect the borrowing register. Then visit the Primrose tea room and compare the signatures.',
    );
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(
      /\b(?:an?|the) item\b|\bsomething\b|\bsome evidence\b/i,
    );
    expect(target.querySelector('.play-log')?.textContent).toContain(
      'Mabel borrowed the Silver Teapot. The signatures match.',
    );
    expect(target.querySelector('.play-log')?.textContent).not.toContain('Proof 1 of 4:');
    expect(target.querySelector('.play-authored-ending')?.textContent).toContain(
      'Mabel borrowed the Silver Teapot to repair its loose spout.',
    );
  });

  it('renders clear Jam-and-Jingles Character guidance', () => {
    const target = document.createElement('main');
    const commands = [
      'go Bandstand',
      'take Jammy repair note',
      'go Bakehouse',
      'talk to Pip Alder about the cake trolley',
      'use Jammy repair note',
      'go Orchard lane',
      'go Repair bench',
      'use Broken caster',
      'go Festival equipment shed',
      'use Equipment-shed chit',
      'go Tea tent',
      'go Festival field',
      'use Brass turning handle',
    ] as const;

    renderPlayScreen(target, parseShareWord('disruptedevent-short'), {
      commands,
      commandModes: commands.map(() => 'content'),
    });

    expect(target.querySelector('.play-log')?.textContent).toContain(
      'A wheel broke in Orchard lane. I used the bandstand crank to steady the cake trolley, then left it in the crisis box. Follow the jam-marked tracks from the lane.',
    );
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(
      /\b(?:an?|the) item\b|\bsomething\b|\bsomewhere\b|\bsome evidence\b/i,
    );
  });

  it('renders a clear Bramble Bell Character lead and completion', () => {
    const target = document.createElement('main');
    const commands = [
      'go Baker kitchen',
      'talk to Ada Purl about Ask Ada openly',
      'go Village hall',
      ...brambleBellShortCommands.slice(0, 9),
      'talk to Kit Vale about the inspection',
      'talk to Kit Vale about Hear Kit’s account',
      'talk to Kit Vale about Thank Kit for acting safely',
      ...brambleBellShortCommands.slice(9),
    ] as const;

    renderPlayScreen(target, parseShareWord('bramblebell-short'), {
      commands,
      commandModes: commands.map(() => 'content'),
    });

    expect(target.querySelector('.play-log')?.textContent).toContain(
      'Ada did not hide the question, so I will not hide the answer. The Work ticket records the cracked grip and the same-day repair.',
    );
    expect(target.querySelector('.play-log')?.textContent).toContain(
      'Kit moved the handbell because its wooden grip was splitting. He paid for the repair himself so it would be safe to use.',
    );
    expect(target.querySelector('.play-authored-ending')?.textContent)
      .toContain('The committee thanks Kit for acting before the danger');
    expect(target.querySelector('.play-people-involved')?.textContent)
      .toContain('Kit said he moved the handbell after the splitting grip was found in the inspection.');
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(
      /\b(?:an?|the) item\b|\bsomething\b|\bsome evidence\b/i,
    );
  });

  it.each(['silverteapot-short', 'bramblebell-short'])(
    'keeps public Story-purpose names in the rendered %s',
    (shareWord) => {
      const target = document.createElement('main');
      renderPlayScreen(target, parseShareWord(shareWord));
      const { pack, proof, plot } = selectFixedAdventure(parseShareWord(shareWord));
      const publicText = [
        proof.storyPurpose.text,
        plot.introduction.filter((part) => typeof part === 'string').join(''),
      ].join(' ');

      for (const item of pack.items) {
        if (publicText.toLowerCase().includes(item.name.toLowerCase())) {
          const rendered = target.textContent ?? '';
          expect(rendered).not.toMatch(new RegExp(`missing something|something loan`, 'i'));
        }
      }
      expect(target.textContent).not.toMatch(/missing something|something loan|something’s loose spout/i);
      expect(target.querySelector('.play-case-progress')?.textContent)
        .not.toMatch(/signed something|somewhere something|some evidence/i);
    },
  );

  it.each([
    {
      shareWord: 'disruptedevent-short',
      commands: [
        'talk to etta',
        'go bandstand',
        'look at canopy',
        'take Jammy repair note',
        'go bakehouse',
        'talk to pip',
        'look at the cake tray',
        'use Jammy repair note',
        'go orchard lane',
        'go repair bench',
        'use Broken caster',
        'go Festival equipment shed',
        'use Equipment-shed chit',
        'go tea tent',
        'talk to nell',
        'go Festival field',
        'use Brass turning handle',
      ],
    },
    {
      shareWord: 'silverteapot-short',
      commands: [
        'go to Lending library',
        'pick up Signed borrowing card',
        'go Village green',
        'go Primrose tea room',
        'look at Mabel’s tea order',
        'ask Mabel about the teapot',
        'compare Signed borrowing card with Mabel’s tea order',
        'go Village green',
        'go Lending library',
        'go Post office',
        'take Repair ticket',
        'go Bramble antique shop',
        'use Repair ticket',
        'take Potting-shed key',
        'go Allotment potting shed',
        'use Potting-shed key with Cupboard note',
        'go Garden path',
        'go Fete tent',
        'return Silver Teapot to its stand',
      ],
    },
    {
      shareWord: 'bramblebell-short',
      commands: [
        'go Committee room',
        'pick up Motive notes',
        'compare Motive notes with the three records',
        'go Village hall',
        'go Loading yard',
        'take Parcel card',
        'compare Parcel card with Wheel tracks',
        'go Clock shop',
        'talk to Kit about repair',
        'take Work ticket',
        'use Work ticket with Safety report',
        'go Loading yard',
        'go Village hall',
        'go Tea platform',
        'ring Repaired handbell',
      ],
    },
  ])('replays the $shareWord route with natural commands', ({ shareWord, commands }) => {
    const target = document.createElement('main');

    renderPlayScreen(target, parseShareWord(shareWord), {
      commands,
      commandModes: commands.map(() => 'content'),
    });

    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(target.querySelector('.play-case-progress')?.textContent).toContain('4 of 4 facts proved');
    expect(target.querySelector('.play-log')?.textContent).toContain(
      target.querySelector('.play-authored-ending')?.textContent,
    );
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(/\ban item\b|the item/i);
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(
      /missing something|something loan|something’s loose spout/i,
    );
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(
      /the [Mm]abel’s|the [Pp]ells[’']s/,
    );
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(
      /silver Teapot/,
    );
    expect(target.querySelector('.play-log')?.textContent).not.toContain(
      'not one you have discovered',
    );
    if (shareWord === 'disruptedevent-short') {
      expect(target.querySelector('.play-log')?.textContent)
        .toContain('Pip Alder greets you');
    } else if (shareWord === 'silverteapot-short') {
      expect(target.querySelector('.play-log')?.textContent)
        .toContain('Mabel borrowed the Silver Teapot.');
    } else {
      expect(target.querySelector('.play-log')?.textContent)
        .toContain('the repaired handbell');
    }
  });

  it('renders the short route without generic Silver Teapot masking', () => {
    const settings = parseShareWord('silverteapot-short');
    const selected = selectFixedAdventure(settings);
    const target = document.createElement('main');

    expect(selected.pack.characters.flatMap(({ conversations = [] }) =>
      conversations.map(({ label }) => label)))
      .toContain('The missing Silver Teapot');

    renderPlayScreen(target, settings, {
      commands: ['go Lending library'],
      commandModes: ['content'],
    });
    expect(target.textContent).not.toMatch(/\bsomething(?:'s|’s)? loan\b/i);

    renderPlayScreen(target, settings, {
      commands: ['go Lending library', 'go Post office'],
      commandModes: ['content', 'content'],
    });
    expect(target.textContent).not.toMatch(/\bsomething(?:'s|’s)? loose spout\b/i);

    renderPlayScreen(target, settings, {
      commands: routes.short.slice(0, -1),
      commandModes: routes.short.slice(0, -1).map(() => 'content'),
    });
    const story = target.querySelector('.play-story')?.textContent ?? '';
    expect(story).toContain('Return the Silver Teapot to its stand');
    expect(story).toContain('use Silver Teapot');
  });

  it.each([
    [
      'medium',
      'Find out who borrowed the Silver Teapot, prove why, check the sale rumour, find where it is stored, and return it before judging.',
      'The auction rumour was false',
    ],
    [
      'long',
      'Find out who borrowed the Silver Teapot, prove why and who gave permission, trace where it went, check it is genuine, and return it.',
      'Mabel borrowed the Silver Teapot with Mrs Finch’s permission',
    ],
  ] as const)('plays the fixed Silver Teapot %s route to its authored story view', (
    length,
    expectedObjective,
    expectedReveal,
  ) => {
    const settings = createNewAdventureSettings(
      length,
      fixedSource,
      'cosy-mystery',
    );
    const commands = routes[length];
    const { world, pack } = selectFixedAdventure(settings);
    const named = { ...world, names: worldNamesFrom(pack, world) };
    const state = replayCommands(named, commands, commands.map(() => 'content'));
    const story = storyView(pack, settings, state);

    expect(state.goalReached).toBe(true);
    expect(story.objective).toBe(expectedObjective);
    expect(story.ending).toContain(expectedReveal);
    const target = document.createElement('main');
    renderPlayScreen(target, settings, {
      commands,
      commandModes: commands.map(() => 'content'),
    });
    expectReadableRenderedCopy(target);
  }, 15_000);

  it.each(['short', 'medium', 'long'] as const)(
    'keeps the fixed %s identity and Ending through save and resume',
    (length) => {
      const settings = createNewAdventureSettings(
        length,
        fixedSource,
        'cosy-mystery',
      );
      const commands = routes[length];
      const save = createSave(
        'Silver Teapot solved',
        settings,
        commands,
        new Date('2026-12-12T00:00:00.000Z'),
        commands.map(() => 'content'),
      );
      const resumed = importSaveFile(exportSaveFile(save));
      const { world, pack } = selectFixedAdventure(resumed.settings);
      const named = { ...world, names: worldNamesFrom(pack, world) };
      const state = replayCommands(named, resumed.commands, resumed.commandModes);

      expect(resumed.settings).toEqual(settings);
      expect(state.goalReached).toBe(true);
      expect(storyView(pack, resumed.settings, state).ending?.toLowerCase()).toContain('teapot');
    },
    15_000,
  );

  it('rejects an Ending that names an entity outside its Story proof', () => {
    const selected = selectFixedAdventure(parseShareWord('Altered Ledger Long'));
    const endingIndex = selected.pack.endings.findIndex(({ id }) =>
      id === 'ledger-set-right-long');
    const endings = [...selected.pack.endings];
    endings[endingIndex] = {
      ...endings[endingIndex],
      text: [
        ...endings[endingIndex].text,
        ' ',
        { kind: 'character', id: 'mina' },
      ],
    };
    const broken: typeof selected = {
      ...selected,
      pack: {
        ...selected.pack,
        endings,
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'The Ending names the character "mina" without a supporting Story fact.',
    );
  });

  it('rejects a Story fact that names a disconnected Place', () => {
    const selected = selectFixedAdventure(parseShareWord('Silver Teapot Short'));
    const broken: typeof selected = {
      ...selected,
      pack: {
        ...selected.pack,
        places: [
          ...selected.pack.places,
          { id: 'locked-loft', name: 'Locked loft', description: ['No exit reaches this loft.'] },
        ],
      },
      world: {
        ...selected.world,
        places: [...selected.world.places, { id: 'locked-loft' }],
      },
      proof: {
        ...selected.proof,
        facts: selected.proof.facts.map((fact) =>
          fact.id === 'mabel-borrowed'
            ? { ...fact, entityRefs: [{ kind: 'place', id: 'locked-loft' }] }
            : fact),
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'The Story fact names an unreachable place "locked-loft".',
    );
  });

  it('rejects unsupported plain prose in a displayed Ending', () => {
    const selected = selectFixedAdventure(parseShareWord('Altered Ledger Long'));
    const endingIndex = selected.pack.endings.findIndex(({ id }) =>
      id === 'ledger-set-right-long');
    const endings = [...selected.pack.endings];
    endings[endingIndex] = {
      ...endings[endingIndex],
      text: endings[endingIndex].text.map((part, index) =>
        index === endings[endingIndex].text.length - 1
          ? `${String(part)} Mina secretly sold the missing jars at dawn.`
          : part),
    };
    const broken: typeof selected = {
      ...selected,
      pack: {
        ...selected.pack,
        endings,
      },
    };

    expect(() => validateFixedAdventure(broken)).toThrow(
      'The displayed Ending is not backed by a linked proof claim.',
    );
  });

  it.each([
    {
      shareWord: 'Altered Ledger Short',
      introduction: 'The pantry record says fourteen honey jars arrived, but the bee yard says eighteen left for the village. Mina Wren needs to know where the four-jar difference went before the honey-cake class starts. Compare the records and explain what each count includes.',
      objective: 'Work out why the pantry total and the delivery total disagree, then file the correct count and transfer.',
      clue: 'Fourteen jars are still on the pantry shelf. That count does not say how many were delivered before the school collected its share.',
      character: 'The shelf held fourteen after the school collection. I changed the page to match that count, but I still need to add the school transfer.',
      prompts: [
        'Compare the Official pantry tally with the Pantry shelf count. Do both records cover the same stage of the delivery?',
        'Compare the Dispatch note with the Dispatch board count.',
        'Compare the Transfer slip with the School stock mark.',
        'Use the Carbon correction copy with Clara’s filing memo to file the correction.',
      ],
      firstCompletion: 'The pantry tally counts only the fourteen jars left on the shelf, not the full delivery.',
      completion: 'The original total was eighteen. Clara changed it to fourteen before adding the school transfer, so the final record needs both counts. You file the correction.',
    },
    {
      shareWord: 'Altered Ledger Medium',
      introduction: 'The pantry record says fourteen honey jars arrived. Delivery, school and print records tell a different story, and Mina needs a clear answer before people start blaming one another. Compare what each record counted and trace where the cart went.',
      objective: 'Compare the delivery and school records, trace the cart, and prove the correct total before fixing the pantry record.',
      clue: 'The school transfer form records four jars collected by the school cart.',
      character: 'Fourteen matched the jars left after the school collection. I changed the total before I added the school form, so I need to put the transfer beside the original delivery count.',
      prompts: [
        'Use the Evidence folio with the Official pantry tally to check what the pantry counted.',
        'Use the Evidence folio with the Dispatch sheet to confirm the starting load.',
        'Use the Evidence folio with the Weight docket to check the full load.',
        'Use the Evidence folio with the Transfer slip to check the school delivery.',
        'Use the Evidence folio with the Meal ticket to account for the school jars.',
        'Use the Evidence folio with the Cart manifest to trace the delivery route.',
        'Use the Evidence folio with the Original press copy to recover the first total.',
        'Use the Evidence folio with the Correction counterfoil to file the correction.',
      ],
      firstCompletion: 'The fourteen-jar entry counts only the jars left at the pantry after the cart continued.',
      completion: 'Together, the records show eighteen jars arrived, four went to the school, and fourteen stayed at the pantry. You file one clear correction with the missing transfer included.',
    },
    {
      shareWord: 'Altered Ledger Long',
      introduction: 'The pantry record says fourteen jars arrived, but records from the bee yard say eighteen left for the village. School, cart and print records may explain the four-jar gap. Compare what each record counted and file a correction everyone can check.',
      objective: 'Compare the delivery, school, cart and print records, then prove what the pantry total should say.',
      clue: 'Pip recorded eighteen jars leaving the bee yard, four unloaded at the school and fourteen returned to the pantry.',
      character: 'Start with the delivery count. Then compare the school, cart and print records to work out whether they counted the same jars at different stages.',
      prompts: [
        'Use the Evidence folio with the Official pantry tally to check what the pantry counted.',
        'Use the Evidence folio with the Dispatch sheet to confirm the starting load.',
        'Use the Evidence folio with the Weight docket to check the full load.',
        'Use the Evidence folio with the Seal roll to check the sealed jar count.',
        'Use the Evidence folio with the Transfer slip to check the school delivery.',
        'Use the Evidence folio with the Meal ticket to account for the school jars.',
        'Use the Evidence folio with the Batch plan to check how the school used the jars.',
        'Use the Evidence folio with the Cart manifest to trace the full route.',
        'Use the Evidence folio with the Wheel ruts to check when the cart unloaded.',
        'Use the Evidence folio with the Honey stall book to rule out a market stop.',
        'Use the Evidence folio with the Original press copy to recover the first total.',
        'Use the Evidence folio with the Delayed transfer copy to file the correction.',
      ],
      firstCompletion: 'Fourteen is the number left at the pantry after the cart’s last stop, not the number delivered.',
      completion: 'The evidence now explains the whole delivery: eighteen jars left the bee yard, four went to the school and fourteen stayed at the pantry. You file the complete correction.',
    },
  ] as const)('keeps $shareWord content clear for a fresh player', (testCase) => {
    const settings = parseShareWord(testCase.shareWord);
    const selected = selectFixedAdventure(settings);
    const view = storyView(selected.pack, settings);
    const authoredText = [
      ...selected.pack.clues.flatMap(({ text }) => text),
      ...selected.pack.characters.flatMap(({ conversations = [] }) =>
        conversations.flatMap(({ response }) => response)),
    ].map((part) => typeof part === 'string' ? part : resolveProse(selected.pack, [part]));
    const firstPuzzle = selected.pack.puzzles[0];
    const finalPuzzle = selected.pack.puzzles.at(-1)!;

    expect(view.introduction).toBe(testCase.introduction);
    expect(view.objective).toBe(testCase.objective);
    expect(authoredText).toContain(testCase.clue);
    expect(authoredText).toContain(testCase.character);
    expect(selected.pack.puzzles.map(({ prompt }) => resolveProse(selected.pack, prompt)))
      .toEqual(testCase.prompts);
    expect(resolveProse(selected.pack, firstPuzzle.completion)).toBe(testCase.firstCompletion);
    expect(resolveProse(selected.pack, finalPuzzle.completion)).toBe(testCase.completion);
  });

  it('renders clear Borrowed Honey Ledger guidance', () => {
    const target = document.createElement('main');
    const commands = [
      'talk to Mina Wren about the pantry count',
      ...alteredShortCommands,
    ] as const;

    renderPlayScreen(target, parseShareWord('alteredledger-short'), {
      commands,
      commandModes: commands.map(() => 'content'),
    });

    expect(target.querySelector('.play-log')?.textContent).toContain(
      'Start at the Pantry office. The shelf count covers only the jars still there, so compare it with the delivery and school records before changing the total.',
    );
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(
      /\b(?:an?|the) item\b|\bsomething\b|\bsome evidence\b/i,
    );
  });

  it('keeps every Borrowed Honey short choice branch on the same proof and identity', () => {
    const selected = selectFixedAdventure(parseShareWord('alteredledger-short'));
    const world = { ...selected.world, names: worldNamesFrom(selected.pack, selected.world) };
    const earlyChoices = ['Hear Clara out', 'Keep to the records'] as const;
    const handlingChoices = ['Let Clara explain', 'Ask for the bare facts'] as const;
    const treatments = [
      ['Give Clara room to put it right', 'Clara is thanked for naming the mistake'],
      ['Keep the correction formal', 'Clara completes the correction under the usual record checks'],
    ] as const;

    expect(checkWinnability(selected.world)).toMatchObject({
      winnable: true,
      unreachableStepIds: [],
      canGetStuck: false,
    });
    expect(selected.id).toBe('altered-ledger-short');
    expect(selected.shareWord).toBe('alteredledger-short');
    expect(selected.plot.endingIds).toEqual([
      'ledger-set-right-short',
      'ledger-set-right-short-room',
      'ledger-set-right-short-formal',
    ]);
    expect(selected.proof.endingVariants?.map(({ endingId }) => endingId))
      .toEqual(['ledger-set-right-short-room', 'ledger-set-right-short-formal']);

    for (const early of earlyChoices) {
      for (const handling of handlingChoices) {
        for (const [treatment, endingTone] of treatments) {
          const commands = alteredShortCommands.map((command) =>
            command.includes('Hear Clara out') ? `talk to Mina Wren about ${early}`
              : command.includes('Let Clara explain') ? `talk to Clara Cobb about ${handling}`
                : command.includes('Give Clara room') ? `talk to Nell Mallow about ${treatment}`
                  : command);
          const state = replayCommands(world, commands, commands.map(() => 'content'));
          const view = storyView(selected.pack, selected.settings, state);

          expect(state.goalReached).toBe(true);
          expect(view.ending).toContain(endingTone);
          expect(view.objective).toBe(selected.proof.objective.text);
          expect(selected.proof.facts.every(({ sourceStepId }) =>
            state.stepsDone.includes(sourceStepId))).toBe(true);
          expect(commands.every((command) =>
            !/(?:relationship score|morality|prediction|hear-clara-out|let-clara-explain)/i.test(command)))
            .toBe(true);
        }
      }
    }
  });

  it('keeps every Borrowed Honey medium choice branch on the same proof and identity', () => {
    const selected = selectFixedAdventure(parseShareWord('alteredledger-medium'));
    const world = { ...selected.world, names: worldNamesFrom(selected.pack, selected.world) };
    const earlyChoices = ['Hear Clara out', 'Keep to the records'] as const;
    const handlingChoices = [
      'Ask for Nell’s full account',
      'Keep Nell to the record facts',
    ] as const;
    const treatments = [
      ['Give Clara room to put it right', 'Clara is thanked for explaining the delay'],
      ['Keep the correction formal', 'Clara completes the correction through the usual record checks'],
    ] as const;

    expect(checkWinnability(selected.world)).toMatchObject({
      winnable: true,
      unreachableStepIds: [],
      canGetStuck: false,
    });
    expect(selected.id).toBe('altered-ledger-medium');
    expect(selected.shareWord).toBe('alteredledger-medium');
    expect(selected.plot.endingIds).toHaveLength(3);
    expect(selected.proof.endingVariants).toHaveLength(2);

    for (const early of earlyChoices) {
      for (const handling of handlingChoices) {
        for (const [treatment, endingTone] of treatments) {
          const commands = withBorrowedHoneyChoices(
            alteredMediumCommands,
            early,
            handling,
            treatment,
          );
          const state = replayCommands(world, commands, commands.map(() => 'content'));
          const view = storyView(selected.pack, selected.settings, state);

          expect(state.goalReached).toBe(true);
          expect(view.ending).toContain(endingTone);
          expect(view.objective).toBe(selected.proof.objective.text);
          expect(selected.proof.facts.every(({ sourceStepId }) =>
            state.stepsDone.includes(sourceStepId))).toBe(true);
        }
      }
    }
  }, 15_000);

  it('keeps every Borrowed Honey long choice branch on the same proof and identity', () => {
    const selected = selectFixedAdventure(parseShareWord('alteredledger-long'));
    const world = { ...selected.world, names: worldNamesFrom(selected.pack, selected.world) };
    const earlyChoices = ['Hear Clara out', 'Keep to the records'] as const;
    const handlingChoices = [
      'Ask for Nell’s full account',
      'Keep Nell to the record facts',
    ] as const;
    const treatments = [
      ['Give Clara room to put it right', 'Clara is thanked for explaining the delayed transfer'],
      ['Keep the correction formal', 'Clara completes the correction through the usual record checks'],
    ] as const;

    expect(checkWinnability(selected.world)).toMatchObject({
      winnable: true,
      unreachableStepIds: [],
      canGetStuck: false,
    });
    expect(selected.id).toBe('altered-ledger-long');
    expect(selected.shareWord).toBe('alteredledger-long');
    expect(selected.plot.endingIds).toHaveLength(3);
    expect(selected.proof.endingVariants).toHaveLength(2);

    for (const early of earlyChoices) {
      for (const handling of handlingChoices) {
        for (const [treatment, endingTone] of treatments) {
          const commands = withBorrowedHoneyChoices(
            alteredLongCommands,
            early,
            handling,
            treatment,
          );
          const state = replayCommands(world, commands, commands.map(() => 'content'));
          const view = storyView(selected.pack, selected.settings, state);

          expect(state.goalReached).toBe(true);
          expect(view.ending).toContain(endingTone);
          expect(view.objective).toBe(selected.proof.objective.text);
          expect(selected.proof.facts.every(({ sourceStepId }) =>
            state.stepsDone.includes(sourceStepId))).toBe(true);
        }
      }
    }
  }, 30_000);

  it.each(['medium', 'long'] as const)(
    'keeps Borrowed Honey %s choices in public PlayState through undo and replay',
    (length) => {
      const selected = selectFixedAdventure(parseShareWord(`alteredledger-${length}`));
      const world = {
        ...selected.world,
        names: worldNamesFrom(selected.pack, selected.world),
      };
      const opened = playCommand(world, startPlay(world), 'talk to Mina Wren');
      const chosen = playCommand(
        world,
        opened.state,
        'talk to Mina Wren about Hear Clara out',
      );
      const rejected = playCommand(
        world,
        chosen.state,
        'talk to Mina Wren about Keep to the records',
      );
      const undone = playCommand(world, chosen.state, 'undo');
      const replayed = replayCommands(
        world,
        [
          'talk to Mina Wren',
          'talk to Mina Wren about Hear Clara out',
        ],
        ['content', 'content'],
      );

      expect(chosen.state.stepsDone).toContain('hear-clara-out');
      expect(rejected.state).toBe(chosen.state);
      expect(undone.state).toEqual(opened.state);
      expect(replayed).toEqual(chosen.state);
    },
  );

  it.each([
    {
      length: 'medium',
      commands: alteredMediumCommands,
      people: [
        'Mina said Clara should explain the filing sequence',
        'Nell said Clara’s school form arrived after the first collection',
        'Clara said she wanted to explain the late transfer',
      ],
      scene: 'Clara has left the delayed school form open beside her working sums',
      conversation: 'Nell’s account matches the delayed collection.',
      ending: 'Clara is thanked for explaining the delay',
    },
    {
      length: 'long',
      commands: alteredLongCommands,
      people: [
        'Mina said Clara should explain the delayed form',
        'Nell said the first messenger left before the four-jar transfer was signed',
        'Clara said she wanted to explain the delayed transfer',
      ],
      scene: 'Clara has set the delayed transfer beside her sums and the route records',
      conversation: 'Nell’s account matches the delivery route.',
      ending: 'Clara is thanked for explaining the delayed transfer',
    },
  ] as const)(
    'renders connected Borrowed Honey $length consequences',
    ({
      length, commands, people, scene, conversation, ending,
    }) => {
      const route = withBorrowedHoneyChoices(
        commands,
        'Hear Clara out',
        'Ask for Nell’s full account',
        'Give Clara room to put it right',
      );
      const studyIndex = route.indexOf('go Cobb study');
      const choiceTarget = document.createElement('main');
      const schoolIndex = commands.indexOf('go School kitchen');
      const schoolUseIndex = commands.indexOf('use Evidence folio', schoolIndex);
      const unavailableCommands = [
        ...commands.slice(0, schoolUseIndex + 1),
        'talk to Nell Mallow about Ask for Nell’s full account',
      ];
      const unavailableTarget = document.createElement('main');
      const sceneTarget = document.createElement('main');
      const target = document.createElement('main');

      renderPlayScreen(choiceTarget, parseShareWord(`alteredledger-${length}`), {
        commands: ['talk to Mina Wren'],
        commandModes: ['content'],
      });
      renderPlayScreen(unavailableTarget, parseShareWord(`alteredledger-${length}`), {
        commands: unavailableCommands,
        commandModes: unavailableCommands.map(() => 'content'),
      });
      renderPlayScreen(sceneTarget, parseShareWord(`alteredledger-${length}`), {
        commands: route.slice(0, studyIndex + 1),
        commandModes: route.slice(0, studyIndex + 1).map(() => 'content'),
      });
      renderPlayScreen(target, parseShareWord(`alteredledger-${length}`), {
        commands: route,
        commandModes: route.map(() => 'content'),
      });

      const text = target.textContent ?? '';
      const involved = target.querySelector('.play-people-involved')?.textContent ?? '';
      const choiceButtons = [
        ...choiceTarget.querySelectorAll<HTMLButtonElement>('.play-conversation-topic'),
      ];
      expect(choiceButtons.map(({ textContent }) => textContent)).toEqual(
        expect.arrayContaining(['Hear Clara out', 'Keep to the records']),
      );
      expect(choiceButtons.every((button) =>
        button.getAttribute('aria-label')?.startsWith('Ask Mina Wren about '))).toBe(true);
      expect(unavailableTarget.querySelector('.play-log')?.lastElementChild?.textContent)
        .toContain('Nell Mallow does not know about that.');
      expect(unavailableTarget.querySelector('.play-people-involved')?.textContent)
        .not.toContain('Nell said Clara’s school form');
      expect(involved).toEqual(expect.stringContaining(people[0]));
      expect(involved).toEqual(expect.stringContaining(people[1]));
      expect(involved).toEqual(expect.stringContaining(people[2]));
      expect(involved).not.toMatch(/separate records should be checked|school signed for four|usual record checks/i);
      expect(sceneTarget.querySelector('.play-description')?.textContent).toContain(scene);
      expect(target.querySelector('.play-log')?.textContent).toContain(conversation);
      expect(target.querySelector('.play-authored-ending')?.textContent).toContain(ending);
      expect(text).not.toMatch(
        /relationship score|morality|predict|hear-clara-out|let-nell-explain|clara-treatment|choice \d/i,
      );
    },
    30_000,
  );

  it('keeps the existing Borrowed Honey short completed save route working', () => {
    const settings = parseShareWord('alteredledger-short');
    const selected = selectFixedAdventure(settings);
    const save = createSave(
      'Borrowed Honey before Character choices',
      settings,
      [...alteredShortLegacyCommands],
      new Date('2026-12-12T00:00:00.000Z'),
      alteredShortLegacyCommands.map(() => 'content'),
    );
    const resumed = importSaveFile(exportSaveFile(save));
    const world = { ...selected.world, names: worldNamesFrom(selected.pack, selected.world) };
    const state = replayCommands(
      world,
      resumed.commands,
      resumed.commandModes,
    );
    const view = storyView(selected.pack, settings, state);

    expect(state.goalReached).toBe(true);
    expect(view.ending).toBe(
      'Idris Bloom delivered eighteen honey jars. Nell Mallow received four at the school kitchen, and fourteen jars stayed at the pantry. Clara Cobb changed the Official pantry tally from eighteen to fourteen before she added the school transfer. You file the corrected record: eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
    );
    expect(view.ending).not.toMatch(/thanked|usual record checks/);
  });

  it.each([
    {
      shareWord: 'Altered Ledger Short',
      id: 'altered-ledger-short',
      commands: alteredShortCommands,
      placeCount: 8,
      stepCount: 4,
      objective: 'Work out why the pantry total and the delivery total disagree, then file the correct count and transfer.',
      ending: 'You file the corrected record: eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
    },
    {
      shareWord: 'Altered Ledger Medium',
      id: 'altered-ledger-medium',
      commands: alteredMediumCommands,
      placeCount: 16,
      stepCount: 8,
      objective: 'Compare the delivery and school records, trace the cart, and prove the correct total before fixing the pantry record.',
      ending: 'Eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
    },
    {
      shareWord: 'Altered Ledger Long',
      id: 'altered-ledger-long',
      commands: alteredLongCommands,
      placeCount: 24,
      stepCount: 12,
      objective: 'Compare the delivery, school, cart and print records, then prove what the pantry total should say.',
      ending: 'The correction proves that eighteen jars left the bee yard, four went to the school, and fourteen stayed at the pantry.',
    },
  ] as const)('round-trips $shareWord through share, link and save resume', (
    testCase,
  ) => {
    const settings = parseShareWord(testCase.shareWord);
    const selected = selectFixedAdventure(settings);
    const encoded = encodeShareWord(settings);
    const link = createAdventureLink(settings, 'https://example.com/game/?ignored=true');
    const save = createSave(
      `${testCase.shareWord} solved`,
      settings,
      [...testCase.commands],
      new Date('2026-12-12T00:00:00.000Z'),
      testCase.commands.map(() => 'content'),
    );
    const resumed = importSaveFile(exportSaveFile(save));
    const target = document.createElement('main');

    expect(parseShareWord(encoded)).toEqual(settings);
    expect(new URL(link).searchParams.get('adventure')).toBe(encoded);
    expect(selected.id).toBe(testCase.id);
    expect(selected.world.places).toHaveLength(testCase.placeCount);
    expect(selected.world.solution.steps.filter(({ choiceId }) => choiceId === undefined))
      .toHaveLength(testCase.stepCount);
    expect(resumed.settings).toEqual(settings);
    expect(renderPlayScreen(target, resumed.settings, {
      commands: resumed.commands,
      commandModes: resumed.commandModes,
    })).toBe(true);
    expect(target.textContent).toContain(`Objective: ${testCase.objective}`);
    expect(target.textContent).toContain(testCase.ending);
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expectReadableRenderedCopy(target);
  }, 15_000);
});
