// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { encodeShareWord, parseShareWord } from './adventure-settings';
import { worldNamesFrom } from './content/world-names';
import { playCommand, replayCommands, startPlay } from './engine/play';
import { selectFixedAdventure } from './fixed-adventures';
import { renderPlayScreen } from './play-screen';
import { createSave, exportSaveFile, importSaveFile } from './saves';
import { findWinningCommands } from './solution';

const shareWords = [
  'silverteapot-short',
  'silverteapot-medium',
  'silverteapot-long',
  'disruptedevent-short',
  'disruptedevent-medium',
  'disruptedevent-long',
  'falseaccusation-short',
  'falseaccusation-medium',
  'falseaccusation-long',
  'bramblebell-short',
  'bramblebell-medium',
  'bramblebell-long',
  'alteredledger-short',
  'alteredledger-medium',
  'alteredledger-long',
] as const;

function topicLabels(target: HTMLElement): readonly string[] {
  return [...target.querySelectorAll('.play-conversation-topic')]
    .map(({ textContent }) => textContent ?? '');
}

function progressCopy(target: HTMLElement) {
  return {
    place: target.querySelector('.play-place-name')?.textContent,
    description: target.querySelector('.play-description')?.textContent,
    carried: target.querySelector('.play-sidebar > ul')?.textContent,
    clues: target.querySelector('.play-sidebar > ul:nth-of-type(2)')?.textContent,
    questions: target.querySelector('.play-case-progress')?.textContent,
    testimony: target.querySelector('.play-people-involved')?.textContent,
    map: target.querySelector('.play-map-list')?.textContent,
    conversation: target.querySelector('.play-people')?.textContent,
    ending: target.querySelector('.play-authored-ending')?.textContent,
    endingHidden: target.querySelector<HTMLElement>('.play-ending')?.hidden,
    turns: target.querySelector('.play-sidebar > p')?.textContent,
  };
}

function renderedCopy(target: HTMLElement) {
  return {
    ...progressCopy(target),
    log: target.querySelector('.play-log')?.textContent,
  };
}

describe('release player loop', () => {
  it.each(shareWords)(
    'keeps %s coherent from opening through save, replay and undo',
    (shareWord) => {
      const settings = parseShareWord(shareWord);
      const selected = selectFixedAdventure(settings);
      const world = {
        ...selected.world,
        names: worldNamesFrom(selected.pack, selected.world),
      };
      const choiceStepsByGroup = new Map<string, string>();
      for (const step of world.solution.steps) {
        if (step.choiceId !== undefined && !choiceStepsByGroup.has(step.choiceId)) {
          choiceStepsByGroup.set(step.choiceId, step.id);
        }
      }
      const choiceSteps = [...choiceStepsByGroup.values()];
      const choiceRoute = findWinningCommands({
        ...world,
        solution: {
          ...world.solution,
          goal: {
            ...world.solution.goal,
            conditions: {
              ...world.solution.goal.conditions,
              stepsDone: [
                ...(world.solution.goal.conditions.stepsDone ?? []),
                ...choiceSteps,
              ],
            },
          },
        },
      });
      let route = choiceRoute;
      let routeState = startPlay(world);
      for (const [index, command] of choiceRoute.entries()) {
        routeState = playCommand(world, routeState, command).state;
        if (routeState.goalReached && index < choiceRoute.length - 1) {
          route = [
            ...choiceRoute.slice(0, index),
            ...choiceRoute.slice(index + 1),
            command,
          ];
          break;
        }
      }
      const modes = route.map(() => 'content' as const);

      expect(route.length).toBeGreaterThan(0);
      expect(world.places).toHaveLength({
        short: 8,
        medium: 16,
        long: 24,
      }[settings.length]);

      const opening = document.createElement('main');
      expect(renderPlayScreen(opening, settings)).toBe(true);
      expect([...opening.querySelectorAll('h2')].map(({ textContent }) => textContent))
        .toEqual([
          'Current location', 'Ending', 'What happened so far', 'Visited Places',
          'Things carried', 'Evidence found', 'Open questions', 'People involved',
        ]);
      expect(opening.querySelector('#play-command')).not.toBeNull();
      expect(opening.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
      expect(opening.querySelector('.play-map-current')).not.toBeNull();
      expect(opening.textContent).not.toMatch(
        /suggested commands|available commands|try: .*type help/i,
      );

      const completedState = replayCommands(world, route, modes);
      const completed = document.createElement('main');
      renderPlayScreen(completed, settings, { commands: route, commandModes: modes });
      const choiceGroups = new Set(
        world.solution.steps
          .filter(({ id }) => completedState.stepsDone.includes(id))
          .flatMap(({ choiceId }) => choiceId ? [choiceId] : []),
      );
      expect(completedState.goalReached).toBe(true);
      expect(choiceGroups.size).toBe(3);
      expect(selected.proof.facts.every(({ sourceStepId }) =>
        completedState.stepsDone.includes(sourceStepId))).toBe(true);
      expect(completed.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(false);
      expect(completed.querySelector('.play-case-summary')?.textContent)
        .toContain(`${selected.proof.facts.length} of ${selected.proof.facts.length}`);
      expect(completed.querySelector('.play-people-involved')?.textContent)
        .not.toContain('No testimony has been disclosed yet.');
      expect(completed.querySelector('.play-map-list')?.textContent)
        .toContain('(current Place)');
      expect(completed.textContent).not.toMatch(
        /relationship score|morality|predict|choice \d/i,
      );
      expect(completed.textContent).toMatch(/[A-Za-z].*\d+ turns?/,);

      const save = createSave(
        `${shareWord} complete`,
        settings,
        route,
        new Date('2026-12-13T00:00:00.000Z'),
        modes,
      );
      const resumed = importSaveFile(exportSaveFile(save));
      const replayed = document.createElement('main');
      renderPlayScreen(replayed, resumed.settings, {
        commands: resumed.commands,
        commandModes: resumed.commandModes,
      });

      expect(encodeShareWord(resumed.settings)).toBe(shareWord);
      expect(resumed.settings.catalogueId).toBe(selected.id);
      expect(renderedCopy(replayed)).toEqual(renderedCopy(completed));

      let state = startPlay(world);
      let firstChoiceIndex = -1;
      let openingPerson = '';
      for (const [index, command] of route.entries()) {
        state = playCommand(world, state, command).state;
        const completedChoice = world.solution.steps.find((step) =>
          step.choiceId !== undefined
          && state.stepsDone.includes(step.id));
        if (completedChoice) {
          const match = /^talk to (.+) about /i.exec(command);
          expect(match).not.toBeNull();
          firstChoiceIndex = index;
          openingPerson = match![1];
          break;
        }
      }
      expect(firstChoiceIndex).toBeGreaterThanOrEqual(0);

      const conversationCommands = [
        ...route.slice(0, firstChoiceIndex),
        `talk to ${openingPerson}`,
      ];
      const conversation = document.createElement('main');
      renderPlayScreen(conversation, settings, {
        commands: conversationCommands,
        commandModes: conversationCommands.map(() => 'content'),
      });
      expect(topicLabels(conversation).length).toBeGreaterThan(1);

      const conversationSave = createSave(
        `${shareWord} conversation`,
        settings,
        conversationCommands,
        new Date('2026-12-13T00:00:00.000Z'),
        conversationCommands.map(() => 'content'),
      );
      const resumedConversationSave = importSaveFile(exportSaveFile(conversationSave));
      const resumedConversation = document.createElement('main');
      renderPlayScreen(resumedConversation, resumedConversationSave.settings, {
        commands: resumedConversationSave.commands,
        commandModes: resumedConversationSave.commandModes,
      });
      expect(topicLabels(resumedConversation)).toEqual(topicLabels(conversation));

      const chosenCommands = [...conversationCommands, route[firstChoiceIndex]];
      const undoneCommands = [...chosenCommands, 'undo'];
      const undone = document.createElement('main');
      renderPlayScreen(undone, settings, {
        commands: undoneCommands,
        commandModes: undoneCommands.map(() => 'content'),
      });
      expect(topicLabels(undone)).toEqual(topicLabels(conversation));
      expect(progressCopy(undone)).toEqual(progressCopy(conversation));
      const undoneState = replayCommands(world, undoneCommands, undoneCommands.map(() => 'content'));
      expect(undoneState.stepsDone.filter((id) =>
        world.solution.steps.some((step) => step.id === id && step.choiceId !== undefined)))
        .toHaveLength(0);
      expect(undone.querySelector<HTMLElement>('.play-ending')?.hidden).toBe(true);
    },
    120_000,
  );
});
