// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  createNewAdventureSettings,
  encodeShareWord,
  parseShareWord,
  type RandomValueSource,
} from './adventure-settings';
import { createAdventureLink } from './share-links';
import { renderPlayScreen } from './play-screen';
import { createSave, exportSaveFile, importSaveFile } from './saves';
import { adventurePack, generateAdventureWorld } from './generate-world';
import { worldNamesFrom } from './content/world-names';
import { storyView } from './content/story';
import { replayCommands } from './engine/play';
import {
  selectFixedAdventure,
  validateFixedAdventure,
} from './fixed-adventures';

const fixedSource: RandomValueSource = {
  getRandomValues(array) {
    array[0] = 0;
    return array;
  },
};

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

describe('fixed Adventures', () => {
  it('selects a single fixed Adventure without drawing a seed', () => {
    const fixedOnly = createNewAdventureSettings(
      'short',
      {
        getRandomValues() {
          throw new Error('A fixed Adventure must not assemble a seed.');
        },
      },
      'cosy-mystery',
    );

    expect(fixedOnly.catalogueId).toBe('silver-teapot-short');
  });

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
          factIds: [...selected.proof.ending.factIds, 'polished-by-starlight'],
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
    ['short', 'silverteapotshort'],
    ['medium', 'silverteapotmedium'],
    ['long', 'silverteapotlong'],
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
    const world = generateAdventureWorld(settings);
    const pack = adventurePack(settings);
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
      const world = generateAdventureWorld(resumed.settings);
      const pack = adventurePack(resumed.settings);
      const named = { ...world, names: worldNamesFrom(pack, world) };
      const state = replayCommands(named, resumed.commands, resumed.commandModes);

      expect(resumed.settings).toEqual(settings);
      expect(state.goalReached).toBe(true);
      expect(storyView(pack, resumed.settings, state).ending?.toLowerCase()).toContain('teapot');
    },
    15_000,
  );
});
