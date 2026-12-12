import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createNewAdventureSettings,
  encodeShareWord,
  parseShareWord,
  ShareWordError,
  type RandomValueSource,
} from './adventure-settings';

const fixedShareWords = [
  ['silverteapot-short', 'silver-teapot-short'],
  ['silverteapot-medium', 'silver-teapot-medium'],
  ['silverteapot-long', 'silver-teapot-long'],
  ['disruptedevent-short', 'disrupted-event-short'],
  ['disruptedevent-medium', 'disrupted-event-medium'],
  ['disruptedevent-long', 'disrupted-event-long'],
  ['falseaccusation-short', 'false-accusation-short'],
  ['falseaccusation-medium', 'false-accusation-medium'],
  ['falseaccusation-long', 'false-accusation-long'],
  ['bramblebell-short', 'bramble-bell-short'],
  ['bramblebell-medium', 'bramble-bell-medium'],
  ['bramblebell-long', 'bramble-bell-long'],
  ['alteredledger-short', 'altered-ledger-short'],
  ['alteredledger-medium', 'altered-ledger-medium'],
  ['alteredledger-long', 'altered-ledger-long'],
] as const;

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
  it.each(fixedShareWords)('normalises and emits the canonical %s word', (word, catalogueId) => {
    const compact = word.replace('-', '');
    const length = word.split('-')[1];
    const settings = parseShareWord(`  ${compact.toUpperCase()}  `);

    expect(settings).toEqual({
      catalogueId,
      genre: 'cosy-mystery',
      length,
    });
    expect(encodeShareWord(settings)).toBe(word);
  });

  it('accepts spaces in a fixed share word', () => {
    expect(encodeShareWord(parseShareWord('Bramble Bell Long'))).toBe('bramblebell-long');
  });

  it('does not use hidden randomness or the clock for a fixed selection', () => {
    vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('Math.random must not be used');
    });
    vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('The clock must not be used');
    });
    expect(createNewAdventureSettings('short', fixedSource([0])).genre)
      .toBe('cosy-mystery');
  });

  it('rejects malformed share words', () => {
    for (const input of ['', 'nope', 'silver lantern 1', 'sunlit saucer', 'sunlitsaucer']) {
      expect(problemOf(input)).toBe('malformed');
    }
  });

  it('starts a new adventure with the chosen length and genre', () => {
    const settings = createNewAdventureSettings('long', fixedSource([0]));
    expect(settings.length).toBe('long');
    expect(settings.genre).toBe('cosy-mystery');
    expect(settings.catalogueId).toBeTruthy();
  });

  it('avoids the previous fixed Adventure for a random short start', () => {
    const previous = createNewAdventureSettings('short', fixedSource([0]));

    expect(previous).toMatchObject({
      genre: 'cosy-mystery',
      catalogueId: 'silver-teapot-short',
    });

    const next = createNewAdventureSettings(
      'short',
      fixedSource([0]),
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

  it('uses a given random source when choosing between fixed Adventures', () => {
    expect(createNewAdventureSettings('short', fixedSource([1])).catalogueId)
      .toBe('disrupted-event-short');
  });

  it('rejects unavailable genres and unknown lengths', () => {
    expect(() => createNewAdventureSettings(
      'short',
      fixedSource([0]),
      'light-fantasy',
    )).toThrow(RangeError);
    expect(() => createNewAdventureSettings('huge' as never, fixedSource([0])))
      .toThrow(RangeError);
  });
});
