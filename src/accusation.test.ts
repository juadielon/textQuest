import { describe, expect, it } from 'vitest';
import { worldNamesFrom } from './content/world-names';
import { matchingEnding } from './content/story';
import {
  discoveredTargets, playCommand, replayCommands, type PlayWorld,
} from './engine/play';
import { privateCrimeMystery } from './private-crime-mystery';
import { privateStoryWinningCommands } from './private-story-route.fixture';
import { createSave, exportSaveFile, importSaveFile } from './saves';
import { checkWinnability } from './winnability';

function playWorld(): PlayWorld {
  return {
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
}

describe('the final Accusation gathering', () => {
  it('presents all five Characters and only their Accusation choices', () => {
    const world = playWorld();
    const state = replayCommands(
      world,
      privateStoryWinningCommands.slice(0, -1),
    );
    const targets = discoveredTargets(world, state);

    expect(targets.filter(({ kind }) => kind === 'person').map(({ name }) => name))
      .toEqual([
        'Nia Bell',
        'Ivo Hart',
        'Mara Fen',
        'Owen Reed',
        'Edie Moss',
      ]);
    expect(targets.filter(({ kind }) => kind === 'choice').map(({ name }) => name))
      .toEqual([
        'Accuse Nia Bell, the producer',
        'Accuse Ivo Hart, the engineer',
        'Accuse Mara Fen, the journalist',
        'Accuse Owen Reed, the accountant',
        'Accuse Edie Moss, the caretaker',
      ]);
    expect(targets.filter(({ kind }) => kind === 'choice')
      .map(({ name }) => name).join(' '))
      .not.toMatch(/correct|culprit|responsible/i);
    expect(targets.filter(({ kind }) => kind === 'choice')
      .map(({ name }) => name).join(' '))
      .not.toContain('Present');
  });

  it('keeps every Accusation Ending reachable and the case winnable', () => {
    const endingConditions = privateCrimeMystery.plot.endingIds.map((endingId) =>
      privateCrimeMystery.pack.endings
        .find((ending) => ending.id === endingId)!.conditions);
    const result = checkWinnability(
      privateCrimeMystery.world,
      endingConditions,
    );

    expect(result).not.toHaveProperty('tooLarge');
    expect(result.winnable).toBe(true);
    if (!('tooLarge' in result)) {
      expect(result.reachableEndingIds).toEqual(
        expect.arrayContaining(privateCrimeMystery.world.solution.endings!
          .map(({ id }) => id)),
      );
    }
  }, 30_000);

  it('does not accept retired presentation commands as play or replay input', () => {
    const world = playWorld();
    const firstInterview = privateStoryWinningCommands
      .findIndex((command) => command === 'go to Interview room');
    const commands = privateStoryWinningCommands.slice(0, firstInterview + 1);
    const atInterview = replayCommands(world, commands);

    for (const retired of [
      'choose Present an incomplete account',
      'choose Present the complete case',
    ]) {
      expect(playCommand(world, atInterview, retired).state).toBe(atInterview);
      expect(replayCommands(world, [...commands, retired])).toEqual(atInterview);
    }
  }, 20_000);

  it('links every Accusation step to the Ending selected by its conditions', () => {
    const pairs = [
      ['accuse-nia-bell', 'case-closed'],
      ['accuse-ivo-hart', 'wrong-accusation-ivo'],
      ['accuse-wrong-person', 'wrong-accusation'],
      ['accuse-owen-reed', 'wrong-accusation-owen'],
      ['accuse-edie-moss', 'wrong-accusation-edie'],
    ] as const;

    for (const [stepId, endingId] of pairs) {
      const step = privateCrimeMystery.world.solution.steps
        .find(({ id }) => id === stepId)!;
      expect(step.effects).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ kind: 'end-adventure', endingId }),
        ]),
      );
    }
  });

  it('does not claim unproved case facts after an early wrong Accusation', () => {
    const world = playWorld();
    const beforeAccusation = replayCommands(world, [
      'go Station office',
      'go Interview room',
    ]);
    const failed = playCommand(
      world,
      beforeAccusation,
      'choose Accuse Mara Fen, the journalist',
    );
    const article = matchingEnding(
      privateCrimeMystery.pack,
      privateCrimeMystery.plot,
      failed.state,
    )!.text.join('');

    expect(failed.state.failureReached).toBe(true);
    expect(article).not.toContain('The final speech was prerecorded');
    expect(article).not.toContain('The victim died before it went to air');
    expect(article).not.toContain('The station payment trail had been altered');
  });

  it('covers every claim-bearing line in each failure article', () => {
    const endings = privateCrimeMystery.world.solution.endings ?? [];
    const failureIds = endings
      .filter(({ outcome }) => outcome === 'failure')
      .map(({ id }) => id);
    const endingProofs = [
      privateCrimeMystery.proof.ending,
      ...(privateCrimeMystery.proof.endingVariants ?? []),
    ];
    const facts = new Map([
      ...privateCrimeMystery.proof.facts,
      ...(privateCrimeMystery.proof.consequenceFacts ?? []),
    ].map((fact) => [fact.id, fact]));
    const metadataLines = new Set([
      'THE NORTH COAST CHRONICLE',
      'By its court stenographer',
      'By its maintenance correspondent',
      'By its finance correspondent',
      'By its domestic-affairs correspondent',
      'The missing pages',
      'The station’s position',
      'What was missing',
      'Reconsidered claims',
      'Professional consequences',
      'The alibi',
      'The review',
      'The correction',
    ]);

    expect(failureIds).toEqual([
      'nia-accusation-unsupported',
      'wrong-accusation-ivo',
      'wrong-accusation',
      'wrong-accusation-owen',
      'wrong-accusation-edie',
    ]);
    for (const endingId of failureIds) {
      const ending = privateCrimeMystery.pack.endings.find(({ id }) => id === endingId)!;
      const proof = endingProofs.find((candidate) => candidate.endingId === endingId)!;
      const article = ending.text.join('');

      expect(proof.parts).toHaveLength(ending.text.length);
      for (const [index, part] of proof.parts.entries()) {
        expect(part.prose).toEqual(ending.text[index]);
        expect(part.factIds.length).toBeGreaterThan(0);
        expect(typeof part.prose).toBe('string');
        let uncoveredProse = part.prose as string;
        const linkedClaims = part.factIds.map((factId) => {
          const fact = facts.get(factId);
          expect(fact).toBeDefined();
          expect(uncoveredProse).toContain(fact!.claim);
          uncoveredProse = uncoveredProse.replace(fact!.claim, '');
          return fact!.claim;
        });
        expect(new Set(linkedClaims).size).toBe(linkedClaims.length);
        const uncoveredLines = uncoveredProse.split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0 && !metadataLines.has(line));
        expect(uncoveredLines).toEqual([]);
      }
      expect(article).not.toContain('A frozen archive reel');
      expect(article).not.toContain('The final speech was prerecorded');
      expect(article).not.toContain('The victim died before it went to air');
      expect(article).not.toContain('The station payment trail had been altered');
    }
  });

  it.each([
    [
      'Nia Bell, the producer',
      'case-closed',
      'DETECTIVE BREAKS LAST BROADCAST CASE',
      true,
    ],
    [
      'Ivo Hart, the engineer',
      'wrong-accusation-ivo',
      'ENGINEER CLEARED BY STUBBORN MACHINE',
      false,
    ],
    [
      'Mara Fen, the journalist',
      'wrong-accusation',
      'MARA FEN CLEARED; STATION FILE REOPENED',
      false,
    ],
    [
      'Owen Reed, the accountant',
      'wrong-accusation-owen',
      'ACCOUNTANT CLEARED; NUMBERS DETAINED',
      false,
    ],
    [
      'Edie Moss, the caretaker',
      'wrong-accusation-edie',
      'CARETAKER CLEARED BY LAUNDRY DUTY',
      false,
    ],
  ] as const)(
    'reaches the authored Ending for accusing %s with complete proof',
    (target, endingId, headline, wins) => {
      const world = playWorld();
      const beforeAccusation = replayCommands(
        world,
        privateStoryWinningCommands.slice(0, -1),
      );
      const commands = [
        ...privateStoryWinningCommands.slice(0, -1),
        `choose Accuse ${target}`,
      ];
      const state = playCommand(
        world,
        beforeAccusation,
        `choose Accuse ${target}`,
      ).state;
      const ending = matchingEnding(
        privateCrimeMystery.pack,
        privateCrimeMystery.plot,
        state,
      );
      const article = ending?.text.join('') ?? '';

      expect(state.goalReached).toBe(wins);
      expect(state.failureReached).toBe(!wins);
      expect(ending?.id).toBe(endingId);
      expect(article).toContain(headline);
      const selectedName = target.split(',')[0];
      for (const name of ['Nia Bell', 'Ivo Hart', 'Mara Fen', 'Owen Reed', 'Edie Moss']) {
        if (name !== selectedName) expect(article).not.toContain(name);
      }
      expect(state.recoveryPoints.at(-1)?.label)
        .toBe(`Accuse ${target}`);
      const save = createSave(
        `Accuse ${target}`,
        privateCrimeMystery.id,
        [...commands],
        new Date('2027-01-01T00:00:00.000Z'),
      );
      const restoredSave = importSaveFile(exportSaveFile(save));
      expect(replayCommands(world, restoredSave.commands)).toStrictEqual(state);

      const restored = playCommand(world, state, 'restore').state;
      expect(restored.failureReached).toBe(false);
      expect(restored.goalReached).toBe(beforeAccusation.goalReached);
      expect(restored.stepsDone).toEqual(beforeAccusation.stepsDone);
    },
    30_000,
  );
});
