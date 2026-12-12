// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  createNewAdventureSettings,
  encodeShareWord,
  parseShareWord,
  type RandomValueSource,
} from './adventure-settings';
import { createAdventureLink } from './share-links';
import { resolveProse, storyView } from './content/story';
import { replayCommands } from './engine/play';
import { renderPlayScreen } from './play-screen';
import { createSave, exportSaveFile, importSaveFile } from './saves';
import { worldNamesFrom } from './content/world-names';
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

const alteredShortCommands = [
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

describe('fixed Adventures', () => {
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
      expect(selected.world.solution.steps).toHaveLength(stepCount);
      expect(() => validateFixedAdventure(selected)).not.toThrow();
    },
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
    expect(selected.world.solution.steps).toHaveLength(stepCount);
    expect(() => validateFixedAdventure(selected)).not.toThrow();
  });

  it.each([
    {
      input: 'Bramble Bell Short',
      id: 'bramble-bell-short',
      places: 8,
      steps: 4,
      commands: brambleBellShortCommands,
      objective: 'Test the loud motives, trace the missing handbell, prove why Kit moved it and ring it at the tea.',
      ending: 'Ada needed the bell on time, Oswin could not sell it, and Lottie had already corrected the programmes.',
    },
    {
      input: 'Bramble Bell Medium',
      id: 'bramble-bell-medium',
      places: 16,
      steps: 8,
      commands: brambleBellMediumCommands,
      objective: 'Test each motive, follow the bell to Kit’s repair, recover it and explain the proof at the tea.',
      ending: 'The three loud motives fail on separate evidence, then the repair trail, witness and splinter converge on Kit.',
    },
    {
      input: 'Bramble Bell Long',
      id: 'bramble-bell-long',
      places: 24,
      steps: 12,
      commands: brambleBellLongCommands,
      objective: 'Test all three motives, converge the repair evidence on Kit, recover the bell and present the safe ending at tea.',
      ending: 'Ada’s timing, Oswin’s accounts and Lottie’s printing each survive the first suspicion and then clear it.',
    },
  ])('round-trips the $input identity, proof and Ending', ({
    input, id, places, steps, commands, objective, ending,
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
    expect(selected.world.solution.steps).toHaveLength(steps);
    expect(state.goalReached).toBe(true);
    expect(story.objective).toBe(objective);
    expect(story.ending).toContain(ending);
  }, 30_000);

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
    {
      shareWord: 'disruptedevent-short',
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
    ({ shareWord, commands }) => {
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
      expect(view.ending).toBe(resolveProse(
        selected.pack,
        selected.pack.endings.find(({ id }) => id === selected.proof.ending.endingId)!.text,
      ));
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
      'Objective: Prove who borrowed the Silver Teapot and why, find it and return it.',
    );
    expect(target.textContent).toContain(
      'Mabel borrowed the Silver Teapot to repair its loose spout.',
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
  });

  it.each([
    [
      'medium',
      'Prove who borrowed the teapot, settle the sale rumour, trace its repair and storage, then verify and return it.',
      'the auction rumour was wrong',
    ],
    [
      'long',
      'Prove the loan, test the rumours, follow the repair and handover, identify the genuine teapot and return it.',
      'Mabel signed for the teapot and had Mrs Finch’s permission.',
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
        'Compare the Carbon correction copy with Clara’s filing memo, or use the Carbon correction copy to file the correction.',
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
        'Compare the Evidence folio with the Official pantry tally. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Dispatch sheet. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Weight docket. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Transfer slip. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Meal ticket. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Cart manifest. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Original press copy. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Correction counterfoil, or use the Evidence folio to file the correction.',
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
        'Compare the Evidence folio with the Official pantry tally. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Dispatch sheet. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Weight docket. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Seal roll. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Transfer slip. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Meal ticket. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Batch plan. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Cart manifest. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Wheel ruts. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Honey stall book. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Original press copy. You can also use the Evidence folio.',
        'Compare the Evidence folio with the Delayed transfer copy, or use the Evidence folio to file the correction.',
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
      ending: 'The records now agree: eighteen honey jars arrived, four went to the school kitchen, and fourteen stayed at the pantry.',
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
    expect(selected.world.solution.steps).toHaveLength(testCase.stepCount);
    expect(resumed.settings).toEqual(settings);
    expect(renderPlayScreen(target, resumed.settings, {
      commands: resumed.commands,
      commandModes: resumed.commandModes,
    })).toBe(true);
    expect(target.textContent).toContain(`Objective: ${testCase.objective}`);
    expect(target.textContent).toContain(testCase.ending);
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
  }, 15_000);
});
