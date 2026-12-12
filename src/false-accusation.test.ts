// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  encodeShareWord,
  parseShareWord,
  type AdventureSettings,
} from './adventure-settings';
import { selectFixedAdventure } from './fixed-adventures';
import { renderPlayScreen } from './play-screen';
import { createSave, exportSaveFile, importSaveFile } from './saves';
import { createAdventureLink } from './share-links';

const shortCommands = [
  'take Accusation card',
  'go Cake tent',
  'go Records desk',
  'use Accusation card',
  'go Witness bench',
  'go Wash room',
  'take Jam cloth',
  'use Jam cloth',
  'go Tool cupboard',
  'take Table hook',
  'go Folding-table bay',
  'use Table hook',
  'go Judging table',
  'use Silver spoon',
] as const;

const mediumCommands = [
  'take Accusation card',
  'go Cake tent',
  'go Records hall',
  'use Accusation card',
  'go Clock lane',
  'go Bicycle shed',
  'use Accusation card',
  'go Kitchen lane',
  'go Wash tent',
  'take Jam cloth',
  'go Drying rack',
  'use Jam cloth',
  'go Equipment yard',
  'go Hinge bench',
  'use Jam cloth',
  'go Tool store',
  'take Table hook',
  'go Folding-table bay',
  'use Table hook',
  'go Pantry',
  'take Pantry sheet',
  'go Display aisle',
  'use Pantry sheet',
  'go Evidence room',
  'take Evidence folio',
  'use Evidence folio',
  'go Judging table',
  'use Silver spoon',
] as const;

const longCommands = [
  'take Accusation card',
  'go Cake tent',
  'go Records office',
  'use Accusation card',
  'go Clock lane',
  'go Bicycle shed',
  'use Accusation card',
  'go Witness bench',
  'go Route map kiosk',
  'go Allotment gate',
  'use Accusation card',
  'go Village green',
  'go Pantry',
  'take Key register',
  'go Storage office',
  'use Key register',
  'go Cutlery cabinet',
  'go Serving hatch',
  'use Key register',
  'go Access ledger room',
  'go Lock cupboard',
  'use Key register',
  'go Cleaning alcove',
  'go Village green',
  'go Wash tent',
  'take Jam cloth',
  'go Drying rack',
  'use Jam cloth',
  'go Display aisle',
  'take Table photograph',
  'go Equipment yard',
  'use Table photograph',
  'go Hinge bench',
  'use Table photograph',
  'go Tool store',
  'take Table hook',
  'go Folding-table bay',
  'use Table hook',
  'go Evidence room',
  'take Evidence folio',
  'use Evidence folio',
  'go Judging table',
  'use Silver spoon',
] as const;

function roundTripSave(settings: AdventureSettings, commands: readonly string[]) {
  const save = createSave(
    `${settings.length} false accusation`,
    settings,
    commands,
    new Date('2026-12-12T00:00:00.000Z'),
    commands.map(() => 'content'),
  );
  return importSaveFile(exportSaveFile(save));
}

describe('false-accusation Adventures', () => {
  it('plays the fixed short route to a proved and fair reveal', () => {
    const settings = parseShareWord('falseaccusationshort');
    const selected = selectFixedAdventure(settings);
    const commands = shortCommands;
    const resumed = roundTripSave(settings, commands);
    const target = document.createElement('main');

    expect(selected.id).toBe('false-accusation-short');
    expect(selected.world.places).toHaveLength(8);
    expect(selected.world.solution.steps).toHaveLength(4);
    expect(encodeShareWord(settings)).toBe('falseaccusation-short');
    expect(new URL(createAdventureLink(
      settings,
      'https://example.com/game/?old=true',
    )).searchParams.get('adventure')).toBe('falseaccusation-short');
    expect(resumed.settings).toEqual(settings);
    expect(renderPlayScreen(target, resumed.settings, {
      commands: resumed.commands,
      commandModes: resumed.commandModes,
    })).toBe(true);
    expect(target.textContent).toContain(
      'Objective: Clear Ada Quill of the missing-spoon accusation and prove how the spoon ended up beneath the table.',
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(target.textContent).toContain(
      'Ada left before the spoon was last counted, the jam trail led under the loose table, and the spoon was still in the cake tent.',
    );
  });

  it('converges two evidence threads in the fixed medium route', () => {
    const settings = parseShareWord('falseaccusationmedium');
    const selected = selectFixedAdventure(settings);
    const commands = mediumCommands;
    const resumed = roundTripSave(settings, commands);
    const target = document.createElement('main');

    expect(selected.id).toBe('false-accusation-medium');
    expect(selected.world.places).toHaveLength(16);
    expect(selected.world.solution.steps).toHaveLength(8);
    expect(encodeShareWord(settings)).toBe('falseaccusation-medium');
    expect(new URL(createAdventureLink(
      settings,
      'https://example.com/game/?old=true',
    )).searchParams.get('adventure')).toBe('falseaccusation-medium');
    expect(resumed.settings).toEqual(settings);
    expect(renderPlayScreen(target, resumed.settings, {
      commands: resumed.commands,
      commandModes: resumed.commandModes,
    })).toBe(true);
    expect(target.textContent).toContain(
      'Objective: Clear Ada Quill by joining the timing evidence and the table-movement trail, then prove the explanation.',
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(target.textContent).toContain(
      'Ada’s signed route and the later spoon count break the timing claim, while the cloth, rail marks and empty pantry point to the loose table.',
    );
  }, 20_000);

  it('converges timing, access and object trails in the fixed long route', () => {
    const settings = parseShareWord('falseaccusationlong');
    const selected = selectFixedAdventure(settings);
    const commands = longCommands;
    const resumed = roundTripSave(settings, commands);
    const target = document.createElement('main');

    expect(selected.id).toBe('false-accusation-long');
    expect(selected.world.places).toHaveLength(24);
    expect(selected.world.solution.steps).toHaveLength(12);
    expect(encodeShareWord(settings)).toBe('falseaccusation-long');
    expect(new URL(createAdventureLink(
      settings,
      'https://example.com/game/?old=true',
    )).searchParams.get('adventure')).toBe('falseaccusation-long');
    expect(resumed.settings).toEqual(settings);
    expect(renderPlayScreen(target, resumed.settings, {
      commands: resumed.commands,
      commandModes: resumed.commandModes,
    })).toBe(true);
    expect(target.textContent).toContain(
      'Objective: Test Mr Bramble’s accusation across the timing, access and table-movement evidence, recover the spoon and clear Ada Quill.',
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(target.textContent).toContain(
      'The timing thread places Ada away, the access records rule out a carried spoon, and the jam marks with the tested rail recover the spoon from under the table.',
    );
  }, 20_000);

  it('uses one Story purpose and proves every Ending fact in all lengths', () => {
    const adventures = [
      'falseaccusationshort',
      'falseaccusationmedium',
      'falseaccusationlong',
    ].map((word) => selectFixedAdventure(parseShareWord(word)));

    expect(adventures.map(({ proof }) => proof.storyPurpose.text)).toEqual([
      'Clear Ada Quill of a false accusation and prove how the missing spoon ended up.',
      'Clear Ada Quill of a false accusation and prove how the missing spoon ended up.',
      'Clear Ada Quill of a false accusation and prove how the missing spoon ended up.',
    ]);
    for (const { proof } of adventures) {
      const factIds = proof.facts.map(({ id }) => id);
      expect(proof.ending.parts.every(
        (part) => JSON.stringify(part.factIds) === JSON.stringify(factIds),
      )).toBe(true);
    }
  }, 20_000);
});
