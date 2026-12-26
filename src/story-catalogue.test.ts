import { describe, expect, it } from 'vitest';
import { privateCrimeMystery } from './private-crime-mystery';
import {
  createStoryCatalogue,
  storyCatalogue,
  type PrivateStory,
} from './story-catalogue';

function invalidStory(changes: Record<string, unknown>): PrivateStory {
  return { ...privateCrimeMystery, ...changes } as PrivateStory;
}

describe('story catalogue', () => {
  it('lists story metadata and selects one complete story by title', () => {
    const catalogue = storyCatalogue;

    expect(catalogue.storyCards()).toEqual([privateCrimeMystery.metadata]);

    const selected = catalogue.select(privateCrimeMystery.metadata.title);

    expect(selected).toEqual(privateCrimeMystery);
    expect(selected.id).toBe('story-the-last-broadcast');
    expect(selected.pack).toBeDefined();
    expect(selected.world).toBeDefined();
    expect(selected.plot).toBeDefined();
    expect(selected.proof).toBeDefined();
  });

  it('checks private story IDs without selecting a story', () => {
    expect(storyCatalogue.hasId(privateCrimeMystery.id)).toBe(true);
    expect(storyCatalogue.hasId('story-retired-adventure')).toBe(false);
  });

  it('returns detached cards and complete stories', () => {
    const catalogue = createStoryCatalogue([privateCrimeMystery]);
    const originalTitle = privateCrimeMystery.metadata.title;
    const originalDescription = privateCrimeMystery.pack.places[0].description[0];
    const card = catalogue.storyCards()[0];
    const selected = catalogue.select(originalTitle);

    (card as { title: string }).title = 'Changed card';
    (selected.pack.places[0].description as string[])[0] = 'Changed scene';

    expect(privateCrimeMystery.metadata.title).toBe(originalTitle);
    expect(privateCrimeMystery.pack.places[0].description[0]).toBe(originalDescription);
    expect(catalogue.storyCards()[0].title).toBe(originalTitle);
    expect(catalogue.select(originalTitle).pack.places[0].description[0])
      .toBe(originalDescription);
  });

  it('keeps a private snapshot of registered stories', () => {
    const registered = [structuredClone(privateCrimeMystery)];
    const catalogue = createStoryCatalogue(registered);
    const originalDescription = registered[0].pack.places[0].description[0];
    const another = invalidStory({
      id: 'story-another-broadcast',
      metadata: {
        ...privateCrimeMystery.metadata,
        title: 'Another Broadcast',
      },
    });

    registered.push(another);
    (registered[0].pack.places[0].description as string[])[0] = 'Changed source';
    (registered[0].metadata as { title: string }).title = 'Changed source title';

    expect(catalogue.storyCards()).toHaveLength(1);
    expect(catalogue.select(privateCrimeMystery.metadata.title)
      .pack.places[0].description[0]).toBe(originalDescription);
    expect(() => catalogue.select('Changed source title')).toThrow(
      'Choose a story from the catalogue.',
    );
  }, 20_000);

  it('rejects an unknown title without exposing another selection code', () => {
    const catalogue = createStoryCatalogue([privateCrimeMystery]);

    expect(() => catalogue.select('not-a-title')).toThrow(
      'Choose a story from the catalogue.',
    );
  });

  it.each([
    ['missing metadata', { metadata: undefined }],
    ['a blank title', { metadata: { ...privateCrimeMystery.metadata, title: '  ' } }],
    ['a blank description', {
      metadata: { ...privateCrimeMystery.metadata, description: '' },
    }],
    ['a numeric estimate', {
      metadata: { ...privateCrimeMystery.metadata, minutes: 45 },
    }],
    ['a public share word', {
      metadata: { ...privateCrimeMystery.metadata, shareWord: 'last-broadcast' },
    }],
    ['legacy settings on the story', { settings: { length: 'medium' } }],
    ['a public catalogue ID on the story', { catalogueId: 'last-broadcast' }],
    ['a genre setting on the story', { genre: 'cosy-mystery' }],
    ['a length setting on the story', { length: 'medium' }],
    ['a random-start setting on the story', { random: true }],
  ])('rejects %s', (_label, changes) => {
    expect(() => createStoryCatalogue([invalidStory(changes)]))
      .toThrow(/valid story metadata|retired start settings/);
  });

  it('rejects incomplete Adventure content', () => {
    expect(() => createStoryCatalogue([
      invalidStory({
        pack: {},
        world: {},
        plot: {},
        proof: {},
      }),
    ])).toThrow();
  });

  it('rejects unstable IDs and ambiguous titles', () => {
    expect(() => createStoryCatalogue([
      invalidStory({ id: 'the-last-broadcast' }),
    ])).toThrow('Each story needs a stable private ID.');

    expect(() => createStoryCatalogue([
      privateCrimeMystery,
      invalidStory({ id: 'story-another-broadcast' }),
    ])).toThrow('Story titles must be unique.');

    expect(() => createStoryCatalogue([
      privateCrimeMystery,
      invalidStory({
        metadata: {
          ...privateCrimeMystery.metadata,
          title: 'Another Broadcast',
        },
      }),
    ])).toThrow('Private story IDs must be unique.');
  });
});
