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
