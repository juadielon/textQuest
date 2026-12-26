import { describe, expect, it } from 'vitest';
import { validateAuthoredAdventure } from './fixed-adventures';
import { checkWinnability } from './winnability';
import { worldNamesFrom } from './content/world-names';
import { playCommand, startPlay, type PlayWorld } from './engine/play';
import { findWinningCommands } from './solution';
import { privateCrimeMystery } from './private-crime-mystery';

describe('the private crime mystery', () => {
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

  it('has a complete, reachable and causally proved Adventure', () => {
    expect(() => validateAuthoredAdventure(privateCrimeMystery)).not.toThrow();
  });

  it('gives every critical deduction a reachable corroborating evidence route', () => {
    const result = checkWinnability(privateCrimeMystery.world);
    expect(result).not.toHaveProperty('tooLarge');
    expect(result.winnable).toBe(true);
    if ('tooLarge' in result) return;

    const unreachable = new Set(result.unreachableStepIds);
    expect(privateCrimeMystery.evidenceRoutes.map(({ factId }) => factId))
      .toEqual(privateCrimeMystery.proof.facts.map(({ id }) => id));
    for (const { sourceStepId, corroboratingStepId } of privateCrimeMystery.evidenceRoutes) {
      expect(sourceStepId).not.toBe(corroboratingStepId);
      expect(unreachable.has(sourceStepId)).toBe(false);
      expect(unreachable.has(corroboratingStepId)).toBe(false);
      const source = privateCrimeMystery.world.solution.steps
        .find(({ id }) => id === sourceStepId)!;
      const corroborating = privateCrimeMystery.world.solution.steps
        .find(({ id }) => id === corroboratingStepId)!;
      expect(corroborating.conditions.stepsDone ?? []).not.toContain(sourceStepId);
      expect((corroborating.conditions.itemsHeld ?? []).some((id) =>
        source.conditions.itemsHeld?.includes(id))).toBe(false);
    }
  });

  it('lets the player make wrong and incomplete conclusions, then finish the story', () => {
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
    const wrongAccusation = playCommand(world, state, 'choose Accuse the journalist');

    expect(wrongAccusation.state.goalReached).toBe(false);
    expect(wrongAccusation.state).not.toBe(state);
    expect(wrongAccusation.message).toContain('Keep investigating.');

    const incompleteConclusion = playCommand(
      world,
      wrongAccusation.state,
      'choose Present an incomplete account',
    );
    expect(incompleteConclusion.state.goalReached).toBe(false);
    expect(incompleteConclusion.state).not.toBe(wrongAccusation.state);
    expect(incompleteConclusion.message).toContain('Keep investigating.');

    const route = findWinningCommands(world, incompleteConclusion.state);
    expect(route.length).toBeGreaterThan(0);
    expect(route.at(-1)).toBe('choose Present the complete case');
    const ending = route.reduce(
      (current, command) => playCommand(world, current, command).state,
      incompleteConclusion.state,
    );
    expect(ending.goalReached).toBe(true);
  }, 15_000);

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
    const commands = [
      'go Control room',
      'go Staff room',
      'go Transmitter walk',
      'go Staff room',
      'go Control room',
      'go Receiving room',
      'go Station office',
      'go Receiving room',
      'go Tape archive',
      'go Receiving room',
      'go Station office',
      'go Interview room',
      'choose Present the complete case',
    ];
    const final = commands.reduce(
      (state, command) => playCommand(world, state, command).state,
      startPlay(world),
    );

    expect(final.goalReached).toBe(true);
    for (const { sourceStepId } of privateCrimeMystery.evidenceRoutes) {
      expect(final.stepsDone).not.toContain(sourceStepId);
    }
    for (const { corroboratingStepId } of privateCrimeMystery.evidenceRoutes) {
      expect(final.stepsDone).toContain(corroboratingStepId);
    }
  });
});
