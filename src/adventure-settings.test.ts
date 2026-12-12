import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  adventureLengths,
  adventureGenres,
  createAdventureSettings,
  createNewAdventureSettings,
  createSeed,
  encodeShareWord,
  parseShareWord,
  seedCountFor,
  ShareWordError,
  type RandomValueSource,
} from './adventure-settings';

afterEach(() => {
  vi.restoreAllMocks();
});

function fixedSource(values: number[]): RandomValueSource {
  return {
    getRandomValues(array) {
      array[0] = values.shift() ?? 0;
      return array;
    },
  };
}

function problemOf(input: unknown): string | undefined {
  try {
    parseShareWord(input as string);
  } catch (error) {
    if (error instanceof ShareWordError) return error.problem;
    throw error;
  }
  return undefined;
}

describe('adventure settings', () => {
  it('works out the same genre from the same seed', () => {
    vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('Math.random must not be used');
    });
    vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('The clock must not be used');
    });
    expect(createAdventureSettings(1, 'short').genre).toBe('cosy-mystery');
  });

  it('round-trips every seed and length to one canonical word', () => {
    const words = new Set<string>();
    for (let seed = 0; seed < seedCountFor(); seed += 1) {
      for (const length of adventureLengths) {
        const settings = createAdventureSettings(seed, length);
        const word = encodeShareWord(settings);
        expect(parseShareWord(word)).toEqual(settings);
        words.add(word);
      }
    }
    expect(words.size).toBe(seedCountFor() * adventureLengths.length);
  }, 30_000);

  it('rejects malformed share words', () => {
    for (const input of ['', 'nope', 'silver lantern 1', 'sunlit saucer 2']) {
      expect(problemOf(input)).toBe('malformed');
    }
  });

  it('starts a new adventure with the chosen length and genre', () => {
    const settings = createNewAdventureSettings('long', fixedSource([0, 1234]));
    expect(settings.length).toBe('long');
    expect(adventureGenres).toContain(settings.genre);
  });

  it('avoids the previous fixed Adventure for a random short start', () => {
    const previous = createNewAdventureSettings('short', fixedSource([1, 0]));

    expect(previous).toMatchObject({
      genre: 'cosy-mystery',
      catalogueId: 'silver-teapot-short',
    });

    const next = createNewAdventureSettings(
      'short',
      fixedSource([1, 0]),
      undefined,
      previous.catalogueId,
    );

    expect(next.catalogueId).not.toBe(previous.catalogueId);
    expect(next).toMatchObject({
      genre: 'cosy-mystery',
      catalogueId: 'disrupted-event-short',
    });
  });

  it('can select the hidden-motive bundle as a new fixed cosy mystery', () => {
    const short = createNewAdventureSettings('short', fixedSource([3]), 'cosy-mystery');
    const medium = createNewAdventureSettings('medium', fixedSource([3]), 'cosy-mystery');
    const long = createNewAdventureSettings('long', fixedSource([3]), 'cosy-mystery');

    expect(short.catalogueId).toBe('bramble-bell-short');
    expect(medium.catalogueId).toBe('bramble-bell-medium');
    expect(long.catalogueId).toBe('bramble-bell-long');
  });

  it('uses a given random source and stays in seed range', () => {
    expect(createSeed(fixedSource([21761]))).toBe(1);
    expect(createSeed(fixedSource([0xffffffff, 3]))).toBe(3);
  });

  it('rejects seeds outside the supported range and unknown lengths', () => {
    expect(() => createAdventureSettings(-1, 'short')).toThrow(RangeError);
    expect(() => createAdventureSettings(seedCountFor(), 'short')).toThrow(RangeError);
    expect(() => createAdventureSettings(1, 'huge' as never)).toThrow(RangeError);
  });
});
