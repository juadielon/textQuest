import { describe, expect, it } from 'vitest';
import { validateAuthoredAdventure } from './authored-adventure';
import { checkWinnability } from './winnability';
import { worldNamesFrom } from './content/world-names';
import {
  matchingEnding,
  matchesStoryConditions,
} from './content/story';
import type { ContentPack, Prose } from './content/format';
import {
  availableConversationTopics,
  playCommand,
  replayCommands,
  startPlay,
  type PlayWorld,
} from './engine/play';
import { findWinningCommands } from './solution';
import { privateCrimeMystery } from './private-crime-mystery';
import { proseForState } from './play-screen';

function resolveProse(pack: ContentPack, prose: Prose): string {
  return prose.map((part) => {
    if (typeof part === 'string') return part;
    const entries = part.kind === 'place' ? pack.places
      : part.kind === 'character' ? pack.characters
        : part.kind === 'item' ? pack.items : pack.clues;
    return entries.find(({ id }) => id === part.id)!.name;
  }).join('');
}

describe('the private crime mystery', () => {
  it('starts with an empty inventory and only gains the notebook after taking it', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const start = startPlay(world);

    expect(start.itemsHeld).toEqual([]);
    expect(start.cluesRevealed).not.toContain('duty-log-record');

    const holding = playCommand(world, start, 'take Evidence notebook').state;
    expect(holding.itemsHeld).toEqual(['evidence-notebook']);
  });

  it('lets the player read the carried notebook and discovered Duty log', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const start = startPlay(world);
    const examined = playCommand(world, start, 'examine Duty log');
    const holding = playCommand(world, examined.state, 'take Evidence notebook').state;
    const notebookText = resolveProse(
      privateCrimeMystery.pack,
      privateCrimeMystery.pack.items.find(({ id }) => id === 'evidence-notebook')!.reading!,
    );
    const dutyLogText = resolveProse(
      privateCrimeMystery.pack,
      privateCrimeMystery.pack.clues.find(({ id }) => id === 'duty-log-record')!.text,
    );

    expect(examined.state.cluesRevealed).toContain('duty-log-record');
    expect(examined.state.itemsHeld).toEqual([]);
    expect(playCommand(world, holding, 'read Evidence notebook').message).toBe(notebookText);
    expect(notebookText)
      .toContain('The notebook is used by the Evidence notebook panel');
    expect(notebookText).not.toMatch(/21:23|Duty log|service key 3/i);
    expect(playCommand(world, holding, 'read Duty log').message).toBe(dutyLogText);
    expect(dutyLogText)
      .toContain('20:17 — Service key 3 issued to the station producer for a mast check.');
    expect(dutyLogText)
      .toContain('Night-desk counter-sign: E. Moss. Return time: blank.');
    expect(dutyLogText.match(/20:17/g)).toHaveLength(1);
    expect(dutyLogText).not.toBe(
      'The signed station staff schedule records who carried the service kit.',
    );
  });

  it('discovers and fully reads the Duty log from one direct read in fresh state', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const dutyLogText = resolveProse(
      privateCrimeMystery.pack,
      privateCrimeMystery.pack.clues.find(({ id }) => id === 'duty-log-record')!.text,
    );

    const read = playCommand(world, startPlay(world), 'read Duty log');

    expect(read.state.cluesRevealed).toContain('duty-log-record');
    expect(read.message).toBe(dutyLogText);
    expect(read.message)
      .toContain('20:17 — Service key 3 issued to the station producer for a mast check.');
    expect(read.message)
      .toContain('Night-desk counter-sign: E. Moss. Return time: blank.');
    expect(read.message)
      .not.toContain('The open station staff schedule records the service key handover.');
    expect(read.message.match(/20:17/g)).toHaveLength(1);
  });

  it('explains why the Duty log stays at the desk while the notebook remains takeable', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const start = startPlay(world);

    const refused = playCommand(world, start, 'take Duty log');
    const taken = playCommand(world, start, 'take Evidence notebook');

    expect(refused).toEqual({
      state: start,
      message: 'The Duty log stays at the night desk, so you read it here instead of carrying it away.',
    });
    const discovered = playCommand(world, start, 'read Duty log').state;
    expect(playCommand(world, discovered, 'take Duty log')).toEqual({
      state: discovered,
      message: 'The Duty log stays at the night desk, so you read it here instead of carrying it away.',
    });
    expect(taken.state.itemsHeld).toEqual(['evidence-notebook']);
    expect(taken.message).toBe('You take the evidence notebook.');
  });

  it('withholds the Coat label name until the Character has been discovered', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const start = startPlay(world);
    const atStaffRoom = {
      ...start,
      placeId: 'staff-room',
      placesVisited: ['reception', 'staff-room'],
      cluesRevealed: ['coat-label-record'],
    };

    const hiddenRead = playCommand(world, atStaffRoom, 'read Coat label');
    const discoveredRead = playCommand(world, {
      ...atStaffRoom,
      placesVisited: ['reception', 'control-room', 'staff-room'],
    }, 'read Coat label');

    expect(hiddenRead.message).toBe('The stitched coat label names someone.');
    expect(hiddenRead.message).not.toContain('Nia Bell');
    expect(discoveredRead.message).toBe('The stitched coat label names Nia Bell.');
  });

  it('renders mixed Prose when an item or Clue is read directly', () => {
    const pack = {
      ...privateCrimeMystery.pack,
      items: privateCrimeMystery.pack.items.map((item) => item.id === 'evidence-notebook'
        ? {
          ...item,
          reading: ['The first page is assigned to ', {
            kind: 'character',
            id: 'nia-bell',
          } as const, '.'],
        }
        : item),
      clues: privateCrimeMystery.pack.clues.map((clue) => clue.id === 'coat-label-record'
        ? {
          ...clue,
          text: ['The stitched coat label names ', {
            kind: 'character',
            id: 'nia-bell',
          } as const, '.'],
        }
        : clue),
    } satisfies ContentPack;
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(pack, privateCrimeMystery.world),
    };
    const start = {
      ...startPlay(world),
      itemsHeld: ['evidence-notebook'],
      cluesRevealed: ['coat-label-record'],
    };

    expect(playCommand(world, start, 'read Evidence notebook').message)
      .toBe('The first page is assigned to someone.');
    expect(playCommand(world, start, 'read Coat label').message)
      .toBe('The stitched coat label names someone.');
  });

  it('selects the authored ending from replayed progress', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    const commands = findWinningCommands(world);
    const replayed = replayCommands(world, commands);

    expect(resolveProse(
      privateCrimeMystery.pack,
      matchingEnding(
        privateCrimeMystery.pack,
        privateCrimeMystery.plot,
        replayed,
      )!.text,
    )).toBe(resolveProse(
      privateCrimeMystery.pack,
      privateCrimeMystery.pack.endings
        .find(({ id }) => id === 'case-closed-heard')!.text,
    ));
  }, 15_000);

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
    expect(privateCrimeMystery.metadata.description).toMatch(/remote radio station/i);
    expect(privateCrimeMystery.metadata.description)
      .not.toMatch(/Nia Bell|service key|diverted/i);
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
    const endingConditions = privateCrimeMystery.plot.endingIds.flatMap((endingId) => {
      const ending = privateCrimeMystery.pack.endings.find(({ id }) => id === endingId);
      return ending ? [ending.conditions] : [];
    });
    const result = checkWinnability(privateCrimeMystery.world, endingConditions);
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
    expect(wrongAccusation.state.recoveryPoints).toEqual([]);
    expect(wrongAccusation.state).not.toBe(state);
    expect(wrongAccusation.message).toContain('Keep investigating.');

    const incompleteConclusion = playCommand(
      world,
      wrongAccusation.state,
      'choose Present an incomplete account',
    );
    expect(incompleteConclusion.state.goalReached).toBe(false);
    expect(incompleteConclusion.state.recoveryPoints).toEqual([]);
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
    expect(ending.recoveryPoints).toHaveLength(1);
  }, 15_000);

  it.each([
    [
      'Hear Nia’s account first',
      'hear-nia-first',
      'nia-records-first',
      '“You can check every word against the records,” Nia says. “I will give you the full sequence now, while it is still fresh.”',
      'Nia’s account is on record beside the evidence. The plain table now feels like a place for her answer to be tested, not assumed.',
      '“You have heard Nia’s account,” Mara says. “Now set it beside the recording Elias kept for the solicitor. He was ready to name one person on the station.”',
    ],
    [
      'Check the station records first',
      'keep-nia-records-first',
      'nia-heard-first',
      '“Then start with the handover log,” Nia says. “I do not want my version standing where the station’s records should be.”',
      'The station records have kept the questions in order. At the plain table, every account will have to fit them.',
      '“Keep the order intact,” Mara says. “Elias’s recording and the station records should be tested together before anyone’s account sets the conclusion.”',
    ],
  ])('keeps the %s choice deterministic and changes later story prose', (
    topicLabel,
    selectedStepId,
    closedTopicId,
    expectedDialogue,
    expectedScene,
    expectedConversation,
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
    const selectedTopic = privateCrimeMystery.pack.characters
      .find(({ id }) => id === 'nia-bell')!
      .conversations!.find(({ label }) => label === topicLabel)!;
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      selectedTopic.response,
      selectedTopic.responseVariants,
      privateCrimeMystery.pack,
      state,
    ))).toBe(expectedDialogue);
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

    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      interviewRoom.description,
      interviewRoom.descriptionVariants,
      privateCrimeMystery.pack,
      state,
    ))).toBe(expectedScene);
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      privateCrimeMystery.pack.characters
        .find(({ id }) => id === 'mara-fen')!
        .conversations!.find(({ id }) => id === 'mara-threat')!.response,
      privateCrimeMystery.pack.characters
        .find(({ id }) => id === 'mara-fen')!
        .conversations!.find(({ id }) => id === 'mara-threat')!.responseVariants,
      privateCrimeMystery.pack,
      state,
    ))).toBe(expectedConversation);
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
    const replayed = replayCommands(world, [
      'go Control room',
      `talk to Nia Bell about ${topicLabel}`,
    ]);
    expect(replayed).toMatchObject({
      stepsDone: expect.arrayContaining([selectedStepId]),
      turns: 2,
    });
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      interviewRoom.description,
      interviewRoom.descriptionVariants,
      privateCrimeMystery.pack,
      replayed,
    ))).toBe(expectedScene);
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      selectedTopic.response,
      selectedTopic.responseVariants,
      privateCrimeMystery.pack,
      replayed,
    ))).toBe(expectedDialogue);
  });

  it.each([
    [
      'Let Nia hear the complete case',
      'give-nia-final-voice',
      'case-closed-heard',
      '“Put the full account in front of her,” Owen says. “She should hear every proved part and answer it without the gaps being filled in for her.”',
    ],
    [
      'Keep the final account formal',
      'keep-final-account-formal',
      'case-closed-formal',
      '“Give Nia the written account and let the record speak,” Owen says. “That keeps the conclusion clear without making a spectacle of it.”',
    ],
  ])('keeps %s in the same replayable Ending proof', (
    topicLabel,
    selectedStepId,
    endingId,
    expectedDialogue,
  ) => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
    };
    let state = playCommand(world, startPlay(world), 'go Station office').state;

    expect(availableConversationTopics(world, state, 'owen-reed').map(({ label }) => label))
      .not.toEqual(expect.arrayContaining([
        'Let Nia hear the complete case',
        'Keep the final account formal',
      ]));
    state = playCommand(world, state, 'go Receiving room').state;
    state = playCommand(world, state, 'take Evidence notebook').state;
    state = playCommand(world, state, 'go Control room').state;
    state = playCommand(world, state, 'talk to Nia Bell about Hear Nia’s account first').state;
    const proofCommands = [
      'use Evidence notebook',
      'go Receiving room',
      'examine Duty log',
      'go Control room',
      'read Transmission log',
      'use Evidence notebook',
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
    ];
    state = proofCommands.reduce(
      (current, command) => playCommand(world, current, command).state,
      state,
    );

    expect(availableConversationTopics(world, state, 'owen-reed').map(({ label }) => label))
      .toEqual(expect.arrayContaining([
        'Let Nia hear the complete case',
        'Keep the final account formal',
      ]));
    const selected = playCommand(
      world,
      state,
      `talk to Owen Reed about ${topicLabel}`,
    );
    state = selected.state;
    expect(state.stepsDone).toContain(selectedStepId);
    const selectedTopic = privateCrimeMystery.pack.characters
      .find(({ id }) => id === 'owen-reed')!
      .conversations!.find(({ label }) => label === topicLabel)!;
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      selectedTopic.response,
      selectedTopic.responseVariants,
      privateCrimeMystery.pack,
      state,
    ))).toBe(expectedDialogue);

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
    expect(state.recoveryPoints).toHaveLength(1);
    expect(playCommand(world, state, 'restore').state.stepsDone)
      .not.toContain(selectedStepId);
    const replayed = replayCommands(world, [
      'go Station office',
      'go Receiving room',
      'take Evidence notebook',
      'examine Duty log',
      'go Control room',
      'talk to Nia Bell about Hear Nia’s account first',
      ...proofCommands,
      `talk to Owen Reed about ${topicLabel}`,
    ]);
    expect(replayed.stepsDone).toContain(selectedStepId);
    expect(resolveProse(privateCrimeMystery.pack, proseForState(
      selectedTopic.response,
      selectedTopic.responseVariants,
      privateCrimeMystery.pack,
      replayed,
    ))).toBe(expectedDialogue);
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
      'take Evidence notebook',
      'examine Duty log',
      'go Control room',
      'read Transmission log',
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

  it('keeps each final hint executable along the authored primary and corroborating routes', () => {
    const world: PlayWorld = {
      ...privateCrimeMystery.world,
      names: worldNamesFrom(privateCrimeMystery.pack, privateCrimeMystery.world),
      storyFacts: privateCrimeMystery.proof.facts,
      choiceNames: privateCrimeMystery.decisionChoices.map(
        ({ stepId, label, response }) => ({
          id: stepId, name: label, response,
        }),
      ),
    };
    const corroborating = [
      'take Evidence notebook', 'examine Duty log', 'go Control room',
      'read Transmission log', 'use Evidence notebook', 'go Receiving room', 'go Control room',
      'go Staff room', 'go Transmitter walk', 'go Staff room',
      'use Evidence notebook', 'use Evidence notebook', 'go Control room',
      'use Evidence notebook', 'go Receiving room', 'go Station office',
      'use Evidence notebook', 'go Receiving room', 'go Tape archive',
      'use Evidence notebook', 'go Receiving room', 'go Station office',
      'go Interview room', 'choose Present the complete case',
    ];
    const commandFor = (message: string): string | undefined => {
      const patterns: readonly [RegExp, string][] = [
        [/^Try going to the (.+)\.$/, 'go $1'],
        [/^Try taking the (.+)\.$/, 'take $1'],
        [/^Try using the (.+) here\.$/, 'use $1'],
        [/^Try choosing (.+)\.$/, 'choose $1'],
        [/^Try talking to (.+) about (.+)\.$/, 'talk to $1 about $2'],
      ];
      for (const [pattern, replacement] of patterns) {
        if (pattern.test(message)) return message.replace(pattern, replacement);
      }
      return undefined;
    };
    const checkRoute = (route: readonly string[]) => {
      let state = startPlay(world);
      for (const command of route) {
        if (state.goalReached) return;
        let hinted = state;
        let finalHint = '';
        for (let stage = 0; stage < 3; stage += 1) {
          const turn = playCommand(world, hinted, 'hint');
          hinted = turn.state;
          finalHint = turn.message;
        }
        const suggestion = commandFor(finalHint);
        if (suggestion) {
          const turn = playCommand(world, hinted, suggestion);
          expect(turn.message).not.toContain('not one you have discovered');
          expect(turn.message).not.toContain('Nothing happens');
          expect([
            turn.state.placeId,
            ...turn.state.itemsHeld,
            ...turn.state.cluesRevealed,
            ...turn.state.stepsDone,
          ]).not.toEqual([
            hinted.placeId,
            ...hinted.itemsHeld,
            ...hinted.cluesRevealed,
            ...hinted.stepsDone,
          ]);
        }
        state = playCommand(world, state, command).state;
      }
    };

    checkRoute(findWinningCommands(world));
    checkRoute(corroborating);
  }, 30_000);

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
    state = playCommand(world, state, 'take Evidence notebook').state;
    state = playCommand(world, state, 'go Control room').state;
    state = playCommand(world, state, 'hint').state;
    const hint = playCommand(world, state, 'hint');

    expect(hint.message).toMatch(/transmission log/i);
  });
});
