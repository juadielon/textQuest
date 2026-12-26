import type { Conditions } from '../adventure-world';
import type { ContentPack, ContentEnding, PlotStructure } from './format';

/** State fields used to choose the last matching authored ending. */
interface StoryState {
  readonly itemsHeld: readonly string[];
  readonly placesVisited: readonly string[];
  readonly stepsDone: readonly string[];
  readonly cluesRevealed: readonly string[];
}

/**
 * Finds the last authored ending for a plot whose conditions match the state.
 *
 * @param pack - Content pack containing the ending text.
 * @param plot - Selected plot that names the available endings.
 * @param state - Player state to test.
 * @returns The matching ending, or undefined if none matches.
 */
export function matchingEnding(
  pack: ContentPack,
  plot: PlotStructure,
  state: StoryState,
): ContentEnding | undefined {
  let match: ContentEnding | undefined;
  for (const id of plot.endingIds) {
    const ending = pack.endings.find((candidate) => candidate.id === id);
    if (ending && matchesStoryConditions(pack, ending.conditions, state)) match = ending;
  }
  return match;
}

/**
 * Tests all supported Story conditions against one normal PlayState snapshot.
 *
 * @param pack - Content pack that owns the choice steps.
 * @param conditions - Required items, Places, Clues, steps and choice groups.
 * @param state - Player progress to test without changing it.
 * @returns True when every authored condition holds.
 */
export function matchesStoryConditions(
  pack: ContentPack, conditions: Conditions, state: StoryState,
): boolean {
  const choicesMade = conditions.choicesMade?.length
    ? new Set(pack.solution.steps.flatMap(({ id, choiceId }) =>
      state.stepsDone.includes(id) && choiceId !== undefined ? [choiceId] : []))
    : undefined;
  return (conditions.itemsHeld ?? []).every((id) => state.itemsHeld.includes(id))
    && (conditions.placesVisited ?? []).every((id) => state.placesVisited.includes(id))
    && (conditions.stepsDone ?? []).every((id) => state.stepsDone.includes(id))
    && (conditions.oneOfStepsDone ?? []).every((group) =>
      group.some((id) => state.stepsDone.includes(id)))
    && (conditions.cluesRevealed ?? []).every((id) => state.cluesRevealed.includes(id))
    && (conditions.choicesMade ?? []).every((id) => choicesMade?.has(id));
}
