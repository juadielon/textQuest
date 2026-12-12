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
import { replayCommands } from './engine/play';
import { storyView } from './content/story';
import { worldNamesFrom } from './content/world-names';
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
  it('selects the complete Silver Teapot short Adventure', () => {
    const settings = createNewAdventureSettings(
      'short',
      fixedSource,
      'cosy-mystery',
    );
    const selected = selectFixedAdventure(settings);

    expect(selected.id).toBe('silver-teapot-short');
    expect(selected.settings).toEqual(settings);
    expect(selected.plot.id).toBe('silver-teapot-short');
    expect(selected.world.places).toHaveLength(8);
    expect(selected.world.solution.steps).toHaveLength(4);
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

  it('round-trips the fixed Adventure through its share word and link', () => {
    const settings = createNewAdventureSettings(
      'short',
      fixedSource,
      'cosy-mystery',
    );
    const word = encodeShareWord(settings);
    const link = createAdventureLink(settings, 'https://example.com/game/?ignored=true');

    expect(word).toBe('silverteapotshort');
    expect(parseShareWord('Silver Teapot Short')).toEqual(settings);
    expect(new URL(link).searchParams.get('adventure')).toBe(word);
    expect(selectFixedAdventure(parseShareWord(word))).toEqual(selectFixedAdventure(settings));
  });

  it('plays the fixed Silver Teapot route to its authored Ending', () => {
    const settings = createNewAdventureSettings(
      'short',
      fixedSource,
      'cosy-mystery',
    );
    const commands = [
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
    ];
    const target = document.createElement('main');

    expect(renderPlayScreen(target, settings, {
      commands,
      commandModes: commands.map(() => 'content'),
    })).toBe(true);
    expect(target.textContent).toContain(
      'Objective: Prove who borrowed the Silver Teapot and why, find it and return it.',
    );
    expect(target.textContent).toContain(
      'Mabel borrowed the Silver Teapot to repair its loose spout.',
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
  });

  it('keeps the fixed identity and Ending through save and resume', () => {
    const settings = createNewAdventureSettings(
      'short',
      fixedSource,
      'cosy-mystery',
    );
    const commands = [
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
    ];
    const save = createSave(
      'Silver Teapot solved',
      settings,
      commands,
      new Date('2026-12-12T00:00:00.000Z'),
      commands.map(() => 'content'),
    );
    const resumed = importSaveFile(exportSaveFile(save));
    const target = document.createElement('main');

    expect(resumed.settings).toEqual(settings);
    expect(renderPlayScreen(target, resumed.settings, {
      commands: resumed.commands,
      commandModes: resumed.commandModes,
    })).toBe(true);
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
  });
});
