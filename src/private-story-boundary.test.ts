// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { privateCrimeMystery } from './private-crime-mystery';
import { renderPlayScreen } from './play-screen';
import { renderStartScreen } from './start-screen';
import { storyCatalogue } from './story-catalogue';
import { createSave, exportSaveFile, importSaveFile, validateSave } from './saves';

afterEach(() => {
  document.body.replaceChildren();
});

describe('the private story boundary', () => {
  it('replays the previous accepted fixed-story route without migrating its save', () => {
    const previousCommands = [
      'take Evidence notebook',
      'examine Duty log',
      'go to Control room',
      'talk to Nia Bell about Hear my account first',
      'read Transmission log',
      'examine Console clock',
      'go to Staff room',
      'take Carbon paper',
      'take Service key tag',
      'take Laundry fibre envelope (item 13)',
      'read Laundry fibre envelope (item 13)',
      'read Coat label',
      'read Locker photograph',
      'examine Green work coat',
      'go to Control room',
      'use Carbon paper',
      'use Evidence notebook',
      'go to Receiving room',
      'go to Tape archive',
      'take Recorded voice note',
      'use Recorded voice note',
      'read Solicitor’s letter',
      'use Evidence notebook',
      'go to Receiving room',
      'go to Station office',
      'take Royalty sheet',
      'go to Interview room',
      'go to Station office',
      'read Rights docket',
      'read Bank advice',
      'examine Original approval copy',
      'go to Interview room',
      'go to Transmitter walk',
      'take Green thread',
      'read Broken watch',
      'read Mast clock photograph',
      'read Door sensor card',
      'go to Staff room',
      'use Green thread',
      'use Green thread',
      'go to Control room',
      'go to Receiving room',
      'use Service key tag',
      'go to Station office',
      'use Royalty sheet',
      'use Royalty sheet',
      'go to Interview room',
      'go to Transmitter walk',
      'go to Staff room',
      'use Service key tag',
      'go to Transmitter walk',
      'go to Interview room',
      'choose Accuse Nia Bell, the producer',
    ];
    const save = createSave(
      'Previous broadcast route',
      privateCrimeMystery.id,
      previousCommands,
      new Date('2026-12-31T00:00:00.000Z'),
    );
    const restored = importSaveFile(exportSaveFile(save));
    const target = document.createElement('main');
    document.body.append(target);

    expect(renderPlayScreen(target, privateCrimeMystery, {
      commands: restored.commands,
    })).toBe(true);
    expect(target.querySelector<HTMLElement>('.play-ending')?.hidden)
      .toBe(false);
    expect(target.querySelector('.play-authored-ending')?.textContent)
      .toContain('Nia Bell killed Elias');
  }, 15_000);

  it('selects the exact story by its private ID for deterministic replay', () => {
    expect(storyCatalogue.selectById(privateCrimeMystery.id))
      .toEqual(privateCrimeMystery);
    expect(() => storyCatalogue.selectById('story-retired-adventure'))
      .toThrow('Choose a story from the catalogue.');
  });

  it('offers the one story as a selectable card without retired controls', () => {
    const target = document.createElement('main');
    document.body.append(target);
    let selected: string | undefined;

    renderStartScreen(target, {
      onStart: (title) => { selected = title; },
    });

    expect(target.querySelector('[data-story-title]')?.textContent)
      .toBe(privateCrimeMystery.metadata.title);
    expect(target.textContent).toContain('Crime mystery · Standard');
    expect(target.querySelector('#new-adventure')).toBeNull();
    expect(target.querySelector('#open-share-word')).toBeNull();
    expect(target.querySelector('#adventure-link')).toBeNull();
    target.querySelector<HTMLButtonElement>('[data-start-story]')?.click();
    expect(selected).toBe(privateCrimeMystery.metadata.title);
  });

  it('starts the private story without public sharing controls', () => {
    const target = document.createElement('main');
    document.body.append(target);

    expect(renderPlayScreen(target, privateCrimeMystery)).toBe(true);
    expect(target.querySelector('h1')?.textContent)
      .toBe(privateCrimeMystery.metadata.title);
    expect(target.textContent).not.toContain('Share word');
    expect(target.querySelector('#adventure-link')).toBeNull();
  });

  it('round-trips saves with only the private story ID and rejects old saves', () => {
    const save = createSave(
      'Broadcast notes',
      privateCrimeMystery.id,
      ['look'],
      new Date('2026-12-26T00:00:00.000Z'),
    );

    expect(save).not.toHaveProperty('settings');
    expect(save.storyId).toBe(privateCrimeMystery.id);
    expect(importSaveFile(exportSaveFile(save))).toEqual(save);
    expect(() => validateSave({
      ...save,
      commandModes: ['content-forgiving'],
    })).toThrow(/current save format/);
    expect(() => validateSave({
      ...save,
      storyId: 'story-unsupported',
    })).toThrow(/private story ID|damaged/);
    expect(() => validateSave({
      ...save,
      storyId: 'story-the-last-broadcast',
    })).toThrow(/private story ID|damaged/);
  });

  it('replays the same-version five-chain sequence from a save', () => {
    const commands = [
      'take Evidence notebook',
      'go Control room',
      'go Staff room',
      'take Carbon paper',
      'go Control room',
      'load Carbon paper into Evidence notebook',
      'use Evidence notebook on Embossed source plate',
      'go Receiving room',
      'go Tape archive',
      'take Recorded voice note',
      'use Recorded voice note on Listening machine',
      'go Receiving room',
      'go Control room',
      'go Staff room',
      'take Laundry fibre envelope',
      'take Service key tag',
      'go Transmitter walk',
      'take Green thread',
      'go Staff room',
      'use Green thread on Laundry fibre envelope',
      'go Control room',
      'go Receiving room',
      'read Duty log',
      'compare Service key tag with Duty log',
      'go Station office',
      'take Royalty sheet',
      'take Original approval copy',
      'read Original approval copy',
      'compare Royalty sheet with Original approval copy',
    ];
    const save = createSave(
      'Source rubbing',
      privateCrimeMystery.id,
      commands,
      new Date('2026-12-31T00:00:00.000Z'),
    );
    const restored = importSaveFile(exportSaveFile(save));
    const target = document.createElement('main');
    document.body.append(target);

    expect(renderPlayScreen(target, privateCrimeMystery, {
      commands: restored.commands,
    })).toBe(true);
    expect(target.querySelector('.play-entry:first-child')?.textContent)
      .toContain('the approval overlay as evidence');
  });
});
