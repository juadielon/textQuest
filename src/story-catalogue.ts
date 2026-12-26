import {
  validateAuthoredAdventure,
  type AuthoredAdventure,
} from './authored-adventure';
import { privateCrimeMystery } from './private-crime-mystery';

const metadataKeys = [
  'title',
  'description',
  'genre',
  'qualitativeLength',
] as const;
const qualitativeLengths = ['Brief', 'Standard', 'Immersive'] as const;
const storyIdPattern = /^story-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validatedStories = new WeakMap<AuthoredAdventure, string>();

/** Spoiler-safe information shown when a player chooses a story. */
export interface StoryCardMetadata {
  /** The authored story title. */
  readonly title: string;
  /** One or two sentences that invite play without exposing the case. */
  readonly description: string;
  /** The player-facing genre label. */
  readonly genre: 'Crime mystery';
  /** The qualitative length label, not a selectable duration. */
  readonly qualitativeLength: (typeof qualitativeLengths)[number];
}

/** One complete privately identified story and its player-facing metadata. */
export interface PrivateStory extends AuthoredAdventure {
  /** The stable ID used by internal saves and catalogue selection. */
  readonly id: `story-${string}`;
  /** The authored content version that a save can replay exactly. */
  readonly contentVersion: number;
  /** Metadata safe to show before the player starts. */
  readonly metadata: StoryCardMetadata;
  /** Hidden authoring evidence proving each critical deduction is redundant. */
  readonly evidenceRoutes: readonly {
    readonly factId: string;
    readonly sourceStepId: string;
    readonly corroboratingStepId: string;
  }[];
  /** Safe labels and feedback for player-facing conclusion choices. */
  readonly decisionChoices: readonly {
    readonly stepId: string;
    readonly label: string;
    readonly response: string;
  }[];
}

/** The public catalogue boundary for listing and selecting complete stories. */
export interface StoryCatalogue {
  /**
   * Returns detached, spoiler-safe cards for every available story.
   *
   * @returns One card for each authored story.
   */
  storyCards(): readonly StoryCardMetadata[];

  /**
   * Checks whether the private story ID belongs to the catalogue.
   *
   * @param id - The private stable story ID to check.
   * @returns True when the catalogue owns that ID.
   */
  hasId(id: string): boolean;

  /**
   * Returns the authored content version that owns the given private ID.
   *
   * @param id - The private stable story ID to check.
   * @returns The content version used by saves for that ID.
   * @throws RangeError if the ID is not in the catalogue.
   */
  contentVersionForId(id: string): number;

  /**
   * Resolves a card title to one detached, complete authored story.
   *
   * @param title - The exact title shown on a story card.
   * @returns The complete story owned by that title.
   * @throws RangeError if the title is not in the catalogue.
   */
  select(title: string): PrivateStory;

  /**
   * Resolves the private ID stored in a save to one detached authored story.
   *
   * @param id - The private stable story ID from a validated save.
   * @returns The complete story owned by that ID.
   * @throws RangeError if the ID is not in the catalogue.
   */
  selectById(id: string): PrivateStory;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validateMetadata(value: unknown): asserts value is StoryCardMetadata {
  if (!isRecord(value)) {
    throw new RangeError('A catalogue entry needs valid story metadata.');
  }
  const keys = Object.keys(value);
  if (
    keys.length !== metadataKeys.length
    || metadataKeys.some((key) => !keys.includes(key))
  ) {
    throw new RangeError('A catalogue entry needs valid story metadata.');
  }
  if (
    typeof value.title !== 'string'
    || value.title.trim() === ''
    || typeof value.description !== 'string'
    || value.description.trim() === ''
    || value.genre !== 'Crime mystery'
    || !qualitativeLengths.some((length) => length === value.qualitativeLength)
  ) {
    throw new RangeError('A catalogue entry needs valid story metadata.');
  }
}

function validateStoryBoundary(story: PrivateStory): void {
  if (!isRecord(story) || !storyIdPattern.test(story.id)) {
    throw new RangeError('Each story needs a stable private ID.');
  }
  if (!Number.isSafeInteger(story.contentVersion) || story.contentVersion < 1) {
    throw new RangeError('Each story needs a stable content version.');
  }
  validateMetadata(story.metadata);
  if (
    !isRecord(story.pack)
    || !isRecord(story.world)
    || !isRecord(story.plot)
    || !isRecord(story.proof)
  ) {
    throw new RangeError('Each catalogue entry must contain one complete Adventure.');
  }
}

function validateCompleteStory(story: PrivateStory): void {
  const serialised = JSON.stringify(story);
  if (validatedStories.get(story) === serialised) return;
  validateAuthoredAdventure(story);
  validatedStories.set(story, serialised);
}

/**
 * Creates a private story catalogue with strict identity and metadata checks.
 *
 * @param stories - Complete authored stories to make selectable.
 * @returns A catalogue that lists cards and selects stories by title.
 * @throws RangeError if identities, titles or metadata are invalid or ambiguous.
 */
export function createStoryCatalogue(
  stories: readonly PrivateStory[],
): StoryCatalogue {
  const ids = new Set<string>();
  const titles = new Set<string>();
  for (const story of stories) {
    validateStoryBoundary(story);
    if (ids.has(story.id)) {
      throw new RangeError('Private story IDs must be unique.');
    }
    if (titles.has(story.metadata.title)) {
      throw new RangeError('Story titles must be unique.');
    }
    ids.add(story.id);
    titles.add(story.metadata.title);
    validateCompleteStory(story);
  }
  const catalogueStories = structuredClone(stories);

  return {
    storyCards: () => catalogueStories.map(({ metadata }) =>
      structuredClone(metadata)),
    hasId(id) {
      return catalogueStories.some((entry) => entry.id === id);
    },
    contentVersionForId(id) {
      const story = catalogueStories.find((entry) => entry.id === id);
      if (!story) {
        throw new RangeError('Choose a story from the catalogue.');
      }
      return story.contentVersion;
    },
    select(title) {
      const story = catalogueStories.find((entry) =>
        entry.metadata.title === title);
      if (!story) {
        throw new RangeError('Choose a story from the catalogue.');
      }
      return structuredClone(story);
    },
    selectById(id) {
      const story = catalogueStories.find((entry) => entry.id === id);
      if (!story) {
        throw new RangeError('Choose a story from the catalogue.');
      }
      return structuredClone(story);
    },
  };
}

/** The release catalogue containing the one private crime mystery. */
export const storyCatalogue = createStoryCatalogue([privateCrimeMystery]);
