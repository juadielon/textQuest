import type { AdventureSettings } from '../adventure-settings';
import type { Conditions } from '../adventure-world';
import type { PlayState } from '../engine/play';
import type { ContentPack, ContentEnding, PlotStructure, Prose } from './format';
import { selectFixedAdventure } from '../fixed-adventures';

/** The story information the play screen can show for an adventure. */
export interface StoryView {
  /** The plot title. */
  readonly title: string;
  /** The readable opening that explains what is wrong. */
  readonly introduction: string;
  /** The player's clear objective. */
  readonly objective: string;
  /** The matching authored ending after the goal is reached. */
  readonly ending?: string;
}

/** State fields used to choose the last matching authored ending. */
export interface StoryState {
  readonly itemsHeld: readonly string[];
  readonly placesVisited: readonly string[];
  readonly stepsDone: readonly string[];
  readonly cluesRevealed: readonly string[];
}

/**
 * Returns authored completion text for puzzle steps newly completed by a turn.
 *
 * @param pack - Matching content pack.
 * @param before - State before the turn.
 * @param after - State after the turn.
 * @returns Newly completed puzzle text in pack order.
 */
export function puzzleCompletions(
  pack: ContentPack,
  before: StoryState,
  after: StoryState,
): readonly string[] {
  const previous = new Set(before.stepsDone);
  return [...pack.puzzles, ...pack.optionalDiscoveries]
    .filter((puzzle) => after.stepsDone.includes(puzzle.id) && !previous.has(puzzle.id))
    .map((puzzle) => resolveProse(pack, puzzle.completion));
}

/**
 * Resolves authored prose into one plain, accessible string.
 *
 * @param pack - Content pack that owns the entity names and prose.
 * @param prose - Literal text and entity references.
 * @throws RangeError if a reference names an entity absent from the pack.
 */
export function resolveProse(pack: ContentPack, prose: Prose): string {
  const nameOf = (kind: 'place' | 'character' | 'item' | 'clue', id: string): string => {
    const entries = kind === 'place' ? pack.places
      : kind === 'character' ? pack.characters
        : kind === 'item' ? pack.items : pack.clues;
    const entry = entries.find((candidate) => candidate.id === id);
    if (!entry) throw new RangeError(`The ${pack.genre} pack has no ${kind} "${id}".`);
    return entry.name;
  };
  return prose.map((part) => typeof part === 'string' ? part : nameOf(part.kind, part.id)).join('');
}

/**
 * Returns the story information selected for these settings.
 *
 * @param pack - Matching content pack.
 * @param settings - Adventure settings that select the plot.
 * @param state - Optional play state used to select an authored ending.
 * @throws RangeError if the settings or story references are invalid.
 */
export function storyView(
  pack: ContentPack,
  settings: AdventureSettings,
  state?: PlayState | StoryState,
): StoryView {
  const fixed = selectFixedAdventure(settings);
  if (JSON.stringify(pack) !== JSON.stringify(fixed.pack)) {
    throw new RangeError('The content pack does not match this fixed Adventure.');
  }
  const plot = fixed.plot;
  const ending = state && 'goalReached' in state && state.goalReached
    ? matchingEnding(pack, plot, state)
    : undefined;
  return {
    title: plot.name,
    introduction: resolveProse(pack, plot.introduction),
    objective: fixed.proof.objective.text,
    ...(ending ? { ending: resolveProse(pack, ending.text) } : {}),
  };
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
