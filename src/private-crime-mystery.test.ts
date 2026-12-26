import { describe, expect, it } from 'vitest';
import { validateAuthoredAdventure } from './fixed-adventures';
import { checkWinnability } from './winnability';
import { worldNamesFrom } from './content/world-names';
import { resolveProse } from './content/story';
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
    }
  });

  it('lets the player reject a wrong accusation and still finish the story', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts.map(({ id, claim, sourceStepId }) => ({
        id,
        claim,
        sourceStepId,
      })),
      choiceNames: [{
        id: 'present-complete-case',
        name: 'Present the complete case',
      }],
    };
    let state = startPlay(world);
    state = playCommand(world, state, 'go Tape archive').state;
    const wrongAccusation = playCommand(
      world,
      state,
      'talk to Mara Fen about Test whether Mara was responsible',
    );

    expect(wrongAccusation.state.goalReached).toBe(false);
    expect(wrongAccusation.state).not.toBe(state);
    const reply = privateCrimeMystery.pack.characters
      .find(({ id }) => id === 'mara-fen')?.conversations
      ?.find(({ id }) => id === 'mara-wrong-accusation')?.response;
    expect(reply).toBeDefined();
    expect(resolveProse(privateCrimeMystery.pack, reply!)).toContain('needs testing');

    const route = findWinningCommands(world, wrongAccusation.state);
    expect(route.length).toBeGreaterThan(0);
    expect(route.at(-1)).toBe('choose Present the complete case');
    const ending = route.reduce(
      (current, command) => playCommand(world, current, command).state,
      wrongAccusation.state,
    );
    expect(ending.goalReached).toBe(true);
  });
});
