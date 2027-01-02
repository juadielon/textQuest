import {
  availableConversationTopics, discoveredTargets, simulateCommand, startPlay,
  type PlayState, type PlayWorld,
} from './engine/play';
import { itemsForUse } from './use-rules';
import { canonicalPresentationChoiceIds } from './winnability';

/** The largest number of states the solution runner will search. */
export const SOLUTION_SEARCH_LIMIT = 100_000;

interface SearchNode {
  readonly state: PlayState;
  readonly parent: SearchNode | null;
  readonly command: string;
}

/**
 * True only when the Vite environment explicitly enables solution mode.
 *
 * Normal Docker and production runs remain ordinary player sessions.
 */
export function solutionModeEnabled(): boolean {
  return (import.meta.env.VITE_SOLUTION_MODE === '1');
}

/**
 * Finds a deterministic command route to the goal in a playable world.
 *
 * @param world - The fixed world to solve.
 * @param from - An existing state to continue from. Choice presentation is
 * prioritised until the player has completed a Conversation.
 * @returns Oldest-first commands that reach the goal, or an empty list if no route is found.
 * @remarks
 * This is a development route finder. It uses the real parser and play module,
 * never changes the world, and does not write commands into saves.
 */
export function findWinningCommands(world: PlayWorld, from?: PlayState): readonly string[] {
  const state = from ?? startPlay(world);
  const completedConversation = Object.values(state.completedTopicIdsByPerson)
    .some((topics) => topics.length > 0)
    || (state.conversation?.topicIdsUsed.length ?? 0) > 0;
  return deriveCommands(world, state, !completedConversation);
}

function deriveCommands(
  world: PlayWorld,
  start: PlayState,
  prioritiseChoices: boolean,
): readonly string[] {
  const canonicalStepIds = canonicalPresentationChoiceIds(world);
  const queue: SearchNode[] = [{ state: start, parent: null, command: '' }];
  const seen = new Set([stateKey(start, canonicalStepIds)]);
  const requiredSteps = requiredStepIds(world);
  for (let searched = 0; queue.length && seen.size <= SOLUTION_SEARCH_LIMIT; searched += 1) {
    const current = popBest(queue, world, requiredSteps, prioritiseChoices);
    if (searched >= SOLUTION_SEARCH_LIMIT) break;
    if (current.state.goalReached) {
      const commands: string[] = [];
      let cursor: SearchNode | null = current;
      while (cursor?.parent) {
        commands.push(cursor.command);
        cursor = cursor.parent;
      }
      return commands.reverse();
    }
    for (const command of candidateCommands(world, current.state)) {
      const turn = simulateCommand(world, current.state, command);
      if (turn.state === current.state || turn.state.failureReached) continue;
      const key = stateKey(turn.state, canonicalStepIds);
      if (seen.has(key)) continue;
      seen.add(key);
      pushHeap(
        queue,
        { state: turn.state, parent: current, command },
        world,
        requiredSteps,
        prioritiseChoices,
      );
    }
  }
  return [];
}

function requiredStepIds(world: PlayWorld): ReadonlySet<string> {
  const requiredSteps = new Set([
    ...(world.solution.goal.conditions.stepsDone ?? []),
    ...(world.solution.goal.conditions.oneOfStepsDone ?? []).flat(),
    ...world.solution.steps.flatMap(({ effects }) => effects.flatMap((effect) =>
      effect.kind === 'end-adventure' && effect.conditions
        ? [
          ...effect.conditions.stepsDone ?? [],
          ...effect.conditions.oneOfStepsDone?.flat() ?? [],
        ]
        : [])),
  ]);
  for (const id of requiredSteps) {
    const step = world.solution.steps.find((entry) => entry.id === id);
    if (!step) continue;
    for (const id of step.conditions.stepsDone ?? []) requiredSteps.add(id);
    for (const id of (step.conditions.oneOfStepsDone ?? []).flat()) requiredSteps.add(id);
  }
  return requiredSteps;
}

function stateScore(
  world: PlayWorld,
  state: PlayState,
  requiredSteps: ReadonlySet<string>,
  prioritiseChoices: boolean,
): number {
  const progress = state.stepsDone.filter((id) => requiredSteps.has(id)).length;
  const choiceProgress = prioritiseChoices
    ? state.stepsDone.filter((id) =>
      world.solution.steps.find((step) => step.id === id)?.choiceId !== undefined).length
    : 0;
  const goalDistance = state.placeId === world.solution.goal.placeId ? 100 : 0;
  return progress * 1000 + choiceProgress * 100 + state.itemsHeld.length * 100
    + state.cluesRevealed.length * 10 + goalDistance;
}

function pushHeap(
  heap: SearchNode[],
  node: SearchNode,
  world: PlayWorld,
  requiredSteps: ReadonlySet<string>,
  prioritiseChoices: boolean,
): void {
  heap.push(node);
  let index = heap.length - 1;
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    if (stateScore(world, heap[parent].state, requiredSteps, prioritiseChoices)
      >= stateScore(world, heap[index].state, requiredSteps, prioritiseChoices)) break;
    [heap[parent], heap[index]] = [heap[index], heap[parent]];
    index = parent;
  }
}

function popBest(
  heap: SearchNode[],
  world: PlayWorld,
  requiredSteps: ReadonlySet<string>,
  prioritiseChoices: boolean,
): SearchNode {
  const first = heap[0];
  const last = heap.pop();
  if (heap.length && last) {
    heap[0] = last;
    let index = 0;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let best = index;
      if (left < heap.length
        && stateScore(world, heap[left].state, requiredSteps, prioritiseChoices)
        > stateScore(world, heap[best].state, requiredSteps, prioritiseChoices)) best = left;
      if (right < heap.length
        && stateScore(world, heap[right].state, requiredSteps, prioritiseChoices)
        > stateScore(world, heap[best].state, requiredSteps, prioritiseChoices)) best = right;
      if (best === index) break;
      [heap[index], heap[best]] = [heap[best], heap[index]];
      index = best;
    }
  }
  return first;
}

function candidateCommands(world: PlayWorld, state: PlayState): readonly string[] {
  const moves: string[] = [];
  const items: string[] = [];
  const choices: string[] = [];
  const conversations: string[] = [];
  const targets = discoveredTargets(world, state);
  // Physical Items can expose one or more record Clues with a different ID.
  const recordIds = (target: (typeof targets)[number]): readonly string[] => {
    if (target.kind === 'clue') return [target.id];
    if (target.kind !== 'item') return [];
    return target.revealClueIds
      ?? world.items.find(({ id }) => id === target.id)?.revealClueIds
      ?? [];
  };
  for (const target of targets) {
    if (target.kind === 'object') {
      items.push(`examine ${target.name}`);
    }
    if (target.kind === 'clue' && !state.cluesRevealed.includes(target.id)) {
      items.push(`read ${target.name}`);
    }
    if (target.kind === 'place' && target.id !== state.placeId) moves.push(`go to ${target.name}`);
    if (target.kind === 'item') {
      const revealedRecords = recordIds(target);
      if (revealedRecords.some((id) => !state.cluesRevealed.includes(id))
        && (state.itemsHeld.includes(target.id) || target.carryable === false)) {
        items.push(`${target.reading || target.recordsClues ? 'read' : 'examine'} ${target.name}`);
      }
      if (!state.itemsHeld.includes(target.id) && target.carryable !== false) {
        items.push(`take ${target.name}`);
      }
      else {
        items.push(`use ${target.name}`);
        for (const step of world.solution.steps) {
          if (!itemsForUse(step).includes(target.id)
            || !step.useTarget) continue;
          const useTarget = discoveredTargets(world, state).find(({ kind, id }) =>
            kind === step.useTarget!.kind && id === step.useTarget!.id);
          if (!useTarget) continue;
          items.push(useTarget.kind === 'clue'
            ? `compare ${target.name} with ${useTarget.name}`
            : `use ${target.name} on ${useTarget.name}`);
        }
      }
    }
    if (target.kind === 'choice') choices.push(`choose ${target.name}`);
    if (target.kind === 'person') {
      for (const topic of availableConversationTopics(world, state, target.id)) {
        if (topic.choiceStepId !== undefined) {
          conversations.push(`talk to ${target.name} about ${topic.label}`);
        }
      }
    }
  }
  return [...new Set([...choices, ...conversations, ...items, ...moves])];
}

function stateKey(
  state: PlayState,
  canonicalStepIds: ReadonlyMap<string, string>,
): string {
  return JSON.stringify([
    state.placeId,
    [...state.itemsHeld].sort(),
    [...state.placesVisited].sort(),
    [...state.cluesRevealed].sort(),
    [...state.stepsDone].map((id) => canonicalStepIds.get(id) ?? id).sort(),
    [...state.unlockedExits].sort(),
    state.goalReached,
  ]);
}
