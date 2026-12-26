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
  ])('rejects %s', (_label, changes) => {
    expect(() => createStoryCatalogue([invalidStory(changes)]))
      .toThrow(/valid story metadata|retired start settings/);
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
