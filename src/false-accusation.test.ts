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

function expectReadableRenderedCopy(target: HTMLElement): void {
  expect(target.textContent).not.toMatch(
    /\b(?:an?|the) item\b|\bits an item\b|\b(?:an?|the) something\b|\bits something\b|\bsome evidence\b|\bsomewhere (?:hook|bay|stand)\b/i,
  );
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
      'Mr Bramble has accused Ada Quill of stealing the preserve fair’s silver judging spoon.',
    );
    expect(target.textContent).toContain(
      'Objective: Check Mr Bramble’s claim, find out what happened to the spoon and give the judges enough proof to rule fairly.',
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(target.textContent).toContain(
      'The judges compare the spoon with the signed count and clear Ada.',
    );
    expect(target.textContent).toContain(
      'The signed count shows the spoon was still at the cake tent after Ada left.',
    );
    expectReadableRenderedCopy(target);
  });

  it('renders a clear Marmalade Spoon Character lead', () => {
    const settings = parseShareWord('falseaccusationshort');
    const target = document.createElement('main');
    const commands = [
      'take Accusation card',
      'go Cake tent',
      'talk to Mr Bramble about his claim',
      ...shortCommands.slice(2),
    ] as const;

    renderPlayScreen(target, settings, {
      commands,
      commandModes: commands.map(() => 'content'),
    });

    expect(target.querySelector('.play-log')?.textContent).toContain(
      'Take the Accusation card to the Records desk. The written times there will show whether my claim makes sense.',
    );
    expect(target.querySelector('.play-log')?.textContent).not.toMatch(
      /\b(?:an?|the) item\b|\bsomething\b|\bsomewhere\b|\bsome evidence\b/i,
    );
  });

  it.each([
    ['falseaccusationshort', shortCommands.slice(0, 5),
      'Kit saw an object slide towards the folding table after Ada had already left the lane.',
      'jam cloth'],
    ['falseaccusationlong', longCommands.slice(0, 33),
      'The measured hinge matches the later angle and shows how a round spoon could roll.',
      'rail gap'],
  ])('explains a new Clue without revealing a hidden name in %s', (word, commands, explanation, hidden) => {
    const target = document.createElement('main');
    renderPlayScreen(target, parseShareWord(word), {
      commands,
      commandModes: commands.map(() => 'content'),
    });

    const response = target.querySelector('.play-entry:last-child p:not(.play-typed)')?.textContent;
    expect(response).toContain(explanation);
    expect(response?.toLowerCase()).not.toContain(hidden);
    expect(response).not.toMatch(/\bsomething\b|\bsome evidence\b/i);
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
      'Mr Bramble has accused Ada Quill of taking the judging spoon from the cake tent.',
    );
    expect(target.textContent).toContain(
      'Objective: Check Ada’s route and how the spoon left the display, recover it, and give the judges enough evidence for a fair ruling.',
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(target.textContent).toContain(
      'You return the spoon and explain the evidence. The judges clear Ada because the timing and table records do not support Mr Bramble’s claim.',
    );
    expect(target.textContent).toContain(
      'The signed route and later count show Ada had left before the spoon went missing.',
    );
    expectReadableRenderedCopy(target);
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
      'Mr Bramble has accused Ada Quill of taking the preserve fair’s silver judging spoon.',
    );
    expect(target.textContent).toContain(
      'Objective: Check Ada’s movements, the storage routes and the table marks, recover the spoon, and give the judges enough evidence for a fair ruling.',
    );
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
    expect(target.textContent).toContain(
      'You return the spoon and ask for a ruling. The judges clear Ada because all three lines of evidence contradict Mr Bramble’s accusation.',
    );
    expect(target.textContent).toContain(
      'Ada’s signed route puts her away before the last count.',
    );
    expectReadableRenderedCopy(target);
  }, 20_000);

  it('uses one Story purpose and proves every Ending fact in all lengths', () => {
    const adventures = [
      'falseaccusationshort',
      'falseaccusationmedium',
      'falseaccusationlong',
    ].map((word) => selectFixedAdventure(parseShareWord(word)));

    expect(adventures.map(({ proof }) => proof.storyPurpose.text)).toEqual([
      'Test the accusation against Ada, establish what happened to the spoon and give the judges enough evidence to rule fairly.',
      'Test the accusation against Ada, establish what happened to the spoon and give the judges enough evidence to rule fairly.',
      'Test the accusation against Ada, establish what happened to the spoon and give the judges enough evidence to rule fairly.',
    ]);
    for (const { proof } of adventures) {
      const factIds = proof.facts.map(({ id }) => id);
      expect(proof.ending.parts.every(
        (part) => JSON.stringify(part.factIds) === JSON.stringify(factIds),
      )).toBe(true);
    }
  }, 20_000);

  it('gives one supported action for evidence checks and final rulings', () => {
    const adventures = [
      'falseaccusationshort',
      'falseaccusationmedium',
      'falseaccusationlong',
    ].map((word) => selectFixedAdventure(parseShareWord(word)));

    for (const adventure of adventures) {
      const prompts = adventure.pack.puzzles.map(({ prompt }) => prompt.join(' '));
      expect(prompts.some((prompt) =>
        /^(Compare|Check .+ against|Put .+ together)/.test(prompt)
      )).toBe(false);
      expect(prompts.at(-1)).toContain('Use the Silver spoon');
    }

    const allProse = JSON.stringify(adventures.map(({ pack }) => pack));
    expect(allProse).not.toMatch(/\bsomething silver\b/i);
  });
});
