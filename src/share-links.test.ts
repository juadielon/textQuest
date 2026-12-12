import { expect, it } from 'vitest';
import { parseShareWord } from './adventure-settings';
import { selectFixedAdventure } from './fixed-adventures';
import { createAdventureLink } from './share-links';
import packageJson from '../package.json';

const fixedWords = [
  'silverteapot-short',
  'silverteapot-medium',
  'silverteapot-long',
  'disruptedevent-short',
  'disruptedevent-medium',
  'disruptedevent-long',
  'falseaccusation-short',
  'falseaccusation-medium',
  'falseaccusation-long',
  'bramblebell-short',
  'bramblebell-medium',
  'bramblebell-long',
  'alteredledger-short',
  'alteredledger-medium',
  'alteredledger-long',
] as const;

it.each(fixedWords)('links recreate the exact fixed Adventure %s', (word) => {
  const settings = parseShareWord(word);
  const link = new URL(createAdventureLink(settings, 'https://example.com/textQuest/'));
  const reopened = parseShareWord(link.searchParams.get('adventure')!);

  expect(reopened).toEqual(settings);
  expect(selectFixedAdventure(reopened)).toEqual(selectFixedAdventure(settings));
});

it.each(['/', '/textQuest/', '/games/textQuest/index.html'])(
  'keeps the hosted app path %s and discards unrelated data', (path) => {
    const settings = parseShareWord('silverteapot-short');
    const link = new URL(createAdventureLink(settings,
      `https://example.com${path}?save=private&commands=go&adventure=old-word#progress`));
    expect(link.origin).toBe('https://example.com');
    expect(link.pathname).toBe(path);
    expect([...link.searchParams]).toEqual([['adventure', 'silverteapot-short']]);
    expect(link.hash).toBe('');
  },
);

it('does not put URL credentials in a shared link', () => {
  const link = new URL(createAdventureLink(parseShareWord('silverteapot-short'),
    'https://player:private@example.com/textQuest/'));
  expect(link.username).toBe('');
  expect(link.password).toBe('');
});

it('builds relative asset URLs so a shared link can load under a static hosting sub-path', () => {
  expect(packageJson.scripts.build).toContain('vite build --base=./');
});
