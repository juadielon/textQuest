import type { AdventureWorld } from './adventure-world';
import type { CommandTarget } from './engine/commands';
import { normaliseName, parseCommand } from './engine/commands';
import {
  availableConversationTopics, discoveredTargets, playCommand, startPlay,
  type PlayState, type PlayWorld,
} from './engine/play';
import type {
  ConditionalProse, ContentPack, PlotStructure, Prose,
} from './content/format';
import { matchingEnding, matchesStoryConditions } from './content/story';
import { aliasesFor, worldNamesFrom } from './content/world-names';
import { hideUndiscoveredNames, renderProse } from './content/prose';
import { findWinningCommands, solutionModeEnabled } from './solution';
import type { AdventureStoryFact } from './authored-adventure';
import type { PrivateStory } from './story-catalogue';
import {
  createSave, exportSaveFile, MAX_COMMAND_LENGTH, MAX_SAVE_COMMANDS, MAX_SAVE_NAME_LENGTH, SaveError,
} from './saves';

/** Options for {@link renderPlayScreen}. */
export interface PlayScreenOptions {
  /** Commands to replay first, such as a save's. They fill the log without being announced. */
  readonly commands?: readonly string[];
  /** Called after each accepted typed command, including map moves, with the full history. */
  readonly onCommand?: (commands: readonly string[]) => void;
}

/** What the play screen shows for one moment of play, without any DOM. */
export interface PlayView {
  /** Name of the place the player is in. */
  readonly placeName: string;
  /** What the player sees there, as a `look` command would say. */
  readonly placeText: string;
  /** Names of carried items, in world order. */
  readonly inventory: readonly string[];
  /** Names of found clues, in world order. */
  readonly clues: readonly string[];
  /** Turns taken so far. */
  readonly turns: number;
  /** True once the goal is reached, so the ending should show. */
  readonly ended: boolean;
  /** True when a failure Ending stopped the current path. */
  readonly failed: boolean;
}

/**
 * The fallback heading when an adventure cannot be played.
 */
export const playScreenTitle = 'Your adventure';

/** Shown instead of the game when the selected story cannot be started. */
export const unplayableMessage =
  'Sorry, this adventure can’t be played. Please try a different adventure.';

function storyFactIsProved(
  fact: AdventureStoryFact, stepsDone: readonly string[],
): boolean {
  return [fact.sourceStepId, ...fact.alternateStepIds ?? []]
    .some((stepId) => stepsDone.includes(stepId));
}

/**
 * Describes the play screen for a state. Names come from discovered targets,
 * so nothing hidden from the player is shown. Neither argument is changed.
 */
export function describePlay(world: AdventureWorld, state: PlayState): PlayView {
  const targets = discoveredTargets(world, state);
  const nameOf = (kind: CommandTarget['kind'], id: string) =>
    targets.find((target) => target.kind === kind && target.id === id)?.name ?? id;
  return {
    placeName: nameOf('place', state.placeId),
    placeText: playCommand(world, state, 'look').message,
    inventory: state.itemsHeld.map((id) => nameOf('item', id)),
    clues: state.cluesRevealed.map((id) => nameOf('clue', id)),
    turns: state.turns,
    ended: state.goalReached,
    failed: state.failureReached,
  };
}

/**
 * Uses one selected story and replaces the contents of `target` with a
 * playable screen: the current place, a response log, a command box,
 * inventory, found clues, active Conversation topics and a map of visited
 * Places and open routes. Typed commands and map travel run through the play module,
 * including help, hint and undo. The ending shows once the goal is reached.
 *
 * @remarks
 * The screen starts with the authored plot name as a focusable `h1` heading,
 * or {@link playScreenTitle} when the adventure cannot be played. A plot name
 * containing a hidden name or alias uses a generic genre title. Starting
 * discoveries keep the title stable during play and saved replay.
 * Player and world text is only ever inserted with `textContent`. New
 * responses are announced through a polite live region. If the world can't
 * be selected or started because of a validation `RangeError`, a plain
 * message is shown instead of the game. Unexpected errors are rethrown.
 * Control characters are rejected before play so recorded commands remain saveable.
 * Rejected input remains in the field and shows a visible, live-announced response.
 * Topic controls appear only for an active Conversation and use the same
 * command path as typed aliases. New commands, including undo, cannot exceed
 * save count or file-size limits.
 * File-size checks reserve room for any allowed save name.
 *
 * @param options - Saved commands and modes to replay, plus a hook for new commands.
 * @returns False when the world can't be played, so there is nothing to save.
 */
export function renderPlayScreen(
  target: HTMLElement, selectedStory: PrivateStory, options: PlayScreenOptions = {},
): boolean {
  const title = element('h1', 'play-title', playScreenTitle);
  title.tabIndex = -1;
  let world: PlayWorld;
  let pack: ContentPack;
  let plot: PlotStructure;
  let objectiveText: string;
  let storyFacts: readonly AdventureStoryFact[];
  let state: PlayState;
  try {
    pack = selectedStory.pack;
    objectiveText = selectedStory.proof.objective.text;
    world = {
      ...selectedStory.world,
      names: worldNamesFrom(pack, selectedStory.world),
      storyFacts: selectedStory.proof.facts,
      choiceNames: selectedStory.decisionChoices.map(({ stepId, label, aliases, response }) => ({
        id: stepId,
        name: label,
        ...(aliases ? { aliases } : {}),
        response,
      })),
      publicEntityIds: publicEntityIds(
        pack,
        `${selectedStory.proof.storyPurpose.text} ${objectiveText} ${proseText(selectedStory.plot.introduction)}`,
      ),
    };
    plot = selectedStory.plot;
    storyFacts = selectedStory.proof.facts;
    state = startPlay(world);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    const problem = element('p', 'status', unplayableMessage);
    problem.setAttribute('role', 'alert');
    target.replaceChildren(title, problem);
    return false;
  }

  title.textContent = hideUndiscoveredNames(plot.name, pack, world, state,
    discoveredTargets(world, state), new Set()) === plot.name
    ? plot.name : `${selectedStory.metadata.genre} adventure`;
  const log = element('ol', 'play-log');
  log.tabIndex = 0;
  log.setAttribute('aria-label', 'What has happened so far');
  const historyHeading = element('h2', undefined, 'What happened so far');
  historyHeading.id = 'play-history-heading';
  const historyEmpty = element('p', 'play-history-empty',
    'Your commands and the story’s responses will appear here.');
  const history = element('section', 'play-history', historyHeading, historyEmpty, log);
  history.setAttribute('aria-labelledby', historyHeading.id);
  const openingEntry = element('li', 'play-entry play-scene-entry',
    element('p', 'play-turn-marker', 'Receiving room'));
  log.append(openingEntry);

  const announcer = element('p', 'visually-hidden');
  announcer.id = 'play-response';
  announcer.setAttribute('role', 'status');
  announcer.setAttribute('aria-live', 'polite');

  const input = element('input');
  input.id = 'play-command';
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = MAX_COMMAND_LENGTH;
  input.placeholder = 'Type a command';
  input.setAttribute('aria-describedby', announcer.id);
  const labelLong = element('span', 'play-command-label-long', 'What do you do?');
  const labelShort = element('span', 'play-command-label-short', 'Command');
  labelShort.setAttribute('aria-hidden', 'true');
  const label = element('label', 'play-command-label', labelLong, labelShort);
  label.setAttribute('aria-label', 'What do you do?');
  label.htmlFor = input.id;
  const commandHint = element('p', 'play-command-hint',
    'Type look to inspect a place, or name a visible action.');
  commandHint.id = 'play-command-hint';
  input.setAttribute('aria-describedby', `${announcer.id} ${commandHint.id}`);
  const form = element('form', 'play-command',
    label, input, element('button', undefined, 'Go'), commandHint);
  form.setAttribute('aria-label', 'Give a command');
  history.insertBefore(form, log);

  const carriedItems = element('ul', 'play-carried-items');
  const map = element('section', 'play-map');
  map.setAttribute('aria-label', 'Visited Places map');
  const turns = element('p');
  const recoveryHeading = element('h2', undefined, 'Recovery points');
  const recoveryHistory = element('ol', 'play-recovery-history');
  recoveryHistory.id = 'play-recovery-history';
  const restore = element('button', 'play-restore-recovery',
    'Restore latest recovery point');
  restore.type = 'button';
  const recovery = element('section', 'play-recovery',
    recoveryHeading, recoveryHistory, restore);
  recovery.setAttribute('aria-label', 'Recovery points');
  const drawer = (title: string, className: string, ...children: Node[]): HTMLDetailsElement => {
    const details = document.createElement('details');
    details.className = `play-drawer ${className}`;
    details.append(element('summary', 'play-drawer-summary', title), ...children);
    return details;
  };
  const carriedDrawer = drawer('Carried items', 'play-carried-drawer', carriedItems);
  const recoveryDrawer = drawer('Recovery', 'play-recovery-drawer', turns, recovery);
  const mapDrawer = drawer('Places', 'play-map-drawer', map);
  const sidebar = element('section', 'play-sidebar', carriedDrawer);
  sidebar.setAttribute('aria-label', 'Carried items and progress');
  const fieldNotes = element('aside', 'play-field-notes', sidebar, mapDrawer);
  fieldNotes.setAttribute('aria-label', 'Field notes');
  const automaticOptionalSteps = new Set(pack.optionalDiscoveries.flatMap(({ id }) => {
    const step = world.solution.steps.find((entry) => entry.id === id);
    return step && !(step.conditions.itemsHeld ?? []).length ? [id] : [];
  }));
  const knownPlacesByState = new WeakMap<PlayState, ReadonlySet<string>>();
  const currentPlaceTargets = (playState: PlayState) => new Set(
    discoveredTargets(world, playState)
      .filter(({ kind }) => kind === 'place')
      .map(({ id }) => id),
  );
  knownPlacesByState.set(state, currentPlaceTargets(state));

  const endingText = element('p');
  const authoredEnding = element('div', 'play-authored-ending');
  const ending = element('section', 'play-ending',
    element('h2', undefined, 'Ending'), endingText, authoredEnding);
  ending.setAttribute('aria-label', 'Ending');
  const update = () => {
    historyEmpty.hidden = log.children.length > 0;
    const view = describePlay(world, state);
    const targets = discoveredTargets(world, state);
    const knownPlaces = knownPlacesByState.get(state) ?? currentPlaceTargets(state);
    const mapPlaces = pack.places.map(({ id, name }) => ({
      id, kind: 'place' as const, name,
      safeName: hideUndiscoveredNames(name, pack, world, state, targets, knownPlaces),
    }));
    renderVisitedMap(map, world, state, mapPlaces, (name) => {
      input.value = `go ${name}`;
      form.requestSubmit();
    });
    const authoredPlace = pack.places.find(({ id }) => id === state.placeId);
    const opening = state.placeId === world.startPlaceId
      ? renderProse(plot.introduction, pack, world, state, targets, knownPlaces, false)
      : '';
    const placeNarration = authoredPlace
      ? renderProse(withoutHeldItemSentences(proseForState(
        authoredPlace.description, authoredPlace.descriptionVariants, pack, state,
      ), pack, state), pack, world, state, targets, knownPlaces) : '';
    const sceneText = [opening, placeNarration].filter(Boolean).join(' ');
    if (!openingEntry.querySelector('.play-description')) {
      const description = element('div', 'play-description');
      const paragraphs = sceneParagraphs(sceneText).map((text, index, all) => {
        const paragraph = element('p', [
          'play-narration',
          index === all.length - 1 && all.length > 1 ? 'play-exit-summary' : '',
        ].filter(Boolean).join(' '), text);
        return paragraph;
      });
      description.replaceChildren(...paragraphs);
      openingEntry.append(description);
    }
    const presentPersonIds = new Set(
      targets.filter(({ kind }) => kind === 'person').map(({ id }) => id),
    );
    const presentPeople = pack.characters.filter(({ id }) => presentPersonIds.has(id));
    log.querySelectorAll('.play-conversation-topics, .play-world-choices')
      .forEach((group) => group.remove());
    for (const person of presentPeople) {
      const conversation = state.conversation?.personId === person.id
        ? state.conversation : undefined;
      const availableTopicIds = new Set(
        conversation
          ? availableConversationTopics(world, state, person.id).map(({ id }) => id)
          : [],
      );
      const availableTopics = person.conversations?.filter(({ id }) =>
        availableTopicIds.has(id)) ?? [];
      if (availableTopics.length) {
        const topics = element('div', 'play-conversation-topics');
        topics.setAttribute('role', 'group');
        const topicHeading = element(
          'h3', 'play-conversation-heading', 'Choose a topic',
        );
        topicHeading.id = `play-conversation-${person.id}-heading`;
        topics.setAttribute('aria-labelledby', topicHeading.id);
        topics.append(topicHeading);
        for (const topic of availableTopics) {
          const visibleLabel = hideUndiscoveredNames(
            topic.label, pack, world, state, targets, knownPlaces, true,
          );
          const button = element('button', 'play-conversation-topic', visibleLabel);
          button.type = 'button';
          button.setAttribute('aria-label', `Choose topic for ${person.name}: ${visibleLabel}`);
          button.addEventListener('click', () => {
            input.value = `choose ${visibleLabel}`;
            form.requestSubmit();
          });
          topics.append(button);
        }
        log.firstElementChild?.append(topics);
      }
    }
    const worldChoices = targets.filter(({ kind }) => kind === 'choice');
    if (worldChoices.length) {
      const choices = element('div', 'play-world-choices');
      choices.setAttribute('role', 'group');
      choices.setAttribute('aria-label', 'Available actions');
      choices.append(element('h3', 'play-choice-heading', 'Choose an action'));
      for (const choice of worldChoices) {
        const button = element('button', 'play-world-choice', choice.name);
        button.type = 'button';
        button.addEventListener('click', () => {
          input.value = `choose ${choice.name}`;
          form.requestSubmit();
        });
        choices.append(button);
      }
      log.firstElementChild?.append(choices);
    }
    const foundEvidence = state.cluesRevealed.flatMap((id) => {
      const clue = pack.clues.find((entry) => entry.id === id);
      return clue ? [{
        name: clue.name,
        text: `${clue.sourceName ? `Read from ${clue.sourceName}. ` : 'Recorded in the notebook. '}${renderProse(
          clue.description ?? clue.text,
          pack, world, state, targets, knownPlaces,
        ).replace(/^Recorded evidence:\s*/i, '')}`,
      }] : [];
    });
    const confirmedFacts = storyFacts
      .filter((fact) => storyFactIsProved(fact, state.stepsDone))
      .map(({ claim }) => renderProse(
        claim, pack, world, state, targets, knownPlaces,
      ));
    carriedItems.replaceChildren(...state.itemsHeld.map((id) => {
      const item = world.items.find((entry) => entry.id === id);
      const target = targets.find((entry) => entry.kind === 'item' && entry.id === id);
      const entry = element('li', undefined, element('strong', undefined, target?.name ?? id));
      if (item?.recordsClues) {
        const records = element(
          'ul',
          'play-evidence-records',
          ...(foundEvidence.length
            ? foundEvidence.map(({ name, text }) => element(
              'li', undefined,
              element('strong', undefined, name),
              element('p', undefined, text),
            ))
            : [element('li', undefined, 'No evidence recorded yet.')]),
        );
        entry.append(
          element('section', 'play-evidence-recorded',
            element('h3', undefined, 'Evidence recorded'),
            records,
          ),
        );
        if (confirmedFacts.length) {
          entry.append(
            element('section', 'play-confirmed-facts',
              element('h3', undefined, 'Confirmed case facts'),
              element('ul', undefined, ...confirmedFacts.map((claim) =>
                element('li', undefined, claim))),
            ),
          );
        }
      }
      return entry;
    }));
    carriedDrawer.hidden = state.itemsHeld.length === 0;
    turns.textContent = `Turns taken: ${view.turns}`;
    if (state.recoveryPoints.length) {
      if (!recoveryDrawer.isConnected) sidebar.append(recoveryDrawer);
      recoveryDrawer.open = true;
    } else {
      recoveryDrawer.remove();
    }
    recoveryHistory.replaceChildren(...state.recoveryPoints.map((point) =>
      element('li', undefined,
        `Point ${point.id}: before “${point.label}” at ${point.turns} `
        + `${point.turns === 1 ? 'turn' : 'turns'}.`)));
    restore.setAttribute('aria-describedby', recoveryHistory.id);
    ending.hidden = !view.ended && !view.failed;
    endingText.textContent = view.failed
      ? 'This choice ended the current path. Restore your latest recovery point to keep playing.'
      : `You reached your goal in ${view.turns} `
        + `${view.turns === 1 ? 'turn' : 'turns'}. Type undo to go back a turn.`;
    const endingState = automaticOptionalSteps.size
      ? { ...state, stepsDone: state.stepsDone.filter((id) => !automaticOptionalSteps.has(id)) }
      : state;
    const selectedEnding = view.ended || view.failed
      ? matchingEnding(pack, plot, endingState) : undefined;
    authoredEnding.replaceChildren(...selectedEnding
      ? [newspaperArticle(renderProse(
        selectedEnding.text, pack, world, state, targets, knownPlaces,
      ))]
      : []);
    authoredEnding.hidden = !selectedEnding;
  };

  const commands = [...options.commands ?? []];
  const seenClues = new Set(state.cluesRevealed);
  const run = (command: string): { message: string; accepted: boolean } => {
    const directChoice = discoveredTargets(world, state).find((target) =>
      target.kind === 'choice'
        && normaliseName(target.name) === normaliseName(command));
    const effectiveCommand = directChoice ? `choose ${directChoice.name}` : command;
    const chooseTopic = effectiveCommand.match(/^choose\s+(.+)$/i)?.[1];
    const conversationPerson = state.conversation
      ? pack.characters.find(({ id }) => id === state.conversation?.personId)
      : undefined;
    const conversationTopic = chooseTopic && conversationPerson
      ? availableConversationTopics(world, state, conversationPerson.id).find((topic) =>
        [
          topic.label,
          ...(topic.aliases ?? []),
          hideUndiscoveredNames(
            topic.label,
            pack,
            world,
            state,
            discoveredTargets(world, state),
            knownPlacesByState.get(state) ?? currentPlaceTargets(state),
            true,
          ),
        ].some((label) =>
          normaliseTopicName(label) === normaliseTopicName(chooseTopic)))
      : undefined;
    const playerCommand = conversationPerson && conversationTopic
      ? `talk to ${conversationPerson.name} about ${conversationTopic.label}`
      : effectiveCommand;
    const parsed = parseCommand(playerCommand, discoveredTargets(world, state));
    const previousState = state;
    const turn = playCommand(world, state, playerCommand, {
      ...world, previouslySeenClues: seenClues,
    });
    state = turn.state;
    const newClues = state.cluesRevealed.filter((id) => !seenClues.has(id));
    for (const id of state.cluesRevealed) seenClues.add(id);
    const knownPlaces = new Set(
      knownPlacesByState.get(state) ?? knownPlacesByState.get(previousState) ?? [],
    );
    for (const { id } of discoveredTargets(world, state)    .filter(({ kind }) => kind === 'place')) {
      knownPlaces.add(id);
    }
    knownPlacesByState.set(state, knownPlaces);
    const personId = parsed.ok && parsed.action.kind === 'talk' && 'targetId' in parsed.action
      ? parsed.action.targetId : undefined;
    const person = personId ? pack.characters.find(({ id }) => id === personId) : undefined;
    const topic = parsed.ok && parsed.action.kind === 'talk' && 'topic' in parsed.action
      ? parsed.action.topic : undefined;
    const availableTopicIds = personId
      ? new Set(availableConversationTopics(world, previousState, personId).map(({ id }) => id))
      : new Set<string>();
    const conversation = person && topic
      ? person.conversations?.find((entry) =>
        availableTopicIds.has(entry.id)
        && [entry.label, ...(entry.aliases ?? [])].some((label) =>
          normaliseTopicName(label) === normaliseTopicName(topic)))
      : undefined;
    const unknownTopic = parsed.ok && parsed.action.kind === 'talk'
      && 'topic' in parsed.action && !conversation;
    const accepted = parsed.ok && !unknownTopic
      && (!['move', 'take', 'use', 'choose', 'undo', 'restore', 'hint']
        .includes(parsed.action.kind) || state !== previousState);
    const moved = parsed.ok && parsed.action.kind === 'move'
      && state.placeId !== previousState.placeId;
    const arrivalName = discoveredTargets(world, state)
      .find(({ kind, id }) => kind === 'place' && id === state.placeId)?.name
      ?? state.placeId;
    const arrivalLabel = `${arrivalName.charAt(0).toLowerCase()}${arrivalName.slice(1)}`;
    const arrivalPlace = moved
      ? pack.places.find(({ id }) => id === state.placeId)
      : undefined;
    const arrivalNarration = arrivalPlace
      ? renderProse(withoutHeldItemSentences(proseForState(
        arrivalPlace.description, arrivalPlace.descriptionVariants, pack, state,
      ), pack, state), pack, world, state, discoveredTargets(world, state), knownPlaces)
      : '';
    let response = moved
      ? `You arrive at the ${arrivalLabel}.${newClues.length
        ? ' New evidence was recorded.' : ''} ${arrivalNarration}`
      : person
      ? conversation
        ? `${turn.conversationOpening
          ? `${turn.conversationOpening} ${renderProse(
            person.motive, pack, world, state, discoveredTargets(world, state), knownPlaces,
          )} `
          : ''}${turn.message} ${renderProse(
            proseForState(
              conversation.response, conversation.responseVariants, pack, state,
            ), pack, world, state, discoveredTargets(world, state), knownPlaces,
          )}`
        : topic
          ? turn.message
          : `${turn.message} ${renderProse(
            person.motive, pack, world, state, discoveredTargets(world, state), knownPlaces,
          )}`
      : turn.message;
    const examinedObjectId = parsed.ok && parsed.action.kind === 'examine'
      && parsed.action.targetKind === 'object' && 'targetId' in parsed.action
      ? parsed.action.targetId : undefined;
    const inspectedClueId = parsed.ok && parsed.action.kind === 'examine'
      && parsed.action.targetKind === 'clue' && 'targetId' in parsed.action
      ? parsed.action.targetId
      : examinedObjectId
        ? pack.places.flatMap(({ details = [] }) => details)
          .find(({ id }) => id === examinedObjectId)?.revealClueId
        : undefined;
    const inspectedItemId = parsed.ok && parsed.action.kind === 'examine'
      && parsed.action.targetKind === 'item' && 'targetId' in parsed.action
      ? parsed.action.targetId : undefined;
    const inspectedItemClues = new Set(
      pack.items.find(({ id }) => id === inspectedItemId)?.revealClueIds ?? [],
    );
    for (const id of newClues) {
      if (id === inspectedClueId || inspectedItemClues.has(id)) continue;
      const clue = pack.clues.find((entry) => entry.id === id);
      if (clue) {
        const clueText = renderProse(
          clue.discoveryText ?? clue.text, pack, world, state,
          discoveredTargets(world, state), knownPlaces,
        );
        response += clue.sourceName
          ? ` You also find ${clue.name} with the ${clue.sourceName.toLowerCase()}. ${clueText}`
          : ` ${clueText}`;
      }
    }
    if (!parsed.ok && ['unknown-command', 'unknown-target'].includes(parsed.problem)
      && !/^Nothing unusual catches your eye\.|^There is nothing unusual about /.test(
        response,
      )) {
      response += ` ${actionRecovery(
        pack, world, state, knownPlaces,
      )}`;
    }
    const completedSteps = [...pack.puzzles, ...pack.optionalDiscoveries]
      .filter(({ id }) => state.stepsDone.includes(id) && !previousState.stepsDone.includes(id));
    if (completedSteps.length) {
      response += ` ${completedSteps.map(({ completion }) => renderProse(
        completion, pack, world, state, discoveredTargets(world, state), knownPlaces,
      )).join(' ')}`;
    }
    if (parsed.ok && parsed.action.kind === 'compare' && completedSteps.length) {
      const comparisons = completedSteps.flatMap(({ comparison }) =>
        comparison ? [renderProse(
          comparison, pack, world, state,
          discoveredTargets(world, state), knownPlaces,
        )] : []);
      if (comparisons.length) response = `${comparisons.join(' ')} ${response}`.trim();
    }
    const newFacts = storyFacts.filter((fact) =>
      storyFactIsProved(fact, state.stepsDone)
      && !storyFactIsProved(fact, previousState.stepsDone));
    const additionalFacts = newFacts.map(({ claim }) => claim)
      .filter((claim) => !responseExplainsFact(response, claim, pack));
    if (additionalFacts.length) response += ` ${additionalFacts.join(' ')}`;
    if (!previousState.goalReached && state.goalReached) {
      const endingState = automaticOptionalSteps.size
        ? { ...state, stepsDone: state.stepsDone.filter((id) => !automaticOptionalSteps.has(id)) }
        : state;
      const selectedEnding = matchingEnding(pack, plot, endingState);
      if (selectedEnding) {
        response += ` Ending: ${renderProse(
          selectedEnding.text, pack, world, state,
          discoveredTargets(world, state), knownPlaces,
        )}`;
      }
    }
    const safeResponse = hideUndiscoveredNames(
      playerLanguage(response),
      pack, world, state, discoveredTargets(world, state), knownPlaces, true,
    );
    const responseParagraphs = person && !topic
      ? [
        hideUndiscoveredNames(
          playerLanguage(turn.message),
          pack, world, state, discoveredTargets(world, state), knownPlaces, true,
        ),
        hideUndiscoveredNames(
          playerLanguage(renderProse(
            person.motive, pack, world, state,
            discoveredTargets(world, state), knownPlaces,
          )),
          pack, world, state, discoveredTargets(world, state), knownPlaces, true,
        ),
      ]
      : sceneParagraphs(safeResponse);
    const loggedCommand = person && conversation && !/^choose\s+/i.test(command)
      ? `talk to ${person.name} about ${conversation.label}`
      : command;
    const paragraphs = responseParagraphs.flatMap((text) =>
      text.split(/(?=You also find )/).filter(Boolean).map((part) => part.trim()));
    const responsePlace = pack.places.find(({ id }) => id === state.placeId)?.name
      ?? arrivalName;
    log.prepend(element('li', 'play-entry',
      element('p', 'play-turn-marker', responsePlace),
      element('p', 'play-typed', `> ${hideUndiscoveredNames(
        loggedCommand, pack, world, state, discoveredTargets(world, state), knownPlaces,
      )}`), ...paragraphs.map((text) => element('p', 'play-narration', text))));
    return { message: safeResponse, accepted };
  };
  commands.forEach(run);

  restore.addEventListener('click', () => {
    input.value = 'restore';
    form.requestSubmit();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    // Save files only accept plain, single-line command text.
    if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(input.value)) {
      announcer.className = 'error';
      announcer.replaceChildren(element('span', undefined,
        'Use plain text without tabs, line breaks or control characters.'));
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    const command = input.value.trim();
    if (!command) return;
    let limitMessage: string | undefined;
    if (commands.length >= MAX_SAVE_COMMANDS) {
      limitMessage = 'This adventure has reached the save command limit. Your existing progress can still be saved, but no more commands can be added.';
    } else {
      try {
        // Unpaired surrogates use six JSON characters each: the largest valid name.
        exportSaveFile(createSave(
          '\ud800'.repeat(MAX_SAVE_NAME_LENGTH), selectedStory.id, [...commands, command], new Date(),
        ));
      } catch (error) {
        if (!(error instanceof SaveError)) throw error;
        limitMessage = error.problem === 'too-large'
          ? 'This command would exceed the save file limit. Try a shorter command. Your existing progress can still be saved.'
          : error.message;
      }
    }
    if (limitMessage) {
      announcer.className = 'error';
      announcer.replaceChildren(element('span', undefined, limitMessage));
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    const { message, accepted } = run(command);
    announcer.className = 'visually-hidden';
    log.scrollTop = 0;
    historyEmpty.hidden = true;
    // A fresh node is announced even when the text repeats the last response.
    const endingNow = state.goalReached
      ? ` You reached your goal in ${state.turns} ${state.turns === 1 ? 'turn' : 'turns'}.`
      : '';
    announcer.replaceChildren(element('span', undefined, `${message}${endingNow}`));
    if (solutionStatus) {
      solutionRoute = findWinningCommands(world, state);
      solutionRouteIndex = 0;
      solutionStatus.textContent = solutionRoute.length
        ? `Solution route refreshed. ${solutionRoute.length} commands remain.`
        : 'No winning route found.';
      updateSolutionControls?.();
    }
    if (!accepted) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      update();
      return;
    }
    commands.push(command);
    input.value = '';
    input.focus();
    update();
    options.onCommand?.([...commands]);
  });

  update();
  let solutionPanel: HTMLElement | undefined;
  let solutionStatus: HTMLParagraphElement | undefined;
  let solutionRoute: readonly string[] = [];
  let solutionRouteIndex = 0;
  let updateSolutionControls: (() => void) | undefined;
  if (solutionModeEnabled()) {
    solutionRoute = findWinningCommands(world, state);
    solutionStatus = element('p', undefined, solutionRoute.length
      ? `Winning route: ${solutionRoute.length} commands.`
      : 'No winning route found.');
    solutionStatus.setAttribute('role', 'status');
    solutionStatus.setAttribute('aria-live', 'polite');
    const reset = element('button', undefined, 'Reset solution');
    reset.type = 'button';
    const step = element('button', undefined, 'Next solution command');
    step.type = 'button';
    const runAll = element('button', undefined, 'Run solution');
    runAll.type = 'button';
    updateSolutionControls = (): void => {
      const exhausted = solutionRouteIndex >= solutionRoute.length;
      step.disabled = solutionRoute.length === 0 || exhausted;
      runAll.disabled = solutionRoute.length === 0 || exhausted;
    };
    reset.addEventListener('click', () => {
      state = startPlay(world);
      seenClues.clear();
      for (const id of state.cluesRevealed) seenClues.add(id);
      solutionRoute = findWinningCommands(world, state);
      solutionRouteIndex = 0;
      log.replaceChildren(openingEntry);
      solutionStatus!.textContent = solutionRoute.length
        ? `Solution reset. ${solutionRoute.length} commands remain.`
        : 'No winning route found.';
      updateSolutionControls?.();
      update();
      input.focus();
    });
    step.addEventListener('click', () => {
      if (solutionRouteIndex >= solutionRoute.length) return;
      const before = state;
      const command = solutionRoute[solutionRouteIndex];
      run(command);
      if (state === before) {
        solutionRoute = findWinningCommands(world, state);
        solutionRouteIndex = 0;
        solutionStatus!.textContent = `Solution command “${command}” could not change the state. Reset or continue manually.`;
        updateSolutionControls?.();
        return;
      }
      solutionRouteIndex += 1;
      solutionStatus!.textContent = state.goalReached
        ? `Solution reached the goal in ${solutionRouteIndex} commands.`
        : `${solutionRouteIndex} of ${solutionRoute.length} solution commands run.`;
      updateSolutionControls?.();
      update();
      log.scrollTop = 0;
    });
    runAll.addEventListener('click', () => {
      solutionRoute = findWinningCommands(world, state);
      solutionRouteIndex = 0;
      while (solutionRouteIndex < solutionRoute.length && !state.goalReached) {
        const before = state;
        run(solutionRoute[solutionRouteIndex]);
        if (state === before) break;
        solutionRouteIndex += 1;
      }
      solutionStatus!.textContent = state.goalReached
        ? `Solution reached the goal in ${solutionRouteIndex} commands.`
        : `${solutionRouteIndex} of ${solutionRoute.length} solution commands run.`;
      updateSolutionControls?.();
      update();
      log.scrollTop = log.scrollHeight;
    });
    step.disabled = solutionRoute.length === 0;
    runAll.disabled = solutionRoute.length === 0;
    solutionPanel = element('aside', 'solution-panel',
      element('h2', undefined, 'Solution mode'), solutionStatus!, reset, step, runAll);
  }
  const workspace = element('div', 'play-workspace', ending, history, announcer);
  workspace.setAttribute('role', 'region');
  workspace.setAttribute('aria-labelledby', historyHeading.id);
  const screen = element('div', 'play-screen',
    ...(solutionPanel ? [solutionPanel] : []),
    workspace, fieldNotes);
  target.replaceChildren(title, screen);
  return true;
}

// Lay out the known graph in levels; its world has connections, not compass directions.
function renderVisitedMap(
  map: HTMLElement, world: PlayWorld, state: PlayState,
  places: readonly (CommandTarget & { readonly safeName: string })[],
  travel: (name: string) => void,
): void {
  const visited = new Set(state.placesVisited);
  const open = world.exits.filter((exit) => exit.fromPlaceId !== exit.toPlaceId
    && (!exit.locked || state.unlockedExits.includes(exit.id)));
  const frontier = new Set(open.filter(({ fromPlaceId }) =>
    fromPlaceId === state.placeId).map(({ toPlaceId }) => toPlaceId));
  const edges = open.filter((exit) =>
    (visited.has(exit.fromPlaceId) && visited.has(exit.toPlaceId))
    || (exit.fromPlaceId === state.placeId && frontier.has(exit.toPlaceId)));
  const visibleIds = new Set([...visited, ...frontier]);
  const visible = places.filter(({ id }) => visibleIds.has(id));
  const levels = new Map<string, number>();
  for (const root of [world.startPlaceId, ...visible.map(({ id }) => id)]) {
    if (!visibleIds.has(root) || levels.has(root)) continue;
    const firstLevel = levels.size ? Math.max(...levels.values()) + 1 : 0;
    levels.set(root, firstLevel);
    const queue = [root];
    for (let index = 0; index < queue.length; index++) {
      const id = queue[index];
      for (const edge of edges) {
        const neighbour = edge.fromPlaceId === id ? edge.toPlaceId
          : edge.toPlaceId === id ? edge.fromPlaceId : undefined;
        if (neighbour && !levels.has(neighbour)) {
          levels.set(neighbour, levels.get(id)! + 1);
          queue.push(neighbour);
        }
      }
    }
  }
  const rows: typeof visible[] = [];
  for (const place of visible) {
    const level = levels.get(place.id)!;
    (rows[level] ??= []).push(place);
  }
  const ordered = rows.flat();
  const width = 220;
  const rowHeight = 68;
  const height = Math.max(rowHeight, ordered.length * rowHeight);
  const positions = new Map<string, { x: number; y: number }>();
  ordered.forEach((place, index) => {
    positions.set(place.id, {
      x: index % 2 === 0 ? 54 : 166,
      y: index * rowHeight + 34,
    });
  });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('play-map-routes');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('aria-hidden', 'true');
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
  marker.id = 'play-map-arrow';
  marker.setAttribute('viewBox', '0 0 8 8');
  marker.setAttribute('refX', '7');
  marker.setAttribute('refY', '4');
  marker.setAttribute('markerWidth', '8');
  marker.setAttribute('markerHeight', '8');
  marker.setAttribute('markerUnits', 'userSpaceOnUse');
  marker.setAttribute('orient', 'auto');
  const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  arrow.setAttribute('d', 'M 0 0 L 8 4 L 0 8 Z');
  marker.append(arrow);
  defs.append(marker);
  svg.append(defs);
  for (const edge of edges) {
    const from = positions.get(edge.fromPlaceId);
    const to = positions.get(edge.toPlaceId);
    if (!from || !to) continue;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const inset = Math.min(46 / Math.abs(dx || 0.001), 27 / Math.abs(dy || 0.001));
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', String(from.x + dx * inset));
    line.setAttribute('y1', String(from.y + dy * inset));
    line.setAttribute('x2', String(to.x - dx * inset));
    line.setAttribute('y2', String(to.y - dy * inset));
    line.setAttribute('marker-end', 'url(#play-map-arrow)');
    svg.append(line);
  }

  const list = element('ul', 'play-map-list');
  for (const place of ordered) {
    const position = positions.get(place.id)!;
    const current = place.id === state.placeId;
    const nearby = edges.some((edge) => edge.fromPlaceId === state.placeId && edge.toPlaceId === place.id);
    const node = element('li', `play-map-node${current ? ' play-map-current' : ''}`);
    node.style.left = `${position.x}px`;
    node.style.top = `${position.y}px`;
    if (current) {
      node.append(element('strong', 'play-map-place', place.safeName),
        element('span', 'play-map-status', 'Current'));
    } else if (nearby) {
      const button = element('button', 'play-map-destination play-map-travel',
        element('strong', 'play-map-place', place.safeName),
        element('span', 'play-map-status', visited.has(place.id) ? 'Travel here' : 'Explore here'));
      button.type = 'button';
      button.disabled = state.goalReached;
      button.setAttribute('aria-label', `Go to ${place.safeName}`);
      button.addEventListener('click', () => travel(place.name));
      node.append(button);
    } else {
      node.append(element('strong', 'play-map-place', place.safeName),
        element('span', 'play-map-status', visited.has(place.id) ? 'Visited' : 'Nearby'));
    }
    const routes = visible.filter((other) =>
      edges.some((edge) => edge.fromPlaceId === place.id && edge.toPlaceId === other.id));
    node.append(element('span', 'visually-hidden', routes.length
      ? ` Open routes from ${place.safeName}: ${routes.map(({ safeName }) => safeName).join(', ')}.`
      : ` No open routes from ${place.safeName} to other shown Places.`));
    list.append(node);
  }
  const canvas = element('div', 'play-map-canvas', svg, list);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const scroll = element('div', 'play-map-scroll', canvas);
  scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', 'Map of visited Places');
  const count = `${visible.length} ${visible.length === 1 ? 'Place' : 'Places'} shown`;
  map.replaceChildren(element('div', 'play-map-heading',
    element('h2', undefined, 'Places'), element('p', 'play-map-count', count)),
    element('p', 'play-map-help',
      'Arrows show open routes between visited Places. Select a nearby Place to travel.'),
    scroll);
  requestAnimationFrame(() => {
    const current = positions.get(state.placeId);
    if (current) scroll.scrollTop = Math.max(0, current.y - scroll.clientHeight / 2);
  });
}

function playerLanguage(text: string): string {
  return text.replace(/Clues found/g, 'Evidence found');
}

/** Matches a displayed topic while ignoring its optional sentence punctuation. */
function normaliseTopicName(topic: string): string {
  return normaliseName(topic.replace(/[\s.!?,;:]+$/, ''));
}

// Scene prose is authored as visible-room copy, so takeable items leave it once carried.
function withoutHeldItemSentences(
  prose: Prose,
  pack: ContentPack,
  state: PlayState,
): Prose {
  const labels = pack.items.flatMap((item) =>
    state.itemsHeld.includes(item.id) && item.carryable !== false
      ? [item.name, item.id, item.id.replace(/[-_]+/g, ' '), ...aliasesFor(item.name)] : []);
  if (!labels.length) return prose;
  const visible = (part: string) => part
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !labels.some((label) =>
      sentence.toLocaleLowerCase().includes(label.toLocaleLowerCase())))
    .join(' ');
  const remaining: Array<string | Extract<Prose[number], object>> = [];
  for (const part of prose) {
    if (typeof part !== 'string') {
      remaining.push(part);
      continue;
    }
    const text = visible(part);
    if (text) remaining.push(text);
  }
  return remaining;
}

/**
 * Selects the last authored prose variant whose Story conditions match.
 *
 * @param prose - Base prose to show when no variant matches.
 * @param variants - Ordered conditional replacements.
 * @param pack - Content that owns the Story condition data.
 * @param state - Deterministic player state to test.
 * @returns The prose selected for this state.
 */
export function proseForState(
  prose: Prose,
  variants: readonly ConditionalProse[] | undefined,
  pack: ContentPack,
  state: PlayState,
): Prose {
  let selected = prose;
  for (const variant of variants ?? []) {
    if (matchesStoryConditions(pack, variant.conditions, state)) {
      selected = variant.text;
    }
  }
  return selected;
}

function responseExplainsFact(response: string, claim: string, pack: ContentPack): boolean {
  const normalise = (text: string) => text.toLowerCase().trim().replace(/[.!?]+$/, '');
  const statement = normalise(claim);
  const text = normalise(response);
  if (text.includes(statement)) return true;
  // A completion can name the item where its proof claim says "it".
  return /\bit\b/i.test(statement) && pack.items.some(({ name }) =>
    [name, `the ${name}`].some((item) =>
      text.includes(statement.replace(/\bit\b/gi, item.toLowerCase()))));
}

function sceneParagraphs(text: string): string[] {
  if (text.includes('\n')) {
    return text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  }
  const exitPattern = /(?:Open doors|Doors|Paths|Ways) lead to |The open door leads to |Ways out: /g;
  const exits = [...text.matchAll(exitPattern)];
  const exitStart = exits.at(-1)?.index ?? -1;
  if (exitStart <= 0 || !text.endsWith('.')) return [text];
  return [text.slice(0, exitStart).trim(), text.slice(exitStart).trim()];
}

/** Builds the shared semantic newspaper from existing Ending prose. */
function newspaperArticle(text: string): HTMLElement {
  const blocks = text.split(/\n\s*\n/).map((block) =>
    block.split('\n').map((line) => line.trim()).filter(Boolean)).filter(
    (block) => block.length > 0,
  );
  const [publication, headline] = blocks.shift() ?? [];
  if (!publication || !headline) {
    throw new RangeError('Ending newspaper text needs a publication and headline.');
  }
  const hasByline = /^By /i.test(blocks[0]?.[0] ?? '');
  const byline = hasByline
    ? blocks.shift()![0]
    : 'By the North Coast news desk';
  const headlineId = 'play-ending-headline';
  const masthead = element(
    'p', 'play-ending-masthead play-ending-publication', publication,
  );
  const heading = element('h3', 'play-ending-headline', headline);
  heading.id = headlineId;
  const header = element(
    'header', 'play-ending-header',
    masthead,
    heading,
    element('p', 'play-ending-byline', byline),
  );
  const body = element('div', 'play-ending-body');
  let currentSection: HTMLElement | undefined;
  let sectionNumber = 0;
  for (const block of blocks) {
    if (block.length === 1 && currentSection === undefined) {
      body.append(element('p', 'play-ending-lead play-ending-copy', block[0]));
    } else if (block.length === 1 && currentSection) {
      currentSection.append(element('p', 'play-ending-copy', block[0]));
    } else {
      sectionNumber += 1;
      const subhead = element('h4', 'play-ending-subhead', block[0]);
      subhead.id = `${headlineId}-section-${sectionNumber}`;
      currentSection = element(
        'section', 'play-ending-section', subhead,
        ...block.slice(1).map((paragraph) =>
          element('p', 'play-ending-copy', paragraph)),
      );
      currentSection.setAttribute('aria-labelledby', subhead.id);
      body.append(currentSection);
    }
  }
  const article = element('article', 'play-ending-newspaper', header, body);
  article.setAttribute('aria-labelledby', headlineId);
  return article;
}

function proseText(prose: Prose): string {
  return prose.filter((part): part is string => typeof part === 'string').join('');
}

function publicEntityIds(pack: ContentPack, text: string): string[] {
  const normalised = text.toLowerCase();
  const entities = [
    ...pack.places.map(({ id, name }) => ({ id: `place:${id}`, name })),
    ...pack.characters.map(({ id, name }) => ({ id: `person:${id}`, name })),
    ...pack.items.map(({ id, name }) => ({ id: `item:${id}`, name })),
    ...pack.clues.map(({ id, name }) => ({ id: `clue:${id}`, name })),
  ];
  return entities.filter(({ name }) => [name, ...aliasesFor(name)].some((label) =>
    new RegExp(
      `(^|[^\\p{L}\\p{N}_])${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}\\p{N}_])`,
      'iu',
    ).test(normalised),
  )).map(({ id }) => id);
}

function actionRecovery(
  pack: ContentPack, world: PlayWorld, state: PlayState, knownPlaces: ReadonlySet<string>,
): string {
  const current = [...pack.puzzles, ...pack.optionalDiscoveries].find(({ id }) => {
    const step = world.solution.steps.find((candidate) => candidate.id === id);
    return step && step.placeId === state.placeId && !state.stepsDone.includes(id)
      && matchesStoryConditions(pack, step.conditions, state);
  });
  const targets = discoveredTargets(world, state);
  if (current) {
    const prompt = renderProse(current.prompt, pack, world, state, targets, knownPlaces);
    const explicit = /To do that,\s*type:\s*([^.!?]+)/i.exec(prompt)?.[1]?.trim();
    if (explicit) {
      const goal = prompt.replace(/\s+To do that,\s*type:\s*[^.!?]+[.!?]?$/i, '');
      return naturalRecovery(goal, explicit, targets);
    }
    const actionNames = targets.flatMap((target) => {
      if (target.kind === 'item' && state.itemsHeld.includes(target.id)) {
        return [`use ${target.name}`];
      }
      if (target.kind === 'item') return [`take ${target.name}`];
      if (target.kind === 'object') return [`examine ${target.name}`];
      if (target.kind === 'choice') return [`choose ${target.name}`];
      return [];
    });
    const evidence = targets.filter(({ kind }) => kind === 'item' || kind === 'clue');
    const comparisons = evidence.flatMap((first, index) =>
      evidence.slice(index + 1).flatMap((second) =>
        state.itemsHeld.includes(first.id) || state.cluesRevealed.includes(first.id)
          ? [`compare ${first.name} with ${second.name}`]
          : []));
    const suggestion = [prompt, ...actionNames, ...comparisons].find((candidate) =>
      playCommand(world, state, candidate).state !== state);
    if (suggestion) return `Try now: ${suggestion}`;
  }
  const person = targets.find(({ kind }) => kind === 'person');
  if (person) return `Try: talk to ${person.name}.`;
  const item = targets.find(({ kind, id }) => kind === 'item' && !state.itemsHeld.includes(id));
  if (item) return `Try: take ${item.name}.`;
  const place = discoveredTargets(world, state)
    .find(({ kind, id }) => kind === 'place' && id !== state.placeId);
  return place ? `Try: go ${place.name}.` : 'Try: look around or type help.';
}

function naturalRecovery(goal: string, explicit: string, targets: readonly CommandTarget[]): string {
  const returned = /^Return (.+?) to (its|the) (.+)[.!?]?$/i.exec(goal);
  if (returned) {
    const itemName = returned[1].replace(/^the\s+/i, '').toLowerCase();
    const heldItem = targets.find(({ kind, name }) =>
      kind === 'item' && name.toLowerCase().replace(/^the\s+/i, '') === itemName);
    if (heldItem) {
      return `Try: use ${heldItem.name} to return it to ${returned[2].toLowerCase()} ${returned[3]}.`;
    }
  }
  return `Try: ${explicit}.`;
}

// One place to build elements, so text always goes in through textContent.
function element<K extends keyof HTMLElementTagNameMap>(
  tag: K, className?: string, ...children: (string | Node)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const child of children) {
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}
