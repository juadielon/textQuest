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
import { storyView } from './content/story';
import { worldNamesFrom } from './content/world-names';
import { playCommand, replayCommands, startPlay } from './engine/play';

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

const choiceCases = [
  {
    shareWord: 'falseaccusationshort',
    commands: shortCommands,
    finalChoiceAfter: 5,
    treatmentCharacter: 'Kit',
    treatmentChoices: [
      'Include Ada in the ruling', 'Let the ruling stay formal',
    ],
    sceneText: 'Ada’s account keeps the room from settling on a culprit',
    treatmentProse: 'Bring Ada into the explanation.',
  },
  {
    shareWord: 'falseaccusationmedium',
    commands: mediumCommands,
    finalChoiceAfter: 15,
    treatmentCharacter: 'Rowan',
    treatmentChoices: [
      'Give Ada a place in the review', 'Keep the review formal',
    ],
    sceneText: 'Ada’s account has kept her route open as a question',
    treatmentProse: 'Invite Ada to hear the route and table checks together.',
  },
  {
    shareWord: 'falseaccusationlong',
    commands: longCommands,
    finalChoiceAfter: 34,
    treatmentCharacter: 'Rowan',
    treatmentChoices: [
      'Let Ada help present the evidence', 'Let the records speak',
    ],
    sceneText: 'Ada’s full account remains one question in the three-part check',
    treatmentProse: 'Ask Ada to present her route beside the storage and table records.',
  },
] as const;

function consequenceCommands(
  testCase: (typeof choiceCases)[number],
  earlyChoice: string,
  handlingChoice: string,
  treatmentChoice: string,
): readonly string[] {
  return [
    `talk to Ada Quill about ${earlyChoice}`,
    testCase.commands[0],
    testCase.commands[1],
    `talk to Mr Bramble about ${handlingChoice}`,
    ...testCase.commands.slice(2, testCase.finalChoiceAfter),
    `talk to ${testCase.treatmentCharacter} about ${treatmentChoice}`,
    ...testCase.commands.slice(testCase.finalChoiceAfter),
  ];
}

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
    expect(selected.world.solution.steps.filter(({ choiceId }) => choiceId === undefined))
      .toHaveLength(4);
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
    expect(selected.world.solution.steps.filter(({ choiceId }) => choiceId === undefined))
      .toHaveLength(8);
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
    expect(selected.world.solution.steps.filter(({ choiceId }) => choiceId === undefined))
      .toHaveLength(12);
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

  it('keeps every Marmalade Spoon Character choice on the same proof and identity', () => {
    const earlyChoices = ['Give Ada the first word', 'Check the records first'] as const;
    const handlingChoices = [
      'Ask Bramble to explain his claim', 'Ask Bramble for the written facts',
    ] as const;

    for (const testCase of choiceCases) {
      const selected = selectFixedAdventure(parseShareWord(testCase.shareWord));
      const world = { ...selected.world, names: worldNamesFrom(selected.pack, selected.world) };
      const originalFactIds = selected.proof.facts.map(({ id }) => id);

      expect(new Set(
        selected.world.solution.steps.flatMap(({ choiceId }) =>
          choiceId === undefined ? [] : [choiceId]),
      )).toHaveLength(3);
      expect(selected.world.solution.steps.filter(({ choiceId }) => choiceId !== undefined))
        .toHaveLength(6);
      expect(selected.id.startsWith('false-accusation-')).toBe(true);
      expect(selected.shareWord).toBe(encodeShareWord(selected.settings));

      for (const earlyChoice of earlyChoices) {
        for (const handlingChoice of handlingChoices) {
          for (const [index, treatmentChoice] of testCase.treatmentChoices.entries()) {
            const commands = consequenceCommands(
              testCase, earlyChoice, handlingChoice, treatmentChoice,
            );
            const state = replayCommands(
              world, commands, commands.map(() => 'content'),
            );
            const view = storyView(selected.pack, selected.settings, state);

            expect(state.goalReached).toBe(true);
            expect(selected.proof.facts.every(({ sourceStepId }) =>
              state.stepsDone.includes(sourceStepId))).toBe(true);
            expect(selected.proof.facts.map(({ id }) => id)).toEqual(originalFactIds);
            expect(view.objective).toBe(selected.proof.objective.text);
            expect(view.ending).toContain(index === 0
              ? 'Ada is thanked for helping check the accusation'
              : 'Ada receives the clear ruling in calm, direct terms');
          }
        }
      }
    }
  }, 30_000);

  it('records and undoes a Marmalade Spoon choice through public PlayState', () => {
    const selected = selectFixedAdventure(parseShareWord('falseaccusationshort'));
    const world = { ...selected.world, names: worldNamesFrom(selected.pack, selected.world) };
    const chosen = playCommand(
      world, startPlay(world), 'talk to Ada Quill about Give Ada the first word',
    );
    const undone = playCommand(world, chosen.state, 'undo');

    expect(chosen.state.stepsDone).toContain('hear-ada-first');
    expect(undone.state.stepsDone).not.toContain('hear-ada-first');
    expect(undone.state.turns).toBe(0);
  });

  it.each(choiceCases)(
    'renders disclosed consequences and Ending tone in $shareWord',
    (testCase) => {
      const commands = consequenceCommands(
        testCase,
        'Give Ada the first word',
        'Ask Bramble to explain his claim',
        testCase.treatmentChoices[0],
      );
      const settings = parseShareWord(testCase.shareWord);
      const resumed = roundTripSave(settings, commands);
      const finished = document.createElement('main');
      renderPlayScreen(finished, resumed.settings, {
        commands: resumed.commands,
        commandModes: resumed.commandModes,
      });

      const people = finished.querySelector('.play-people-involved')?.textContent ?? '';
      expect(people).toContain('Ada asked for');
      expect(people).toContain(
        'Mr Bramble said',
      );
      expect(people).toContain(
        testCase.shareWord === 'falseaccusationshort'
          ? 'Kit asked for Ada to hear'
          : 'Rowan asked for Ada',
      );
      expect(people).not.toMatch(
        /Ada asked for (?:the signed route|the route, storage and table records)|Mr Bramble said (?:the later count|the count and route)|records should be presented in order/i,
      );
      expect(finished.querySelector('.play-authored-ending')?.textContent)
        .toContain('Ada is thanked for helping check the accusation');
      expect(finished.querySelector('.play-log')?.textContent)
        .toContain(testCase.treatmentProse);
      expect(finished.textContent).not.toMatch(
        /ada-fairness|bramble-handling|ada-treatment|hear-ada-first|include-ada-in-ruling/i,
      );

      const opening = document.createElement('main');
      renderPlayScreen(opening, parseShareWord(testCase.shareWord), {
        commands: ['talk to Ada Quill'],
        commandModes: ['content'],
      });
      expect([...opening.querySelectorAll<HTMLButtonElement>('.play-conversation-topic')]
        .map(({ textContent }) => textContent))
        .toEqual(expect.arrayContaining([
          'Give Ada the first word', 'Check the records first',
        ]));

      const changedScene = document.createElement('main');
      renderPlayScreen(changedScene, settings, {
        commands: [
          'talk to Ada Quill about Give Ada the first word',
          testCase.commands[0],
          testCase.commands[1],
        ],
        commandModes: ['content', 'content', 'content'],
      });
      expect(changedScene.querySelector('.play-description')?.textContent)
        .toContain(testCase.sceneText);
    },
    20_000,
  );

  it('keeps a completed legacy Marmalade Spoon route on the neutral Ending', () => {
    for (const testCase of choiceCases) {
      const selected = selectFixedAdventure(parseShareWord(testCase.shareWord));
      const world = { ...selected.world, names: worldNamesFrom(selected.pack, selected.world) };
      const state = replayCommands(
        world, testCase.commands, testCase.commands.map(() => 'content'),
      );
      const view = storyView(selected.pack, selected.settings, state);

      expect(state.goalReached).toBe(true);
      expect(view.ending).not.toMatch(/Ada is thanked|Ada receives the clear ruling/);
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
