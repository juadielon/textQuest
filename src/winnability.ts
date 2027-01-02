import type { AdventureWorld, Conditions, Exit, PuzzleStep } from './adventure-world';
import { useStepOptions } from './use-rules';

/**
 * The most search states `checkWinnability` will create before it stops and
 * reports a world as too large to check.
 *
 * This covers the fixed authored catalogue plus stories with independent
 * alternate evidence routes while keeping a finite validation budget.
 */
export const MAX_SEARCH_STATES = 750_000;

/** The result for a world that the checker searched completely. */
export interface CheckedWinnability {
  /** True when at least one route reaches the goal or a winning ending. */
  readonly winnable: boolean;
  /** IDs of puzzle steps that no route can complete, in world order. */
  readonly unreachableStepIds: readonly string[];
  /** IDs of endings some route can reach, in world order. */
  readonly reachableEndingIds?: readonly string[];
  /**
   * True when some route reaches a point where the
   * player can no longer win. Failure endings don't count, but the point just
   * before each one must still be able to win, so recovery from it works.
   */
  readonly canGetStuck?: boolean;
}

/**
 * The result for a world that needed more than `MAX_SEARCH_STATES` states.
 * Its winnability is unknown, so it must be treated as rejected.
 */
export interface TooLargeToCheck {
  /** Always false, so the world is never counted as winnable. */
  readonly winnable: false;
  /** Marks a search that stopped at the limit. */
  readonly tooLarge: true;
}

/** What `checkWinnability` found. Use `'tooLarge' in result` to tell them apart. */
export type WinnabilityResult = CheckedWinnability | TooLargeToCheck;

interface SearchState {
  placeId: string;
  itemsHeld: Set<string>;
  placesVisited: Set<string>;
  stepsDone: Set<string>;
  cluesRevealed: Set<string>;
  unlockedExits: Set<string>;
  searchKey?: string;
  settled?: true;
}

/**
 * Checks that a world has unique non-empty IDs and
 * only refers to things that exist. The world is not changed.
 *
 * @remarks
 * Choices, endings and `end-adventure` effects are supported. Each
 * choice needs at least two steps, and a step can end the adventure only once.
 *
 * @throws RangeError when the world is invalid, with a message naming the problem.
 */
export function validateWorld(world: AdventureWorld): void {

  const idsFor = (entries: readonly { readonly id: string }[], kind: string) => {
    const ids = new Set<string>();
    for (const { id } of entries) {
      if (!id.trim() || ids.has(id)) {
        throw new RangeError(`The ${kind} ID "${id}" is empty or repeated.`);
      }
      ids.add(id);
    }
    return ids;
  };
  const places = idsFor(world.places, 'place');
  const exits = idsFor(world.exits, 'exit');
  const items = idsFor(world.items, 'item');
  const clues = idsFor(world.clues, 'clue');
  const steps = idsFor(world.solution.steps, 'step');
  const endings = idsFor(world.solution.endings ?? [], 'ending');
  for (const ending of world.solution.endings ?? []) {
    if (ending.outcome !== 'win' && ending.outcome !== 'failure') {
      throw new RangeError(`The ending "${ending.id}" has an unknown outcome.`);
    }
  }
  const requireId = (ids: Set<string>, id: string, kind: string) => {
    if (!ids.has(id)) {
      throw new RangeError(`Unknown ${kind} ID "${id}".`);
    }
  };
  const checkConditions = (conditions: Conditions) => {
    for (const id of conditions.itemsHeld ?? []) requireId(items, id, 'item');
    for (const id of conditions.placesVisited ?? []) requireId(places, id, 'place');
    for (const id of conditions.stepsDone ?? []) requireId(steps, id, 'step');
    for (const group of conditions.oneOfStepsDone ?? []) {
      if (!group.length) throw new RangeError('A one-of step group cannot be empty.');
      for (const id of group) requireId(steps, id, 'step');
    }
    for (const id of conditions.cluesRevealed ?? []) requireId(clues, id, 'clue');
    for (const id of conditions.choicesMade ?? []) {
      if (!world.solution.steps.some((step) => step.choiceId === id)) {
        throw new RangeError(`Unknown choice ID "${id}".`);
      }
    }
  };
  const checkEndingEffect = (
    effect: Extract<PuzzleStep['effects'][number], { readonly kind: 'end-adventure' }>,
  ) => {
    requireId(endings, effect.endingId, 'ending');
    if (effect.conditions === undefined && effect.otherwiseEndingId !== undefined) {
      throw new RangeError('A conditional Ending fallback needs conditions.');
    }
    if (effect.conditions !== undefined) {
      if (effect.otherwiseEndingId === undefined) {
        throw new RangeError('A conditional Ending needs a fallback.');
      }
      checkConditions(effect.conditions);
      requireId(endings, effect.otherwiseEndingId, 'ending');
    }
  };

  requireId(places, world.startPlaceId, 'place');
  requireId(places, world.solution.goal.placeId, 'place');
  checkConditions(world.solution.goal.conditions);
  for (const exit of world.exits) {
    requireId(places, exit.fromPlaceId, 'place');
    requireId(places, exit.toPlaceId, 'place');
  }
  for (const entry of [...world.items, ...world.clues]) {
    if (entry.placeId !== undefined) requireId(places, entry.placeId, 'place');
  }
  const choiceSizes = new Map<string, number>();
  for (const step of world.solution.steps) {
    requireId(places, step.placeId, 'place');
    checkConditions(step.conditions);
    if (step.useItemId !== undefined
      && !step.conditions.itemsHeld?.includes(step.useItemId)) {
      throw new RangeError(
        `The use item for "${step.id}" must be one of the carried item conditions.`,
      );
    }
    if (step.irreversible !== undefined && step.irreversible !== true) {
      throw new RangeError(`The step "${step.id}" has an invalid irreversible flag.`);
    }
    if (step.recoveryPoint !== undefined && step.recoveryPoint !== true) {
      throw new RangeError(`The step "${step.id}" has an invalid recovery point flag.`);
    }
    if (step.irreversible && !isDecision(step)) {
      throw new RangeError(`The step "${step.id}" is irreversible but is not a choice.`);
    }
    if (step.recoveryPoint && !isDecision(step)) {
      throw new RangeError(`The step "${step.id}" has a recovery point but is not a choice.`);
    }
    if (step.choiceId !== undefined) {
      if (typeof step.choiceId !== 'string' || !step.choiceId.trim()) {
        throw new RangeError(`The step "${step.id}" has an empty choice ID.`);
      }
      choiceSizes.set(step.choiceId, (choiceSizes.get(step.choiceId) ?? 0) + 1);
    }
    let endingEffects = 0;
    for (const effect of step.effects) {
      switch (effect.kind) {
        case 'unlock-exit': requireId(exits, effect.exitId, 'exit'); break;
        case 'give-item': requireId(items, effect.itemId, 'item'); break;
        case 'reveal-clue': requireId(clues, effect.clueId, 'clue'); break;
        case 'end-adventure':
          checkEndingEffect(effect);
          endingEffects++;
          break;
        default: throw new RangeError('Unknown puzzle effect.');
      }
    }
    if (endingEffects > 1) {
      throw new RangeError(`The step "${step.id}" ends the adventure more than once.`);
    }
  }
  for (const [choiceId, size] of choiceSizes) {
    if (size < 2) {
      throw new RangeError(`The choice "${choiceId}" needs at least two steps.`);
    }
  }
}

// Decisions change what can happen next, so the search tries each one
// separately instead of taking it automatically.
function isDecision(step: PuzzleStep): boolean {
  return step.choiceId !== undefined
    || step.effects.some(({ kind }) => kind === 'end-adventure');
}

// Only decisions have a choice, so automatic steps can omit the closed choices.
function canTakeStep(
  world: AdventureWorld, state: SearchState, step: PuzzleStep,
  closedChoices: ReadonlySet<string> = new Set(),
): boolean {
  const oneOfCompleted = (world.solution.goal.conditions.oneOfStepsDone ?? [])
    .some((group) => group.includes(step.id)
      && group.some((id) => id !== step.id && state.stepsDone.has(id)));
  const targetPresent = step.useTarget === undefined
    || step.useTarget.kind === 'item'
      && (
        state.itemsHeld.has(step.useTarget.id)
        || world.items.some(({ id, placeId }) =>
          id === step.useTarget!.id
          && placeId === state.placeId
          && !state.itemsHeld.has(id))
      )
    || step.useTarget.kind === 'exit'
      && world.exits.some(({ id, fromPlaceId }) =>
        id === step.useTarget!.id && fromPlaceId === state.placeId)
    || step.useTarget.kind === 'place'
      && step.useTarget.id === state.placeId
    || step.useTarget.kind === 'clue'
      && state.cluesRevealed.has(step.useTarget.id)
    || step.useTarget.kind === 'object'
    || step.useTarget.kind === 'person';
  return !state.stepsDone.has(step.id) && meetsConditions(world, state, step.conditions)
    && (step.choiceId === undefined || !closedChoices.has(step.choiceId))
    && !oneOfCompleted
    && targetPresent;
}

// Returns the ending the step leads to, if any.
function completeStep(
  world: AdventureWorld,
  state: SearchState,
  step: PuzzleStep,
  canonicalStepIds: ReadonlyMap<string, string> = new Map(),
): string | undefined {
  state.stepsDone.add(canonicalStepIds.get(step.id) ?? step.id);
  let endingId: string | undefined;
  for (const effect of step.effects) {
    switch (effect.kind) {
      case 'unlock-exit': state.unlockedExits.add(effect.exitId); break;
      case 'give-item': state.itemsHeld.add(effect.itemId); break;
      case 'reveal-clue': state.cluesRevealed.add(effect.clueId); break;
      case 'end-adventure':
        endingId = effect.conditions && !meetsConditions(world, state, effect.conditions)
          ? effect.otherwiseEndingId
          : effect.endingId;
        break;
    }
  }
  return endingId;
}

function meetsConditions(
  world: AdventureWorld, state: SearchState, conditions: Conditions,
): boolean {
  const choicesMade = conditions.choicesMade?.length
    ? new Set(world.solution.steps.flatMap(({ id, choiceId }) =>
      state.stepsDone.has(id) && choiceId !== undefined ? [choiceId] : []))
    : undefined;
  return (conditions.itemsHeld ?? []).every((id) => state.itemsHeld.has(id))
    && (conditions.placesVisited ?? []).every((id) => state.placesVisited.has(id))
    && (conditions.stepsDone ?? []).every((id) => state.stepsDone.has(id))
    && (conditions.oneOfStepsDone ?? []).every((group) =>
      group.some((id) => state.stepsDone.has(id)))
    && (conditions.cluesRevealed ?? []).every((id) => state.cluesRevealed.has(id))
    && (conditions.choicesMade ?? []).every((id) => choicesMade?.has(id));
}

interface Links {
  readonly outgoing: Map<string, Exit[]>;
  readonly incoming: Map<string, Exit[]>;
}

function linksFor(world: AdventureWorld): Links {
  const outgoing = new Map(world.places.map(({ id }) => [id, [] as Exit[]]));
  const incoming = new Map(world.places.map(({ id }) => [id, [] as Exit[]]));
  for (const exit of world.exits) {
    outgoing.get(exit.fromPlaceId)!.push(exit);
    incoming.get(exit.toPlaceId)!.push(exit);
  }
  return { outgoing, incoming };
}

function isOpen(state: SearchState, exit: Exit): boolean {
  return !exit.locked || state.unlockedExits.has(exit.id);
}


// Automatic steps are not decisions and need no items, so arrival can take them.
function automaticStepsByPlace(world: AdventureWorld): Map<string, PuzzleStep[]> {
  const byPlace = new Map<string, PuzzleStep[]>();
  for (const step of world.solution.steps) {
    if (isDecision(step) || (step.conditions.itemsHeld ?? []).length) continue;
    const steps = byPlace.get(step.placeId);
    if (steps) steps.push(step);
    else byPlace.set(step.placeId, [step]);
  }
  return byPlace;
}

// Carryable useful items can be taken and inspected without harming any route,
// so their order does not need a separate state. Fixed-source reading stays
// explicit because it can settle one of several alternate evidence routes.
function settleHere(
  world: AdventureWorld,
  state: SearchState,
  automatic: ReadonlyMap<string, readonly PuzzleStep[]>,
  arrivalClues: ReadonlyMap<string, readonly string[]>,
  usefulItems: ReadonlyMap<string, readonly {
    readonly id: string;
    readonly revealClueIds?: readonly string[];
  }[]>,
): string[] {
  state.placesVisited.add(state.placeId);
  for (const item of usefulItems.get(state.placeId) ?? []) {
    state.itemsHeld.add(item.id);
    for (const id of item.revealClueIds ?? []) state.cluesRevealed.add(id);
  }
  for (const id of arrivalClues.get(state.placeId) ?? []) {
    state.cluesRevealed.add(id);
  }
  while (true) {
    const step = automatic.get(state.placeId)?.find((entry) =>
      !state.stepsDone.has(entry.id) && meetsConditions(world, state, entry.conditions));
    if (!step) break;
    completeStep(world, state, step);
  }
  return [state.placeId];
}

function copyState(state: SearchState, placeId: string): SearchState {
  return {
    placeId,
    itemsHeld: new Set(state.itemsHeld),
    placesVisited: new Set(state.placesVisited),
    stepsDone: new Set(state.stepsDone),
    cluesRevealed: new Set(state.cluesRevealed),
    unlockedExits: new Set(state.unlockedExits),
  };
}

function searchScore(world: AdventureWorld, state: SearchState): number {
  return state.stepsDone.size * 1_000
    + state.itemsHeld.size * 100
    + state.cluesRevealed.size * 10
    + state.placesVisited.size
    + (state.placeId === world.solution.goal.placeId ? 100 : 0);
}

function pushSearchState(
  heap: SearchState[],
  state: SearchState,
  world: AdventureWorld,
): void {
  heap.push(state);
  let index = heap.length - 1;
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    if (searchScore(world, heap[parent]) >= searchScore(world, heap[index])) break;
    [heap[parent], heap[index]] = [heap[index], heap[parent]];
    index = parent;
  }
}

function popSearchState(
  heap: SearchState[],
  world: AdventureWorld,
): SearchState {
  const best = heap[0];
  const last = heap.pop();
  if (heap.length && last) {
    heap[0] = last;
    let index = 0;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let next = index;
      if (left < heap.length
        && searchScore(world, heap[left]) > searchScore(world, heap[next])) next = left;
      if (right < heap.length
        && searchScore(world, heap[right]) > searchScore(world, heap[next])) next = right;
      if (next === index) break;
      [heap[index], heap[next]] = [heap[next], heap[index]];
      index = next;
    }
  }
  return best;
}

function stateKey(
  areaId: string,
  state: SearchState,
  relevantClueIds: ReadonlySet<string>,
  relevantItemIds: ReadonlySet<string>,
  relevantPlaceIds: ReadonlySet<string>,
  searchStepIds: ReadonlySet<string>,
  presentationChoiceIds: ReadonlyMap<string, string>,
  requiredPresentationChoiceIds: ReadonlySet<string>,
): string {
  return JSON.stringify([
    areaId,
    [...state.itemsHeld].filter((id) => relevantItemIds.has(id)).sort(),
    [...state.placesVisited].filter((id) => relevantPlaceIds.has(id)).sort(),
    [...state.stepsDone]
      .flatMap((id) => {
        if (!searchStepIds.has(id)) return [];
        const presentationId = presentationChoiceIds.get(id);
        if (presentationId) {
          return requiredPresentationChoiceIds.has(presentationId)
            ? [presentationId] : [];
        }
        return [id];
      }).sort(),
    [...state.cluesRevealed].filter((id) => relevantClueIds.has(id)).sort(),
    [...state.unlockedExits].sort(),
  ]);
}

/**
 * Gives mechanically identical presentation choices one shared search state.
 *
 * @param world - World whose equivalent presentation choices are inspected.
 * @param additionalConditions - Authored conditions outside the world, such as
 * Ending conditions, whose exact steps must remain distinct.
 * Exact step IDs remain in PlayState; this map only removes duplicate search work.
 */
export function canonicalPresentationChoiceIds(
  world: AdventureWorld,
  additionalConditions: readonly Conditions[] = [],
): ReadonlyMap<string, string> {
  const relevantClueIds = new Set([
    ...(world.solution.goal.conditions.cluesRevealed ?? []),
    ...world.solution.steps.flatMap(({ conditions }) => conditions.cluesRevealed ?? []),
    ...world.solution.steps.flatMap(({ effects }) => effects.flatMap((effect) =>
      effect.kind === 'end-adventure'
        ? effect.conditions?.cluesRevealed ?? []
        : [])),
    ...additionalConditions.flatMap((conditions) => conditions.cluesRevealed ?? []),
  ]);
  const conditionSets = [
    world.solution.goal.conditions,
    ...world.solution.steps.map(({ conditions }) => conditions),
    ...world.solution.steps.flatMap(({ effects }) =>
      effects.flatMap((effect) =>
        effect.kind === 'end-adventure' && effect.conditions ? [effect.conditions] : [])),
    ...additionalConditions,
  ];
  const referencedSteps = new Set([
    ...conditionSets.flatMap((conditions) => conditions.stepsDone ?? []),
    ...conditionSets.flatMap((conditions) => conditions.oneOfStepsDone ?? []).flat(),
  ]);
  const groups = new Map<string, PuzzleStep[]>();
  for (const step of world.solution.steps) {
    if (step.choiceId === undefined) continue;
    const group = groups.get(step.choiceId);
    if (group) group.push(step);
    else groups.set(step.choiceId, [step]);
  }

  const canonicalIds = new Map<string, string>();
  for (const steps of groups.values()) {
    if (steps.length < 2 || steps.some(({ id }) => referencedSteps.has(id))) continue;
    const [first] = steps;
    const conditions = JSON.stringify(first.conditions);
    const presentationOnly = (step: PuzzleStep) => step.effects.every((effect) =>
      effect.kind === 'reveal-clue' && !relevantClueIds.has(effect.clueId));
    if (steps.some((step) => step.placeId !== first.placeId
      || !presentationOnly(step)
      || JSON.stringify(step.conditions) !== conditions)) continue;
    for (const step of steps) canonicalIds.set(step.id, first.id);
  }
  return canonicalIds;
}

/**
 * Checks whether a player can reach the goal of a world, and which puzzle
 * steps can never be completed. The world is not changed.
 *
 * The search creates at most `MAX_SEARCH_STATES` states. Bigger worlds get a
 * `TooLargeToCheck` result. The same world always gives the same result.
 *
 * @remarks
 * The search tries moves, item takes, uses and decisions
 * separately, stopping each route at its goal or early ending. Uses follow
 * play's first-ready-step rule, including the preference for a named local
 * exit. It also reports reachable endings and whether a player can get stuck.
 *
 * @param world - Complete world rules to search.
 * @param additionalConditions - Conditions outside the world that still
 * require exact step, Clue and choice identities in the search.
 * @param stateLimit - Maximum states to create before returning an unknown result.
 * @throws RangeError when the world has invalid references, empty or repeated
 * IDs or an unknown effect.
 */
export function checkWinnability(
  world: AdventureWorld,
  additionalConditions: readonly Conditions[] = [],
  stateLimit = MAX_SEARCH_STATES,
): WinnabilityResult {
  validateWorld(world);
  const links = linksFor(world);
  const canonicalStepIds = canonicalPresentationChoiceIds(world, additionalConditions);
  const requiredChoiceIds = new Set([
    ...(world.solution.goal.conditions.choicesMade ?? []),
    ...world.solution.steps.flatMap(({ conditions }) => conditions.choicesMade ?? []),
    ...additionalConditions.flatMap((conditions) => conditions.choicesMade ?? []),
  ]);
  const requiredPresentationChoiceIds = new Set(
    world.solution.steps.flatMap((step) => {
      const canonicalId = canonicalStepIds.get(step.id);
      return canonicalId && step.choiceId && requiredChoiceIds.has(step.choiceId)
        ? [canonicalId] : [];
    }),
  );
  const queue: SearchState[] = [{
    placeId: world.startPlaceId,
    itemsHeld: new Set(),
    placesVisited: new Set(),
    stepsDone: new Set(),
    cluesRevealed: new Set(),
    unlockedExits: new Set(),
  }];
  // A running total, not the queue length, so the cap still holds if the queue is ever drained.
  let statesCreated = queue.length;
  const seen = new Set<string>();
  const queued = new Set<string>();
  const relevantClueIds = new Set([
    ...(world.solution.goal.conditions.cluesRevealed ?? []),
    ...world.solution.steps.flatMap(({ conditions }) =>
      conditions.cluesRevealed ?? []),
    ...world.solution.steps.flatMap(({ effects }) => effects.flatMap((effect) =>
      effect.kind === 'end-adventure'
        ? effect.conditions?.cluesRevealed ?? []
        : [])),
    ...additionalConditions.flatMap((conditions) => conditions.cluesRevealed ?? []),
  ]);
  const relevantItemIds = new Set([
    ...(world.solution.goal.conditions.itemsHeld ?? []),
    ...world.solution.steps.flatMap(({ conditions }) => conditions.itemsHeld ?? []),
    ...world.solution.steps.flatMap(({ effects }) => effects.flatMap((effect) =>
      effect.kind === 'end-adventure'
        ? effect.conditions?.itemsHeld ?? []
        : [])),
    ...additionalConditions.flatMap((conditions) => conditions.itemsHeld ?? []),
  ]);
  for (const item of world.items) {
    if (item.revealClueIds?.some((id) => relevantClueIds.has(id))) {
      relevantItemIds.add(item.id);
    }
  }
  const relevantPlaceIds = new Set([
    ...(world.solution.goal.conditions.placesVisited ?? []),
    ...world.solution.steps.flatMap(({ conditions }) => conditions.placesVisited ?? []),
    ...world.solution.steps.flatMap(({ effects }) => effects.flatMap((effect) =>
      effect.kind === 'end-adventure'
        ? effect.conditions?.placesVisited ?? []
        : [])),
    ...additionalConditions.flatMap((conditions) => conditions.placesVisited ?? []),
  ]);
  const referencedStepIds = new Set([
    ...(world.solution.goal.conditions.stepsDone ?? []),
    ...(world.solution.goal.conditions.oneOfStepsDone ?? []).flat(),
    ...world.solution.steps.filter(({ choiceId }) =>
      choiceId !== undefined).map(({ id }) => id),
    ...world.solution.steps.flatMap(({ effects }) => effects.flatMap((effect) =>
      effect.kind === 'end-adventure' && effect.conditions
        ? [
          ...effect.conditions.stepsDone ?? [],
          ...effect.conditions.oneOfStepsDone?.flat() ?? [],
        ]
        : [])),
    ...additionalConditions.flatMap((conditions) => [
      ...conditions.stepsDone ?? [],
      ...conditions.oneOfStepsDone?.flat() ?? [],
    ]),
  ]);
  for (const id of referencedStepIds) {
    const step = world.solution.steps.find((entry) => entry.id === id);
    for (const dependency of [
      ...step?.conditions.stepsDone ?? [],
      ...step?.conditions.oneOfStepsDone?.flat() ?? [],
    ]) {
      referencedStepIds.add(dependency);
    }
  }
  const searchStepIds = new Set(
    [...referencedStepIds],
  );
  queued.add(stateKey(
    world.startPlaceId,
    queue[0],
    relevantClueIds,
    relevantItemIds,
    relevantPlaceIds,
    searchStepIds,
    canonicalStepIds,
    requiredPresentationChoiceIds,
  ));
  const reachableSteps = new Set<string>();
  const reachedEndings = new Set<string>();
  const winningOutcome = new Set((world.solution.endings ?? [])
    .filter(({ outcome }) => outcome === 'win').map(({ id }) => id));
  const decisions = world.solution.steps.filter((step) =>
    isDecision(step));
  const isChoice = new Set(decisions);
  // Item uses are never decisions, so they have no choice to close.
  const itemUses = world.solution.steps.filter((step) =>
    !isChoice.has(step) && (step.conditions.itemsHeld ?? []).length > 0);
  const localOptionalUses = itemUses.filter((step) =>
    !searchStepIds.has(step.id)
    && step.effects.length > 0
    && step.effects.every((effect) =>
      effect.kind === 'reveal-clue' && !relevantClueIds.has(effect.clueId)));
  // Model explicit no-effect use actions in the clone, so their targets and
  // dependent optional Steps remain part of reachability without multiplying goal states.
  const explicitOptionalUses = itemUses.filter((step) =>
    !searchStepIds.has(step.id) && step.effects.length === 0);
  const localOptionalActions = [...explicitOptionalUses, ...localOptionalUses];
  const searchItemUses = itemUses.filter((step) => !localOptionalActions.includes(step));
  const automatic = automaticStepsByPlace(world);
  const arrivalClues = new Map<string, string[]>();
  const directClues = new Map<string, string[]>();
  for (const clue of world.clues) {
    if (clue.placeId === undefined) continue;
    const direct = directClues.get(clue.placeId);
    if (direct) direct.push(clue.id);
    else directClues.set(clue.placeId, [clue.id]);
    if (clue.requiresExamination === true) continue;
    const arrival = arrivalClues.get(clue.placeId);
    if (arrival) arrival.push(clue.id);
    else arrivalClues.set(clue.placeId, [clue.id]);
  }
  const usefulItemsByPlace = new Map<string, {
    readonly id: string;
    readonly revealClueIds?: readonly string[];
  }[]>();
  for (const item of world.items) {
    if (!relevantItemIds.has(item.id) || item.placeId === undefined
      || item.carryable === false) continue;
    const items = usefulItemsByPlace.get(item.placeId);
    const usefulItem = {
      id: item.id,
      ...(item.revealClueIds?.length ? {
        revealClueIds: item.revealClueIds.filter((id) => relevantClueIds.has(id)),
      } : {}),
    };
    if (items) items.push(usefulItem);
    else usefulItemsByPlace.set(item.placeId, [usefulItem]);
  }
  const readableItems = world.items.filter((item) => item.revealClueIds?.length);
  const choiceOfStep = new Map(world.solution.steps.flatMap(({ id, choiceId }) =>
    choiceId === undefined ? [] : [[id, choiceId] as const]));
  // Links each searched state to the states it leads to, to find any that can't win.
  const ledFrom = new Map<string, Set<string>>();
  const winningKeys: string[] = [];
  let winnable = false;
  const enqueue = (next: SearchState, parentKey: string): boolean => {
    const nextArea = settleHere(world, next, automatic, arrivalClues, usefulItemsByPlace);
    const nextKey = stateKey(
      nextArea[0],
      next,
      relevantClueIds,
      relevantItemIds,
      relevantPlaceIds,
      searchStepIds,
      canonicalStepIds,
      requiredPresentationChoiceIds,
    );
    const sources = ledFrom.get(nextKey);
    if (sources) {
      sources.add(parentKey);
    } else {
      ledFrom.set(nextKey, new Set([parentKey]));
    }
    if (seen.has(nextKey) || queued.has(nextKey)) return true;
    queued.add(nextKey);
    // Count each state queued, so work and memory stay capped.
    if (statesCreated >= stateLimit) return false;
    statesCreated++;
    next.searchKey = nextKey;
    next.settled = true;
    pushSearchState(queue, next, world);
    return true;
  };
  const tooLarge = { winnable: false, tooLarge: true } as const;

  while (queue.length) {
    const state = popSearchState(queue, world);
    const area = state.settled
      ? [state.placeId]
      : settleHere(world, state, automatic, arrivalClues, usefulItemsByPlace);
    const key = state.searchKey ?? stateKey(
        area[0],
        state,
        relevantClueIds,
        relevantItemIds,
        relevantPlaceIds,
        searchStepIds,
        canonicalStepIds,
        requiredPresentationChoiceIds,
      );
    if (seen.has(key)) continue;
    seen.add(key);
    for (const id of state.stepsDone) reachableSteps.add(id);
    const goal = world.solution.goal;
    let wins = area.includes(goal.placeId) && meetsConditions(world, state, goal.conditions);
    if (wins) {
      winnable = true;
      winningKeys.push(key);
      continue;
    }
    const inArea = new Set(area);
    const directRecords = (directClues.get(state.placeId) ?? []).filter((id) =>
      relevantClueIds.has(id) && !state.cluesRevealed.has(id));
    if (directRecords.length) {
      const read = copyState(state, state.placeId);
      for (const id of directRecords) read.cluesRevealed.add(id);
      if (!enqueue(read, key)) return tooLarge;
    }
    const read = copyState(state, state.placeId);
    for (const item of readableItems) {
      if (item.carryable !== false) continue;
      if (item.placeId !== state.placeId) continue;
      const revealed = item.revealClueIds?.filter((id) =>
        relevantClueIds.has(id) && !read.cluesRevealed.has(id)) ?? [];
      for (const id of revealed) read.cluesRevealed.add(id);
    }
    if (read.cluesRevealed.size > state.cluesRevealed.size
      && !enqueue(read, key)) return tooLarge;
    const optionalProgress = copyState(state, state.placeId);
    for (let step = localOptionalActions.find((entry) =>
      canTakeStep(world, optionalProgress, entry)
      && entry.placeId === optionalProgress.placeId); step; step = localOptionalActions.find((entry) =>
      canTakeStep(world, optionalProgress, entry)
      && entry.placeId === optionalProgress.placeId)) {
      completeStep(world, optionalProgress, step);
      reachableSteps.add(step.id);
    }
    // Built once per state, so each option is checked without rescanning every step.
    const closedChoices = new Set<string>();
    for (const id of state.stepsDone) {
      const choiceId = choiceOfStep.get(id);
      if (choiceId !== undefined) closedChoices.add(choiceId);
    }
    let candidates = decisions;
    const readyUses = searchItemUses.filter((step) => step.placeId === state.placeId
      && canTakeStep(world, state, step));
    const uses = useStepOptions(readyUses);
    const selected = new Set(uses.byItem.values());
    for (const exit of links.outgoing.get(state.placeId)!) {
      for (const step of uses.byExit.get(exit.id)?.values() ?? []) selected.add(step);
    }
    candidates = [...decisions, ...searchItemUses.filter((step) => selected.has(step))];
    for (const step of candidates) {
      if (!inArea.has(step.placeId) || !canTakeStep(world, state, step, closedChoices)) continue;
      if (statesCreated >= stateLimit) {
        return tooLarge;
      }
      const chosen = copyState(state, step.placeId);
      reachableSteps.add(step.id);
      const endingId = completeStep(world, chosen, step, canonicalStepIds);
      if (endingId === undefined) {
        if (!enqueue(chosen, key)) return tooLarge;
        continue;
      }
      // An ending stops the adventure, so there is no later state to search.
      statesCreated++;
      reachableSteps.add(step.id);
      reachedEndings.add(endingId);
      if (winningOutcome.has(endingId)) wins = true;
    }
    if (wins) {
      winnable = true;
      winningKeys.push(key);
    }
    for (const placeId of area) {
      for (const exit of links.outgoing.get(placeId)!) {
        if (!isOpen(state, exit) || inArea.has(exit.toPlaceId)) continue;
        if (!enqueue(copyState(state, exit.toPlaceId), key)) {
          return tooLarge;
        }
      }
    }
  }

  const unreachableStepIds = world.solution.steps
    .filter((step) => !reachableSteps.has(step.id))
    .map((step) => step.id);

  const canStillWin = new Set(winningKeys);
  for (const key of canStillWin) {
    for (const parentKey of ledFrom.get(key) ?? []) canStillWin.add(parentKey);
  }
  return {
    winnable,
    unreachableStepIds,
    reachableEndingIds: (world.solution.endings ?? [])
      .filter(({ id }) => reachedEndings.has(id)).map(({ id }) => id),
    canGetStuck: canStillWin.size < seen.size,
  };
}
