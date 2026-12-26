import type { AdventureWorld } from './adventure-world';
import type { CommandTarget } from './engine/commands';
import { commandKeywords, normaliseName, parseCommand } from './engine/commands';
import {
  availableConversationTopics, discoveredTargets, playCommand, startPlay,
  type PlayState, type PlayWorld,
} from './engine/play';
import type {
  ConditionalProse, ContentPack, EntityReference, PlotStructure, Prose,
} from './content/format';
import { matchingEnding, matchesStoryConditions } from './content/story';
import { aliasesFor, worldNamesFrom } from './content/world-names';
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
      choiceNames: selectedStory.decisionChoices.map(({ stepId, label, response }) => ({
        id: stepId,
        name: label,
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
  const currentLocationHeading = element('h2', 'play-place-name');
  currentLocationHeading.id = 'play-current-location-heading';
  const description = element('p', 'play-description');
  const peopleHeading = element('h3', undefined, 'People here');
  const people = element('ul', 'play-people');
  const itemsHeading = element('h3', undefined, 'Things here');
  const itemsHere = element('ul', 'play-items-here');
  const storyHeading = element('h3', undefined, 'Story');
  const story = element('ul', 'play-story');
  const place = element('section', 'play-place', currentLocationHeading,
    peopleHeading, people, itemsHeading, itemsHere, storyHeading, story);
  place.setAttribute('aria-labelledby', currentLocationHeading.id);

  const log = element('ol', 'play-log');
  log.tabIndex = 0;
  log.setAttribute('aria-label', 'What has happened so far');
  const historyHeading = element('h2', undefined, 'What happened so far');
  historyHeading.id = 'play-history-heading';
  const historyEmpty = element('p', 'play-history-empty',
    'Your commands and the story’s responses will appear here.');
  const history = element('section', 'play-history', historyHeading, historyEmpty, log);
  history.setAttribute('aria-labelledby', historyHeading.id);
  const openingEntry = element('li', 'play-entry play-scene-entry', description);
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
  input.setAttribute('aria-describedby', announcer.id);
  const label = element('label', undefined, 'What do you do?');
  label.htmlFor = input.id;
  const commandHint = element('p', 'play-command-hint',
    'Type look to inspect a place, or name a visible action.');
  commandHint.id = 'play-command-hint';
  input.setAttribute('aria-describedby', `${announcer.id} ${commandHint.id}`);
  const form = element('form', 'play-command',
    label, input, element('button', undefined, 'Go'), commandHint);
  form.setAttribute('aria-label', 'Give a command');

  const inventory = element('ul');
  const clues = element('ul');
  const map = element('section', 'play-map');
  map.setAttribute('aria-label', 'Visited Places map');
  const caseProgress = element('section', 'play-case-progress');
  const peopleInvolved = element('ul', 'play-people-involved');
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
  const carriedDrawer = drawer('Things carried', 'play-carried-drawer', inventory);
  const evidenceDrawer = drawer('Evidence and facts', 'play-evidence-drawer', clues, caseProgress);
  const peopleDrawer = drawer('People involved', 'play-people-drawer', peopleInvolved);
  const recoveryDrawer = drawer('Recovery', 'play-recovery-drawer', turns, recovery);
  const mapDrawer = drawer('Visited Places', 'play-map-drawer', map);
  const sidebar = element('section', 'play-sidebar',
    carriedDrawer, evidenceDrawer, peopleDrawer, recoveryDrawer);
  sidebar.setAttribute('aria-label', 'Evidence and progress');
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
  const authoredEnding = element('p', 'play-authored-ending');
  const ending = element('section', 'play-ending',
    element('h2', undefined, 'Ending'), endingText, authoredEnding);
  ending.setAttribute('aria-label', 'Ending');
  const readButton = (name: string): HTMLButtonElement => {
    const button = element('button', 'play-read-control', `Read ${name}`);
    button.type = 'button';
    button.setAttribute('aria-label', `Read ${name}`);
    button.addEventListener('click', () => {
      input.value = `read ${name}`;
      form.requestSubmit();
    });
    return button;
  };
  const update = () => {
    historyEmpty.hidden = log.children.length > 0;
    const view = describePlay(world, state);
    const targets = discoveredTargets(world, state);
    const knownPlaces = knownPlacesByState.get(state) ?? currentPlaceTargets(state);
    currentLocationHeading.textContent = view.placeName;
    renderVisitedMap(map, world, state, targets.filter(({ kind }) => kind === 'place').map((place) => ({
      ...place,
      safeName: hideUndiscoveredNames(place.name, pack, world, state, targets, knownPlaces),
    })), (name) => {
      input.value = `go ${name}`;
      form.requestSubmit();
    });
    const authoredPlace = pack.places.find(({ id }) => id === state.placeId);
    const opening = state.placeId === world.startPlaceId
      ? renderProse(plot.introduction, pack, world, state, targets, knownPlaces, false)
      : '';
    const placeNarration = authoredPlace
      ? renderProse(proseForState(
        authoredPlace.description, authoredPlace.descriptionVariants, pack, state,
      ), pack, world, state, targets, knownPlaces) : '';
    const sceneText = [
      opening,
      `Your objective is to ${objectiveText.charAt(0).toLowerCase()}${objectiveText.slice(1)}`,
      placeNarration,
    ].filter(Boolean).join(' ');
    if (!description.textContent) description.textContent = sceneText;
    const presentPeople = pack.characters.filter(({ placeId }) =>
      placeId === state.placeId && world.places.some(({ id }) => id === placeId));
    people.replaceChildren(...presentPeople.map((person) => {
      const row = element('li', undefined,
        element('strong', undefined, person.name),
        element('p', undefined, renderProse(
          person.description, pack, world, state, targets, knownPlaces)));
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
          button.setAttribute('aria-label', `Ask ${person.name} about ${visibleLabel}`);
          button.addEventListener('click', () => {
            input.value = `talk to ${person.name} about ${topic.label}`;
            form.requestSubmit();
          });
          topics.append(button);
        }
        row.append(topics);
      }
      return row;
    }));
    peopleHeading.hidden = !presentPeople.length;
    people.hidden = !presentPeople.length;

    const presentItems = world.items.flatMap(({ id, placeId }) => {
      if (placeId !== state.placeId || state.itemsHeld.includes(id)) return [];
      const item = pack.items.find((entry) => entry.id === id);
      return item ? [{
        name: item.name, text: renderProse(item.description, pack, world, state, targets, knownPlaces),
      }] : [];
    });
    const visibleEvidence = (authoredPlace?.details ?? []).flatMap((detail) => {
      if (!detail.revealClueId || state.cluesRevealed.includes(detail.revealClueId)) return [];
      const button = element('button', 'play-inspect-control', `Inspect ${detail.name}`);
      button.type = 'button';
      button.setAttribute('aria-label', `Inspect ${detail.name}`);
      button.addEventListener('click', () => {
        input.value = `examine ${detail.name}`;
        form.requestSubmit();
      });
      return [element('li', undefined,
        element('strong', undefined, detail.name),
        element('p', undefined, `${detail.description} This remains part of the room until recorded.`),
        button)];
    });
    const thingCount = presentItems.length + visibleEvidence.length;
    itemsHere.replaceChildren(
      ...presentItems.map(({ name, text }) =>
        element('li', undefined, element('strong', undefined, name), element('p', undefined, text))),
      ...visibleEvidence,
    );
    itemsHeading.hidden = !thingCount;
    itemsHere.hidden = !thingCount;

    const placeStory = [...pack.puzzles, ...pack.optionalDiscoveries]
      .filter(({ id, placeId }) => placeId === state.placeId
        && !automaticOptionalSteps.has(id)
        && world.solution.steps.some((step) => step.id === id))
      .map((step) => ({
        text: renderProse(state.stepsDone.includes(step.id) ? step.completion : step.prompt,
          pack, world, state, targets, knownPlaces),
      }));
    story.replaceChildren(...placeStory.map(({ text }) => element('li', undefined, text)));
    storyHeading.hidden = !placeStory.length;
    story.hidden = !placeStory.length;

    const carried = state.itemsHeld.map((id, index) => {
      const item = pack.items.find((entry) => entry.id === id);
      const row = element('li', undefined,
        element('strong', undefined, view.inventory[index]));
      if (item) {
        row.append(element('p', undefined,
          renderProse(item.description, pack, world, state, targets, knownPlaces)));
        if (item.reading) row.append(readButton(view.inventory[index]));
      }
      return row;
    });
    inventory.replaceChildren(...(carried.length
      ? carried : [element('li', undefined, 'You are not carrying anything.')]));
    carriedDrawer.hidden = !carried.length;
    const foundEvidence = state.cluesRevealed.flatMap((id) => {
      const clue = pack.clues.find((entry) => entry.id === id);
      return clue ? [{
        name: clue.name,
        text: `Recorded evidence: ${renderProse(
          clue.description ?? clue.discoveryText ?? clue.text,
          pack, world, state, targets, knownPlaces,
        ).replace(/^Recorded evidence:\s*/i, '')}`,
      }] : [];
    });
    clues.replaceChildren(...(foundEvidence.length
      ? foundEvidence.map(({ name, text }) => {
        const row = element('li', undefined,
          element('strong', undefined, name), element('p', undefined, text));
        row.append(readButton(name));
        return row;
      })
      : [element('li', undefined, 'No evidence found yet.')]));
    evidenceDrawer.hidden = !foundEvidence.length;
    const provedFacts = storyFacts.filter((fact) =>
      storyFactIsProved(fact, state.stepsDone));
    const factsList = element('ul');
    factsList.replaceChildren(...provedFacts.map((fact) =>
      element('li', 'case-fact-proved',
        hideUndiscoveredNames(fact.claim, pack, world, state, targets, knownPlaces, true))));
    caseProgress.replaceChildren(...(provedFacts.length
      ? [element('h2', undefined, 'Facts established'), factsList]
      : []));
    fillDetails(peopleInvolved, pack.characters.flatMap((person) =>
      (person.testimony ?? []).flatMap((entry) =>
        state.stepsDone.includes(entry.sourceStepId) ? [{
          name: person.name,
          text: renderProse(entry.summary, pack, world, state, targets, knownPlaces),
        }] : [])),
    );
    peopleDrawer.hidden = !peopleInvolved.children.length;
    turns.textContent = `Turns taken: ${view.turns}`;
    recovery.hidden = !state.recoveryPoints.length;
    recoveryDrawer.open = state.recoveryPoints.length > 0;
    recoveryHistory.replaceChildren(...state.recoveryPoints.map((point) =>
      element('li', undefined,
        `Point ${point.id}: before “${point.label}” at ${point.turns} `
        + `${point.turns === 1 ? 'turn' : 'turns'}.`)));
    restore.disabled = !state.recoveryPoints.length;
    if (state.recoveryPoints.length) restore.setAttribute('aria-describedby', recoveryHistory.id);
    else restore.removeAttribute('aria-describedby');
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
    authoredEnding.textContent = selectedEnding
      ? renderProse(selectedEnding.text, pack, world, state, targets, knownPlaces) : '';
    authoredEnding.hidden = !selectedEnding;
  };

  const commands = [...options.commands ?? []];
  const seenClues = new Set(state.cluesRevealed);
  const run = (command: string): { message: string; accepted: boolean } => {
    const parsed = parseCommand(command, discoveredTargets(world, state));
    const previousState = state;
    const turn = playCommand(world, state, command, { ...world, previouslySeenClues: seenClues });
    state = turn.state;
    const newClues = state.cluesRevealed.filter((id) => !seenClues.has(id));
    for (const id of state.cluesRevealed) seenClues.add(id);
    const knownPlaces = new Set(
      knownPlacesByState.get(state) ?? knownPlacesByState.get(previousState) ?? [],
    );
    for (const { id } of discoveredTargets(world, state).filter(({ kind }) => kind === 'place')) {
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
          normaliseName(label) === normaliseName(topic)))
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
      ? renderProse(proseForState(
        arrivalPlace.description, arrivalPlace.descriptionVariants, pack, state,
      ), pack, world, state, discoveredTargets(world, state), knownPlaces)
      : '';
    let response = moved
      ? `You arrive at the ${arrivalLabel}.${newClues.length
        ? ' New evidence was recorded in Evidence found.' : ''} ${arrivalNarration}`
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
    for (const id of newClues) {
      const clue = pack.clues.find((entry) => entry.id === id);
      if (clue) response += ` ${renderProse(
        clue.discoveryText ?? clue.text, pack, world, state, discoveredTargets(world, state), knownPlaces,
      )}`;
    }
    if (!parsed.ok && ['unknown-command', 'unknown-target'].includes(parsed.problem)) {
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
      : [safeResponse];
    const loggedCommand = person && conversation
      ? `talk to ${person.name} about ${conversation.label}`
      : command;
    log.append(element('li', 'play-entry',
      element('p', 'play-typed', `> ${hideUndiscoveredNames(
        loggedCommand, pack, world, state, discoveredTargets(world, state), knownPlaces,
      )}`), ...responseParagraphs.map((text) => element('p', undefined, text))));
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
    announcer.className = accepted ? 'visually-hidden' : 'error';
    log.scrollTop = log.scrollHeight;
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
      log.replaceChildren();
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
      log.scrollTop = log.scrollHeight;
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
  const workspace = element('div', 'play-workspace', place, ending, history, form, announcer);
  workspace.setAttribute('role', 'region');
  workspace.setAttribute('aria-labelledby', currentLocationHeading.id);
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
  const edges = world.exits.filter((exit) => visited.has(exit.fromPlaceId)
    && visited.has(exit.toPlaceId) && exit.fromPlaceId !== exit.toPlaceId
    && (!exit.locked || state.unlockedExits.includes(exit.id)));
  const visible = places.filter(({ id }) => visited.has(id));
  const levels = new Map<string, number>();
  for (const root of [world.startPlaceId, ...visible.map(({ id }) => id)]) {
    if (!visited.has(root) || levels.has(root)) continue;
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
  const columns = Math.max(...rows.map((row) => row.length));
  const width = Math.max(184, columns * 184);
  const height = rows.length * 140;
  const positions = new Map<string, { x: number; y: number }>();
  rows.forEach((row, level) => row.forEach((place, column) => {
    positions.set(place.id, { x: (width - row.length * 184) / 2 + column * 184 + 92, y: level * 140 + 50 });
  }));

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
    const inset = Math.min(75 / Math.abs(dx || 0.001), 38 / Math.abs(dy || 0.001));
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', String(from.x + dx * inset));
    line.setAttribute('y1', String(from.y + dy * inset));
    line.setAttribute('x2', String(to.x - dx * inset));
    line.setAttribute('y2', String(to.y - dy * inset));
    line.setAttribute('marker-end', 'url(#play-map-arrow)');
    svg.append(line);
  }

  const list = element('ul', 'play-map-list');
  for (const place of visible) {
    const position = positions.get(place.id)!;
    const current = place.id === state.placeId;
    const nearby = edges.some((edge) => edge.fromPlaceId === state.placeId && edge.toPlaceId === place.id);
    const node = element('li', `play-map-node${current ? ' play-map-current' : ''}`);
    node.style.left = `${position.x}px`;
    node.style.top = `${position.y}px`;
    if (current) {
      node.append(element('strong', 'play-map-place', place.safeName),
        element('span', 'play-map-status', ' (current Place)'));
    } else if (nearby) {
      const button = element('button', 'play-map-destination',
        element('strong', 'play-map-place', place.safeName),
        element('span', 'play-map-status', 'Travel here'));
      button.type = 'button';
      button.disabled = state.goalReached;
      button.setAttribute('aria-label', `Go to ${place.safeName}`);
      button.addEventListener('click', () => travel(place.name));
      node.append(button);
    } else {
      node.append(element('strong', 'play-map-place', place.safeName),
        element('span', 'play-map-status', 'Visited'));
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
  const count = `${visible.length} ${visible.length === 1 ? 'Place' : 'Places'} explored`;
  map.replaceChildren(element('div', 'play-map-heading',
    element('h2', undefined, 'Visited Places'), element('p', 'play-map-count', count)),
    element('p', 'play-map-help',
      'Arrows show open routes between visited Places. Select a nearby Place to travel.'),
    scroll);
  requestAnimationFrame(() => {
    const current = positions.get(state.placeId);
    if (current) {
      scroll.scrollLeft = Math.max(0, current.x - scroll.clientWidth / 2);
      scroll.scrollTop = Math.max(0, current.y - scroll.clientHeight / 2);
    }
  });
}

function fillDetails(
  list: HTMLElement, details: readonly { readonly name: string; readonly text: string }[], empty?: string,
): void {
  const rows = details.map(({ name, text }) =>
    element('li', undefined, element('strong', undefined, name), element('p', undefined, text)));
  if (!rows.length && empty) rows.push(element('li', undefined, empty));
  list.replaceChildren(...rows);
}

function playerLanguage(text: string): string {
  return text.replace(/Clues found/g, 'Evidence found');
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

function renderProse(
  prose: Prose, pack: ContentPack, world: PlayWorld,
  state: PlayState, targets: readonly CommandTarget[], knownPlaces: ReadonlySet<string>,
  hideNames = true,
): string {
  const text = prose.map((part) => typeof part === 'string'
    ? part : entityName(part, pack, world, state, targets, knownPlaces)).join('');
  return hideNames ? hideUndiscoveredNames(text, pack, world, state, targets, knownPlaces, true) : text;
}

function hideUndiscoveredNames(
  text: string, pack: ContentPack, world: PlayWorld, state: PlayState,
  targets: readonly CommandTarget[], knownPlaces: ReadonlySet<string>,
  authoredProse = false,
): string {
  const discovered = new Set(targets.map(({ kind, id }) => `${kind}:${id}`));
  for (const id of world.publicEntityIds ?? []) discovered.add(id);
  for (const id of knownPlaces) discovered.add(`place:${id}`);
  const visibleNames = new Set(targets.map(({ name }) => name.toLowerCase()));
  for (const person of pack.characters) {
    if (world.places.some(({ id }) => id === person.placeId)
      && state.placesVisited.includes(person.placeId)) {
      visibleNames.add(person.name.toLowerCase());
    }
  }
  for (const item of pack.items) {
    const worldItem = world.items.find(({ id }) => id === item.id);
    if (worldItem && (state.itemsHeld.includes(item.id)
      || Boolean(worldItem.placeId && state.placesVisited.includes(worldItem.placeId)))) {
      visibleNames.add(item.name.toLowerCase());
    }
  }
  const entities = [
    ...pack.places.map(({ id, name }) => ({ id: `place:${id}`, name, replacement: 'place' })),
    ...pack.characters.map(({ id, name }) => ({ id: `person:${id}`, name, replacement: 'person' })),
    ...pack.items.map(({ id, name }) => ({ id: `item:${id}`, name, replacement: 'item' })),
    ...pack.clues.map(({ id, name }) => ({ id: `clue:${id}`, name, replacement: 'clue' })),
  ];
  const aliasOwners = new Map<string, Set<string>>();
  for (const entity of entities) {
    for (const name of [entity.name, ...aliasesFor(entity.name)]) {
      const key = name.toLowerCase();
      const owners = aliasOwners.get(key) ?? new Set<string>();
      owners.add(entity.id);
      aliasOwners.set(key, owners);
    }
  }
  const commandWords = new Set(commandKeywords);
  const isVisible = ({ id, name }: (typeof entities)[number]) =>
    discovered.has(id) || visibleNames.has(name.toLowerCase());
  const normaliseName = (name: string) =>
    ` ${name.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, ' ').trim()} `;
  const visibleEntityNames = entities.filter(isVisible).map(({ name }) => normaliseName(name));
  const overlapsVisibleEntityName = (candidate: string): boolean =>
    visibleEntityNames.some((name) => name.includes(normaliseName(candidate)));
  const hidden = entities.filter((entity) => !isVisible(entity))
    .flatMap(({ name, replacement }) => [
      { name, replacement },
      // Short command aliases can also be ordinary words in authored prose.
      ...aliasesFor(name).filter((alias) =>
        aliasOwners.get(alias.toLowerCase())?.size === 1
        && (!authoredProse || /\s/.test(alias))
        && !commandWords.has(alias.toLowerCase())
        && !overlapsVisibleEntityName(alias))
        .map((alias) => ({ name: alias, replacement })),
    ])
    .sort((left, right) => right.name.length - left.name.length);
  if (!hidden.length) return text;

  const replacements = new Map(hidden.map(({ name, replacement }) => [name.toLowerCase(), replacement]));
  const pattern = hidden.map(({ name }) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const boundary = new RegExp(
    `(^|[^\\p{L}\\p{N}_])(?:(a|an|the)\\s+)?(${pattern})(?=$|[^\\p{L}\\p{N}_])`, 'giu',
  );
  return text.replace(boundary, (
    match, prefix: string, _article: string | undefined, name: string, offset: number,
  ) => {
    const kind = replacements.get(name.toLowerCase());
    const before = text.slice(0, offset + prefix.length);
    const after = text.slice(offset + match.length);
    let replacement: string;
    switch (kind) {
      case 'person':
        replacement = 'someone';
        break;
      case 'item':
        // Drop a hidden item modifier when the enclosing object name is already clear.
        replacement = /\bempty\s$/i.test(before) && /^\s+(?:stand|shelf|slot|space|place)\b/i.test(after)
          ? ''
          : 'something';
        break;
      case 'clue':
        replacement = 'some evidence';
        break;
      default:
        replacement = 'somewhere';
    }
    return replacement === '' && /^\s+$/.test(prefix) ? '' : `${prefix}${replacement}`;
  });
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
    const step = world.solution.steps.find((candidate) => candidate.id === current.id);
    const requiredItem = (step?.conditions.itemsHeld ?? []).find((id) =>
      state.itemsHeld.includes(id));
    if (requiredItem) {
      const item = targets.find((target) =>
        target.kind === 'item' && target.id === requiredItem);
      if (item) return `Try now: use ${item.name}`;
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

function entityName(
  reference: EntityReference, pack: ContentPack, world: PlayWorld,
  state: PlayState, targets: readonly CommandTarget[], knownPlaces: ReadonlySet<string>,
): string {
  const targetKind = reference.kind === 'character' ? 'person' : reference.kind;
  const discovered = targets.find(({ id, kind }) => id === reference.id && kind === targetKind);
  if (discovered) return discovered.name;

  switch (reference.kind) {
    case 'place': {
      const place = knownPlaces.has(reference.id)
        ? pack.places.find(({ id }) => id === reference.id) : undefined;
      return place?.name ?? 'a place';
    }
    case 'character': {
      const person = pack.characters.find(({ id }) => id === reference.id);
      return person && world.places.some(({ id }) => id === person.placeId)
        && state.placesVisited.includes(person.placeId) ? person.name : 'someone';
    }
    case 'item': {
      const item = world.items.find(({ id }) => id === reference.id);
      return item
        && (state.itemsHeld.includes(reference.id)
          || Boolean(item.placeId && state.placesVisited.includes(item.placeId)))
        ? pack.items.find(({ id }) => id === reference.id)?.name ?? 'something' : 'something';
    }
    case 'clue':
      return state.cluesRevealed.includes(reference.id) ? pack.clues
        .find(({ id }) => id === reference.id)?.name ?? 'a clue' : 'a clue';
  }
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
