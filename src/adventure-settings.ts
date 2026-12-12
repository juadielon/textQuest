import {
  fixedSettingsMatching,
  fixedSettingsFromShareWord,
  selectFixedAdventure,
} from './fixed-adventures';

/*
 * The starting settings that a share word identifies. Player progress, saves
 * and display titles are deliberately not part of this contract.
 */

/**
 * Adventure lengths a player can choose, in share-word order.
 */
export const adventureLengths = ['short', 'medium', 'long'] as const;

/** How long an adventure is: short, medium or long. */
export type AdventureLength = (typeof adventureLengths)[number];

/**
 * Every known genre shown on the start screen.
 *
 * Fixed content currently exists only for cosy mystery. Other genres remain
 * visible as deferred choices.
 */
export const adventureGenres = ['light-fantasy', 'cosy-mystery', 'science-fiction'] as const;

/** The genre of an Adventure. */
export type AdventureGenre = (typeof adventureGenres)[number];

/**
 * Checks whether a form value is a known adventure genre.
 *
 * @param value - The value from a genre control.
 * @returns True for a supported genre.
 */
export function isAdventureGenre(value: unknown): value is AdventureGenre {
  return adventureGenres.includes(value as AdventureGenre);
}

/** The fixed catalogue identity needed to recreate one starting Adventure. */
export interface AdventureSettings {
  /** The length the player chose. */
  readonly length: AdventureLength;
  /** The genre of the selected catalogue entry. */
  readonly genre: AdventureGenre;
  /** The stable ID for one complete fixed Adventure. */
  readonly catalogueId: string;
}

/**
 * Why a share word could not be read.
 *
 * - `malformed`: the word is misspelt or isn't a textQuest share word.
 */
export type ShareWordProblem = 'malformed';

/** Thrown by {@link parseShareWord} with a message a player can read. */
export class ShareWordError extends Error {
  /** The kind of problem, so callers can respond without matching message text. */
  readonly problem: ShareWordProblem;

  /**
   * @param problem - The kind of problem.
   * @param message - A plain-English message to show the player.
   */
  constructor(problem: ShareWordProblem, message: string) {
    super(message);
    this.name = 'ShareWordError';
    this.problem = problem;
  }
}

/**
 * A source of unpredictable numbers, such as the browser's `crypto` object.
 * Tests can pass a fixed source instead.
 */
export interface RandomValueSource {
  /** Fills `array` with random 32-bit values. */
  getRandomValues(array: Uint32Array<ArrayBuffer>): unknown;
}

function randomIndex(count: number, source: RandomValueSource): number {
  if (!Number.isInteger(count) || count < 1 || count > 0xffffffff) {
    throw new RangeError('Choose a valid number of options.');
  }
  const limit = Math.floor(2 ** 32 / count) * count;
  const values = new Uint32Array(1);
  do {
    source.getRandomValues(values);
  } while (values[0] >= limit);
  return values[0] % count;
}

/**
 * Starts a new Adventure in one genre without repeating an excluded catalogue
 * entry when the caller provides one.
 *
 * @param length - The adventure length the player chose.
 * @param source - Where to get random numbers. Defaults to browser cryptographic randomness.
 * @param genre - The genre to use.
 * @param excludedCatalogueId - A catalogue entry to avoid for a random start.
 * @returns Settings for the Adventure.
 */
function createNewAdventureSettingsForGenre(
  length: AdventureLength,
  source: RandomValueSource,
  genre: AdventureGenre,
  excludedCatalogueId?: string,
): AdventureSettings {
  if (!isAdventureGenre(genre)) {
    throw new RangeError('Choose a supported adventure genre.');
  }
  const available = fixedSettingsMatching(genre, length);
  if (!available.length) {
    throw new RangeError('No fixed Adventures are available for that genre and length.');
  }
  const options = available.filter(({ catalogueId }) =>
    catalogueId !== excludedCatalogueId);
  const pool = options.length ? options : available;
  return pool.length === 1 ? pool[0] : pool[randomIndex(pool.length, source)];
}

/**
 * Starts a new Adventure of the chosen length and optional genre.
 *
 * @param length - The adventure length the player chose.
 * @param source - Where to get random numbers. Defaults to browser cryptographic randomness.
 * @param genre - A selected genre, or undefined for random genre selection.
 * @param previousCatalogueId - The immediately previous fixed Adventure to avoid.
 * @returns Settings for the Adventure.
 * @throws RangeError if the length or genre is unknown.
 */
export function createNewAdventureSettings(
  length: AdventureLength,
  source: RandomValueSource = globalThis.crypto,
  genre?: AdventureGenre,
  previousCatalogueId?: string,
): AdventureSettings {
  if (!adventureLengths.includes(length)) {
    throw new RangeError('Choose a short, medium or long adventure.');
  }
  if (genre) {
    return createNewAdventureSettingsForGenre(
      length,
      source,
      genre,
      previousCatalogueId,
    );
  }

  const available = adventureGenres.flatMap((candidate) =>
    fixedSettingsMatching(candidate, length));
  const options = available.filter(({ catalogueId }) =>
    catalogueId !== previousCatalogueId);
  const pool = options.length ? options : available;
  if (!pool.length) {
    throw new RangeError('No fixed Adventures are available for that length.');
  }
  return pool.length === 1 ? pool[0] : pool[randomIndex(pool.length, source)];
}

/**
 * Turns adventure settings into their one canonical share word.
 *
 * @remarks
 * @param settings - The settings to share.
 * @returns A lower-case, hyphenated catalogue share word.
 * @throws RangeError if the settings do not identify a fixed Adventure.
 */
export function encodeShareWord(settings: AdventureSettings): string {
  return selectFixedAdventure(settings).shareWord;
}

function malformed(): ShareWordError {
  return new ShareWordError(
    'malformed',
    'That share word is not one textQuest knows. Check the spelling and try again.',
  );
}

/**
 * Reads a fixed Adventure word. Capitals, spaces and hyphens are ignored.
 *
 * @param input - The text the player entered.
 * @returns The adventure settings the word stands for.
 * @throws {@link ShareWordError} if the word is malformed.
 */
export function parseShareWord(input: string): AdventureSettings {
  if (typeof input !== 'string') {
    throw malformed();
  }

  const fixed = fixedSettingsFromShareWord(input);
  if (fixed) return fixed;
  throw malformed();
}
