import { expect, it } from 'vitest';
import type { AdventureWorld } from '../adventure-world';
import { startPlay } from '../engine/play';
import { hideUndiscoveredNames } from './prose';

it('hides unique authored aliases for undiscovered entities', () => {
  const rules: AdventureWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }, { id: 'elsewhere' }],
    exits: [],
    items: [{ id: 'voice-note' }],
    clues: [{ id: 'clock-photo' }],
    solution: {
      steps: [],
      goal: { placeId: 'room', conditions: {} },
    },
  };
  const pack = {
    places: [
      { id: 'room', name: 'Room', description: [] },
      { id: 'elsewhere', name: 'Elsewhere', description: [] },
    ],
    items: [{
      id: 'voice-note',
      name: 'Recorded voice note',
      aliases: ['recording'],
      description: [],
    }],
    clues: [{
      id: 'clock-photo',
      name: 'Mast clock photograph',
      aliases: ['photo'],
      text: [],
    }],
    characters: [{
      id: 'nia-bell',
      name: 'Nia Bell',
      aliases: ['nia', 'the producer'],
      placeId: 'elsewhere',
      description: ['A station worker.'],
      motive: ['Protect the show.'],
      evidenceFallback: '',
    }],
  };

  const rendered = hideUndiscoveredNames(
    'Nia left the recording beside the photo.',
    pack,
    rules,
    startPlay(rules),
    [],
    new Set(),
    true,
  );

  expect(rendered).toBe('someone left something beside a record.');
});

it('does not replace an authored alias owned by a visible entity', () => {
  const rules: AdventureWorld = {
    startPlaceId: 'room',
    places: [{ id: 'room' }],
    exits: [],
    items: [{ id: 'visible' }, { id: 'hidden' }],
    clues: [],
    solution: {
      steps: [],
      goal: { placeId: 'room', conditions: {} },
    },
  };
  const pack = {
    places: [{ id: 'room', name: 'Room', description: [] }],
    items: [
      { id: 'visible', name: 'Visible image', aliases: ['photo'], description: [] },
      { id: 'hidden', name: 'Secret photograph', aliases: ['photo'], description: [] },
    ],
    clues: [],
    characters: [],
  };

  const rendered = hideUndiscoveredNames(
    'The visible image and photo.',
    pack,
    rules,
    startPlay(rules),
    [{ id: 'visible', kind: 'item', name: 'Visible image', aliases: ['photo'] }],
    new Set(),
    true,
  );

  expect(rendered).toBe('The visible image and photo.');
});
