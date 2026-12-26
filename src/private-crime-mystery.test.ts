import { describe, expect, it } from 'vitest';
import { validateAuthoredAdventure } from './fixed-adventures';
import { checkWinnability } from './winnability';
import { worldNamesFrom } from './content/world-names';
import { matchingEnding, matchesStoryConditions } from './content/story';
import {
  availableConversationTopics,
  playCommand,
  replayCommands,
  startPlay,
  type PlayWorld,
} from './engine/play';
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
  }, 20_000);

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
  }, 20_000);

  it('rejects an automatic or goal-incompatible alternate proof route', () => {
    const automatic = {
      ...privateCrimeMystery,
      world: {
        ...privateCrimeMystery.world,
        solution: {
          ...privateCrimeMystery.world.solution,
          steps: privateCrimeMystery.world.solution.steps.map((step) =>
            step.id === 'confirm-console'
              ? { ...step, conditions: { cluesRevealed: ['console-printout-record'] } }
              : step),
        },
      },
    };
    expect(() => validateAuthoredAdventure(automatic)).toThrow(/automatic alternate/);

    const incompatible = {
      ...privateCrimeMystery,
      world: {
        ...privateCrimeMystery.world,
        solution: {
          ...privateCrimeMystery.world.solution,
          goal: {
            ...privateCrimeMystery.world.solution.goal,
            conditions: {
              ...privateCrimeMystery.world.solution.goal.conditions,
              oneOfStepsDone: privateCrimeMystery.world.solution.goal.conditions
                .oneOfStepsDone?.map((group) =>
                  group.includes('check-playback')
                    ? group.filter((stepId) => stepId !== 'confirm-console')
                    : group),
            },
          },
        },
      },
    };
    expect(() => validateAuthoredAdventure(incompatible)).toThrow(/interchangeable in the goal/);
  }, 40_000);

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
    expect(replayCommands(world, [
      'go Station office',
      'go Interview room',
      'choose Accuse the journalist',
      'choose Present an incomplete account',
    ])).toStrictEqual(incompleteConclusion.state);

    const route = findWinningCommands(world, incompleteConclusion.state);
    expect(route.length).toBeGreaterThan(0);
    expect(route.at(-1)).toBe('choose Present the complete case');
    const ending = route.reduce(
      (current, command) => playCommand(world, current, command).state,
      incompleteConclusion.state,
    );
    expect(ending.goalReached).toBe(true);
  }, 15_000);

  it.each([
    ['Hear Nia’s account first', 'hear-nia-first', 'nia-records-first'],
    ['Check the station records first', 'keep-nia-records-first', 'nia-heard-first'],
  ])('keeps the %s choice deterministic and changes later story prose', (
    topicLabel,
    selectedStepId,
    closedTopicId,
  ) => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    let state = playCommand(world, startPlay(world), 'go Control room').state;

    expect(availableConversationTopics(world, state, 'nia-bell').map(({ label }) => label))
      .toEqual(expect.arrayContaining([
        'Hear Nia’s account first',
        'Check the station records first',
      ]));
    const chosen = playCommand(world, state, `talk to Nia Bell about ${topicLabel}`);
    state = chosen.state;

    expect(state.stepsDone).toContain(selectedStepId);
    expect(availableConversationTopics(world, state, 'nia-bell').map(({ id }) => id))
      .not.toContain(closedTopicId);
    const interviewRoom = privateCrimeMystery.pack.places.find(
      ({ id }) => id === 'interview-room',
    )!;
    const laterScene = (interviewRoom.descriptionVariants ?? []).find(({ conditions }) =>
      conditions.stepsDone?.includes(selectedStepId));
    const laterConversation = privateCrimeMystery.pack.characters
      .find(({ id }) => id === 'mara-fen')!
      .conversations!.find(({ id }) => id === 'mara-threat')!
      .responseVariants?.find(({ conditions }) =>
        conditions.stepsDone?.includes(selectedStepId));
    expect(laterScene).toBeDefined();
    expect(laterConversation).toBeDefined();
    if (!laterScene || !laterConversation) {
      throw new Error('The selected choice needs later scene and Conversation prose.');
    }

    expect(matchesStoryConditions(
      privateCrimeMystery.pack,
      laterScene.conditions,
      state,
    )).toBe(true);
    expect(matchesStoryConditions(
      privateCrimeMystery.pack,
      laterConversation.conditions,
      state,
    )).toBe(true);
    expect(playCommand(world, state, 'undo').state.stepsDone).not.toContain(selectedStepId);
    expect(replayCommands(world, [
      'go Control room',
      `talk to Nia Bell about ${topicLabel}`,
    ])).toMatchObject({
      stepsDone: expect.arrayContaining([selectedStepId]),
      turns: 2,
    });
  });

  it.each([
    ['Let Nia hear the complete case', 'give-nia-final-voice', 'case-closed-heard'],
    ['Keep the final account formal', 'keep-final-account-formal', 'case-closed-formal'],
  ])('keeps %s in the same replayable Ending proof', (
    topicLabel,
    selectedStepId,
    endingId,
  ) => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    let state = playCommand(world, startPlay(world), 'go Station office').state;

    expect(availableConversationTopics(world, state, 'owen-reed').map(({ label }) => label))
      .toEqual(expect.arrayContaining([
        'Let Nia hear the complete case',
        'Keep the final account formal',
      ]));
    state = playCommand(
      world,
      state,
      `talk to Owen Reed about ${topicLabel}`,
    ).state;
    expect(state.stepsDone).toContain(selectedStepId);

    const route = findWinningCommands(world, state);
    const ending = route.reduce(
      (current, command) => playCommand(world, current, command).state,
      state,
    );
    expect(matchingEnding(
      privateCrimeMystery.pack,
      privateCrimeMystery.plot,
      ending,
    )?.id).toBe(endingId);
    expect(playCommand(world, state, 'undo').state.stepsDone)
      .not.toContain(selectedStepId);
    expect(replayCommands(world, [
      'go Station office',
      `talk to Owen Reed about ${topicLabel}`,
    ]).stepsDone).toContain(selectedStepId);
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
      'use Evidence notebook',
      'go Receiving room',
      'go Control room',
      'go Staff room',
      'go Transmitter walk',
      'go Staff room',
      'use Evidence notebook',
      'use Evidence notebook',
      'go Control room',
      'use Evidence notebook',
      'go Receiving room',
      'go Station office',
      'use Evidence notebook',
      'go Receiving room',
      'go Tape archive',
      'use Evidence notebook',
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
    expect(matchingEnding(
      privateCrimeMystery.pack,
      privateCrimeMystery.plot,
      final,
    )?.id).toBe('case-closed');
  });

  it('does not complete corroborating routes by travel alone', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const commands = [
      'go Control room',
      'go Staff room',
      'go Transmitter walk',
      'go Interview room',
      'go Station office',
      'go Receiving room',
      'go Tape archive',
    ];
    const final = commands.reduce(
      (state, command) => playCommand(world, state, command).state,
      startPlay(world),
    );

    for (const { corroboratingStepId } of privateCrimeMystery.evidenceRoutes) {
      expect(final.stepsDone).not.toContain(corroboratingStepId);
    }
    expect(final.goalReached).toBe(false);
  });

  it('points a hint at a ready alternate evidence route', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
    };
    let state = startPlay(world);
    state = playCommand(world, state, 'go Control room').state;
    state = playCommand(world, state, 'hint').state;
    const hint = playCommand(world, state, 'hint');

    expect(hint.message).toMatch(/evidence notebook/i);
  });
});
