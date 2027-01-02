import { describe, expect, it } from 'vitest';
import { commandHelp, parseCommand, type CommandAction, type CommandTarget } from './commands';

const targets: readonly CommandTarget[] = [
  { id: 'hall', name: 'The Great Hall', kind: 'place' },
  { id: 'door', name: 'Oak Door', kind: 'exit' },
  { id: 'brass-key', name: 'Brass Key', aliases: ['key'], kind: 'item' },
  { id: 'silver-key', name: 'Silver Key', aliases: ['key'], kind: 'item' },
  { id: 'lamp', name: 'Oil Lamp', aliases: ['lamp'], kind: 'item' },
  { id: 'handbell', name: 'Repaired handbell', aliases: ['handbell'], kind: 'item' },
  { id: 'broken-watch', name: 'Broken watch', aliases: ['watch'], kind: 'item' },
  { id: 'keeper', name: 'Gate Keeper', aliases: ['keeper'], kind: 'person' },
  { id: 'note', name: 'Torn Note', kind: 'clue' },
  { id: 'lock', name: 'Door Lock', aliases: ['lock'], kind: 'object' },
  { id: 'wait', name: 'Wait by the gate', aliases: ['1'], kind: 'choice' },
];

describe('parseCommand', () => {
  const examples: [string, CommandAction][] = [
    ['north', { kind: 'move', direction: 'north' }],
    ['n', { kind: 'move', direction: 'north' }],
    ['go n', { kind: 'move', direction: 'north' }],
    ['walk to the east', { kind: 'move', direction: 'east' }],
    ['move great hall', { kind: 'move', targetId: 'hall', targetKind: 'place' }],
    ['go to the oak door', { kind: 'move', targetId: 'door', targetKind: 'exit' }],
    ['look', { kind: 'look' }],
    ['l', { kind: 'look' }],
    ['look around', { kind: 'look' }],
    ['look at the torn note', { kind: 'examine', targetId: 'note', targetKind: 'clue' }],
    ['look door lock', { kind: 'examine', targetId: 'lock', targetKind: 'object' }],
    ['examine gate keeper', { kind: 'examine', targetId: 'keeper', targetKind: 'person' }],
    ['x lamp', { kind: 'examine', targetId: 'lamp', targetKind: 'item' }],
    ['inventory', { kind: 'inventory' }],
    ['inv', { kind: 'inventory' }],
    ['i', { kind: 'inventory' }],
    ['take the brass key', { kind: 'take', targetId: 'brass-key', targetKind: 'item' }],
    ['take the broken watch', { kind: 'take', targetId: 'broken-watch', targetKind: 'item' }],
    ['look at the broken watch', {
      kind: 'examine', targetId: 'broken-watch', targetKind: 'item',
    }],
    ['compare broken watch with torn note', {
      kind: 'compare',
      firstId: 'broken-watch',
      firstKind: 'item',
      secondId: 'note',
      secondKind: 'clue',
    }],
    ['get an oil lamp', { kind: 'take', targetId: 'lamp', targetKind: 'item' }],
    ['use lamp', { kind: 'use', itemId: 'lamp' }],
    ['use brass key on the lock', { kind: 'use', itemId: 'brass-key', targetId: 'lock', targetKind: 'object' }],
    ['use lamp on keeper', { kind: 'use', itemId: 'lamp', targetId: 'keeper', targetKind: 'person' }],
    ['place oil lamp into door lock', { kind: 'use', itemId: 'lamp', targetId: 'lock', targetKind: 'object' }],
    ['insert brass key into the door lock', { kind: 'use', itemId: 'brass-key', targetId: 'lock', targetKind: 'object' }],
    ['use brass key in the door lock', { kind: 'use', itemId: 'brass-key', targetId: 'lock', targetKind: 'object' }],
    ['play oil lamp on door lock', { kind: 'use', itemId: 'lamp', targetId: 'lock', targetKind: 'object' }],
    ['load brass key into door lock', { kind: 'use', itemId: 'brass-key', targetId: 'lock', targetKind: 'object' }],
    ['listen to oil lamp', { kind: 'use', itemId: 'lamp' }],
    ['talk gate keeper', { kind: 'talk', targetId: 'keeper', targetKind: 'person' }],
    ['talk to the keeper', { kind: 'talk', targetId: 'keeper', targetKind: 'person' }],
    ['talk to the keeper about the locked door', {
      kind: 'talk', targetId: 'keeper', targetKind: 'person', topic: 'the locked door',
    }],
    ['ask keeper about the locked door', {
      kind: 'talk', targetId: 'keeper', targetKind: 'person', topic: 'the locked door',
    }],
    ['t keeper', { kind: 'talk', targetId: 'keeper', targetKind: 'person' }],
    ['pick up the oil lamp', { kind: 'take', targetId: 'lamp', targetKind: 'item' }],
    ['compare brass key with door lock', {
      kind: 'use', itemId: 'brass-key', targetId: 'lock', targetKind: 'object',
    }],
    ['compare brass key against door lock', {
      kind: 'use', itemId: 'brass-key', targetId: 'lock', targetKind: 'object',
    }],
    ['compare brass key with the three records', { kind: 'use', itemId: 'brass-key' }],
    ['use brass key with door lock', {
      kind: 'use', itemId: 'brass-key', targetId: 'lock', targetKind: 'object',
    }],
    ['return the oil lamp to the keeper', {
      kind: 'use', itemId: 'lamp', targetId: 'keeper', targetKind: 'person',
    }],
    ['return the oil lamp', { kind: 'use', itemId: 'lamp' }],
    ['return oil lamp to the stand', { kind: 'use', itemId: 'lamp' }],
    ['return the oil lamp to its stand', { kind: 'use', itemId: 'lamp' }],
    ['ring repaired handbell', { kind: 'use', itemId: 'handbell' }],
    ['place oil lamp on the stand', { kind: 'use', itemId: 'lamp' }],
    ['put oil lamp by the stand', { kind: 'use', itemId: 'lamp' }],
    ['choose wait by the gate', { kind: 'choose', targetId: 'wait', targetKind: 'choice' }],
    ['choose 1', { kind: 'choose', targetId: 'wait', targetKind: 'choice' }],
    ['c 1', { kind: 'choose', targetId: 'wait', targetKind: 'choice' }],
    ['hint', { kind: 'hint' }],
    ['h', { kind: 'hint' }],
    ['undo', { kind: 'undo' }],
    ['u', { kind: 'undo' }],
    ['restore', { kind: 'restore' }],
    ['help', { kind: 'help' }],
    ['?', { kind: 'help' }],
  ];

  it.each(examples)('parses %j', (input, action) => {
    expect(parseCommand(input, targets)).toEqual({ ok: true, action });
  });

  it.each([
    ['read the torn note.', {
      kind: 'examine', targetId: 'note', targetKind: 'clue',
    }],
    ['listen to the oil lamp.', { kind: 'use', itemId: 'lamp' }],
    ['look at the door lock.', {
      kind: 'examine', targetId: 'lock', targetKind: 'object',
    }],
    ['put the oil lamp in the door lock.', {
      kind: 'use', itemId: 'lamp', targetId: 'lock', targetKind: 'object',
    }],
    ['take the oil lamp.', {
      kind: 'take', targetId: 'lamp', targetKind: 'item',
    }],
    ['ask the keeper about the locked door.', {
      kind: 'talk', targetId: 'keeper', targetKind: 'person', topic: 'the locked door',
    }],
  ] satisfies [string, CommandAction][])('parses the ordinary form %j', (input, expected) => {
    expect(parseCommand(input, targets)).toEqual({ ok: true, action: expected });
  });

  it.each([
    ['s', 'south'], ['e', 'east'], ['w', 'west'], ['ne', 'northeast'], ['nw', 'northwest'],
    ['se', 'southeast'], ['sw', 'southwest'], ['up', 'up'], ['d', 'down'], ['in', 'in'], ['out', 'out'],
  ])('parses direction %s and its full name', (short, full) => {
    for (const input of [short, full, `go ${short}`]) {
      expect(parseCommand(input, targets)).toEqual({
        ok: true, action: { kind: 'move', direction: full },
      });
    }
  });

  it('normalises capitals, spaces, tabs, newlines and articles on both sides', () => {
    expect(parseCommand(' \tUsE  THE Brass \n KEY  ON a DOOR \t LOCK ', targets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'brass-key', targetId: 'lock', targetKind: 'object' },
    });
    expect(parseCommand('go GREAT HALL', targets)).toEqual({
      ok: true, action: { kind: 'move', targetId: 'hall', targetKind: 'place' },
    });
  });

  it('accepts a discovered Character by full name, authored alias or unique first name', () => {
    const people: readonly CommandTarget[] = [
      { id: 'etta', name: 'Etta Mallow', aliases: ['organiser'], kind: 'person' },
      { id: 'pip', name: 'Pip Alder', aliases: ['baker'], kind: 'person' },
    ];
    for (const input of ['talk to Etta Mallow', 'talk to organiser', 'talk to etta']) {
      expect(parseCommand(input, people)).toEqual({
        ok: true, action: { kind: 'talk', targetId: 'etta', targetKind: 'person' },
      });
    }
  });

  it('selects the only present Character for talk without a name', () => {
    const people: readonly CommandTarget[] = [
      { id: 'etta', name: 'Etta Mallow', kind: 'person' },
      { id: 'lamp', name: 'Oil lamp', kind: 'item' },
    ];

    expect(parseCommand('talk', people)).toEqual({
      ok: true, action: { kind: 'talk', targetId: 'etta', targetKind: 'person' },
    });
  });

  it('asks which Character to talk to when several are present', () => {
    const people: readonly CommandTarget[] = [
      { id: 'etta', name: 'Etta Mallow', kind: 'person' },
      { id: 'pip', name: 'Pip Alder', kind: 'person' },
    ];

    expect(parseCommand('talk', people)).toMatchObject({
      ok: false,
      problem: 'ambiguous',
      options: people,
    });
  });

  it('accepts curated verbs and unique one-character name corrections', () => {
    const people: readonly CommandTarget[] = [
      { id: 'mara', name: 'Mara Vale', aliases: ['organiser'], kind: 'person' },
      { id: 'note', name: 'Paper note', kind: 'item' },
      { id: 'garden', name: 'Garden', kind: 'place' },
    ];
    expect(parseCommand(' SPEAK to mara! ', people)).toMatchObject({
      ok: true, action: { kind: 'talk', targetId: 'mara' },
    });
    expect(parseCommand('check marra', people)).toMatchObject({
      ok: true, action: { kind: 'examine', targetId: 'mara' },
    });
    expect(parseCommand('grab the paper not', people)).toMatchObject({
      ok: true, action: { kind: 'take', targetId: 'note' },
    });
    expect(parseCommand('travel to gardn', people)).toMatchObject({
      ok: true, action: { kind: 'move', targetId: 'garden' },
    });
  });

  it('shows a discovered Clue to a Character with a safe name correction', () => {
    const found: readonly CommandTarget[] = [
      { id: 'keeper', name: 'Gate Keeper', aliases: ['keeper'], kind: 'person' },
      { id: 'note', name: 'Torn Note', kind: 'clue' },
      { id: 'lamp', name: 'Oil Lamp', kind: 'item' },
    ];

    for (const input of [
      'show torn note to keeper',
      'show torn not to gate keeper',
      'present torn note to the keeper',
    ]) {
      expect(parseCommand(input, found)).toEqual({
        ok: true,
        action: {
          kind: 'show',
          evidenceId: 'note',
          evidenceKind: 'clue',
          personId: 'keeper',
        },
      });
    }
    expect(parseCommand('show oil lamp to keeper', found)).toEqual({
      ok: true,
      action: {
        kind: 'show',
        evidenceId: 'lamp',
        evidenceKind: 'item',
        personId: 'keeper',
      },
    });
  });

  it('asks which evidence or Character is meant and keeps hidden evidence out of suggestions', () => {
    const found: readonly CommandTarget[] = [
      { id: 'keeper', name: 'Keeper', kind: 'person' },
      { id: 'brass-note', name: 'Brass note', aliases: ['note'], kind: 'clue' },
      { id: 'silver-note', name: 'Silver note', aliases: ['note'], kind: 'clue' },
    ];

    expect(parseCommand('show note to keeper', found)).toMatchObject({
      ok: false,
      problem: 'ambiguous',
      options: found.slice(1),
    });
    const hidden = parseCommand('show secret note to keeper', found);
    expect(hidden).toMatchObject({ ok: false, problem: 'unknown-target' });
    if (!hidden.ok) {
      expect(hidden.message).not.toContain('secret note');
      expect(hidden.message).toMatch(/not one you have discovered/);
    }
  });

  it('returns to a discovered Place without confusing an item return', () => {
    const found: readonly CommandTarget[] = [
      { id: 'hall', name: 'The Great Hall', aliases: ['hall'], kind: 'place' },
      { id: 'lamp', name: 'Oil lamp', kind: 'item' },
    ];

    for (const input of ['return to the great hall', 'return to hall', 'go back to hall']) {
      expect(parseCommand(input, found)).toEqual({
        ok: true, action: { kind: 'move', targetId: 'hall', targetKind: 'place' },
      });
    }
    expect(parseCommand('return oil lamp to the stand', found)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'lamp' },
    });
  });

  it('compares discovered items and Clues with safe name corrections', () => {
    const found: readonly CommandTarget[] = [
      { id: 'note', name: 'Torn note', kind: 'clue' },
      { id: 'record', name: 'Service record', kind: 'clue' },
      { id: 'ledger', name: 'Station ledger', kind: 'item' },
    ];

    expect(parseCommand('compare torn not with service recod', found)).toEqual({
      ok: true,
      action: {
        kind: 'compare',
        firstId: 'note',
        firstKind: 'clue',
        secondId: 'record',
        secondKind: 'clue',
      },
    });
    expect(parseCommand('compare station ledgr with torn note', found)).toEqual({
      ok: true,
      action: {
        kind: 'compare',
        firstId: 'ledger',
        firstKind: 'item',
        secondId: 'note',
        secondKind: 'clue',
      },
    });
  });

  it('prefers one local target for compound item actions', () => {
    const found: readonly CommandTarget[] = [
      { id: 'thread', name: 'Green thread', kind: 'item' },
      { id: 'locker-photo', name: 'Locker photograph', aliases: ['photograph'], kind: 'clue' },
      {
        id: 'clock-photo',
        name: 'Mast clock photograph',
        aliases: ['photograph'],
        kind: 'clue',
        local: true,
      },
    ];

    expect(parseCommand('compare green thread with photograph', found)).toEqual({
      ok: true,
      action: {
        kind: 'compare',
        firstId: 'thread',
        firstKind: 'item',
        secondId: 'clock-photo',
        secondKind: 'clue',
      },
    });
    expect(parseCommand('use green thread with photograph', found)).toEqual({
      ok: true,
      action: {
        kind: 'use',
        itemId: 'thread',
        targetId: 'clock-photo',
        targetKind: 'clue',
      },
    });
    expect(parseCommand('place green thread on photograph', found)).toEqual({
      ok: true,
      action: {
        kind: 'use',
        itemId: 'thread',
        targetId: 'clock-photo',
        targetKind: 'clue',
      },
    });
  });

  it('filters by kind before applying local target precedence', () => {
    const found: readonly CommandTarget[] = [
      { id: 'remote-lamp', name: 'Reading lamp', aliases: ['lamp'], kind: 'item' },
      { id: 'local-lamp', name: 'Lamp photograph', aliases: ['lamp'], kind: 'clue', local: true },
      { id: 'thread', name: 'Green thread', kind: 'item' },
    ];

    expect(parseCommand('take lamp', found)).toEqual({
      ok: true,
      action: { kind: 'take', targetId: 'remote-lamp', targetKind: 'item' },
    });
    expect(parseCommand('use lamp', found)).toEqual({
      ok: true,
      action: { kind: 'use', itemId: 'remote-lamp' },
    });
    expect(parseCommand('compare green thread with lamp', found)).toEqual({
      ok: true,
      action: {
        kind: 'compare',
        firstId: 'thread',
        firstKind: 'item',
        secondId: 'local-lamp',
        secondKind: 'clue',
      },
    });
    expect(parseCommand('place lamp on stand', found)).toEqual({
      ok: true,
      action: { kind: 'use', itemId: 'remote-lamp' },
    });
  });

  it('corrects a deleted letter in a four-character discovered name', () => {
    const door: readonly CommandTarget[] = [{ id: 'door', name: 'Door', kind: 'object' }];

    expect(parseCommand('examine dor', door)).toMatchObject({
      ok: true, action: { kind: 'examine', targetId: 'door' },
    });
  });

  it('asks instead of guessing when a near-name matches more than one discovered target', () => {
    const people: readonly CommandTarget[] = [
      { id: 'mara', name: 'Mara Vale', kind: 'person' },
      { id: 'mary', name: 'Mary Lane', kind: 'person' },
    ];
    expect(parseCommand('speak to maru', people)).toMatchObject({
      ok: false, problem: 'ambiguous', options: people,
    });
    expect(parseCommand('speak to mara', people)).toMatchObject({
      ok: true, action: { targetId: 'mara' },
    });
  });

  it('resolves or disambiguates a typo in an item name containing a use separator', () => {
    const namedTargets: readonly CommandTarget[] = [
      { id: 'ribbon-badge', name: 'Badge on ribbon', kind: 'item' },
      { id: 'wall', name: 'Wall', kind: 'object' },
    ];
    expect(parseCommand('use badg on ribbon on wall', namedTargets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'ribbon-badge', targetId: 'wall', targetKind: 'object' },
    });
    const alternatives: readonly CommandTarget[] = [
      ...namedTargets,
      { id: 'badge', name: 'Badge', kind: 'item' },
      { id: 'ribbon-wall', name: 'Ribbon on wall', kind: 'object' },
    ];
    expect(parseCommand('use badg on ribbon on wall', alternatives)).toMatchObject({
      ok: false, problem: 'ambiguous',
    });
  });

  it('handles a near item name with generic destinations without guessing', () => {
    for (const input of ['return brass kee to stand', 'compare brass kee with evidence']) {
      expect(parseCommand(input, targets)).toEqual({
        ok: true, action: { kind: 'use', itemId: 'brass-key' },
      });
      expect(parseCommand(input, [
        ...targets, { id: 'keg', name: 'Brass keg', kind: 'item' },
      ])).toMatchObject({ ok: false, problem: 'ambiguous' });
    }
  });

  it('asks which discovered Character a shared first name means', () => {
    const people: readonly CommandTarget[] = [
      { id: 'etta-mallow', name: 'Etta Mallow', kind: 'person' },
      { id: 'etta-vale', name: 'Etta Vale', kind: 'person' },
    ];
    expect(parseCommand('talk to etta', people)).toEqual({
      ok: false,
      problem: 'ambiguous',
      message: 'Which one do you mean? Etta Mallow, Etta Vale.',
      options: people,
    });
  });

  it('inspects a visible room detail through an authored alias', () => {
    const detail: CommandTarget = {
      id: 'bandstand-canopy',
      name: 'Closed bandstand canopy',
      aliases: ['canopy', 'the canopy'],
      kind: 'object',
    };
    expect(parseCommand('inspect the canopy', [detail])).toEqual({
      ok: true, action: { kind: 'examine', targetId: detail.id, targetKind: 'object' },
    });
  });

  it.each([
    ['take the key.', 'take the key'],
    ['take brass key.', 'take brass key'],
    ['look!', 'look'],
    ['look!!', 'look'],
    ['go north?', 'go north'],
    ['go north...', 'go north'],
    ['n?!.', 'n'],
    ['use brass key on the lock .', 'use brass key on the lock'],
    ['help?', 'help'],
    ['??', '?'],
    ['take brass key,', 'take brass key'],
    ['talk to keeper;', 'talk to keeper'],
    ['go north:', 'go north'],
  ])('ignores trailing punctuation in %j', (input, plain) => {
    expect(parseCommand(input, targets)).toEqual(parseCommand(plain, targets));
  });

  it('keeps punctuation inside a command', () => {
    const dotted = [...targets, { id: 'dr-ash', name: 'Dr. Ash', kind: 'person' } as const];
    expect(parseCommand('talk to dr. ash!', dotted)).toEqual({
      ok: true, action: { kind: 'talk', targetId: 'dr-ash', targetKind: 'person' },
    });
    expect(parseCommand('talk to dr ash', dotted)).toMatchObject({ ok: false, problem: 'unknown-target' });
    expect(parseCommand('take brass. key', targets)).toMatchObject({ ok: false, problem: 'unknown-target' });
    expect(parseCommand('use brass key. on lock', targets)).toMatchObject({ ok: false, problem: 'unknown-target' });
  });

  it('still matches a discovered name that ends with punctuation', () => {
    const run = [...targets, { id: 'run', name: 'Run!', kind: 'choice' } as const];
    for (const input of ['choose run!', 'choose run', 'choose run!!!']) {
      expect(parseCommand(input, run)).toEqual({
        ok: true, action: { kind: 'choose', targetId: 'run', targetKind: 'choice' },
      });
    }
  });

  it.each(['.', '!!', ' ... '])('reports punctuation-only input %j as unknown', (input) => {
    expect(parseCommand(input, targets)).toMatchObject({ ok: false, problem: 'unknown-command' });
  });

  it.each(['', '   ', 'take', 'take the', 'x', 'look at', 'go', 'go to', 'talk to', 'talk to keeper about', 'choose', 'use', 'use lamp on', 'use on lock'])(
    'reports incomplete input %j',
    (input) => {
      expect(parseCommand(input, targets)).toMatchObject({ ok: false, problem: 'incomplete' });
    },
  );

  it.each(['dance', 'constructor', 'toString', 'unlock door', 'nonsense lamp'])(
    'rejects unknown command %j',
    (input) => {
      expect(parseCommand(input, targets)).toMatchObject({ ok: false, problem: 'unknown-command' });
    },
  );

  it('offers nearby discovered names after an unknown target', () => {
    const result = parseCommand('take oil l', targets);
    expect(result).toMatchObject({ ok: false, problem: 'unknown-target' });
    if (!result.ok) expect(result.message).toContain('Try: take Oil Lamp.');
  });

  it.each([
    ['take oil l', 'take Oil Lamp'],
    ['go to great hxx', 'go The Great Hall'],
    ['talk to gate keep', 'talk to Gate Keeper'],
    ['compare brass key wit door lock', 'compare Brass Key with Door Lock'],
    ['use brass key on door lxx', 'use Brass Key on Door Lock'],
    ['return oil lxx to gate keeper', 'use Oil Lamp on Gate Keeper'],
  ])('gives a complete, relevant and parseable suggestion for %j', (input, expected) => {
    const result = parseCommand(input, targets);
    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    const suggestion = /Try: ([^.]+)\./.exec(result.message)?.[1];
    expect(suggestion).toBe(expected);
    expect(parseCommand(suggestion!, targets).ok).toBe(true);
  });

  it('does not replace a take failure with a Person or Place action', () => {
    const withoutItems = targets.filter(({ kind }) => kind !== 'item');
    const result = parseCommand('take wholly unknown', withoutItems);

    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.message).not.toContain('Try:');
  });

  it('suggests a Character full name for a mistyped first name', () => {
    const people: readonly CommandTarget[] = [
      { id: 'etta', name: 'Etta Mallow', kind: 'person' },
    ];
    const result = parseCommand('talk to et', people);
    expect(result).toMatchObject({ ok: false, problem: 'unknown-target' });
    if (!result.ok) expect(result.message).toContain('Etta Mallow');
  });

  it('does not suggest a discovered target that cannot fit the command', () => {
    const mixed: readonly CommandTarget[] = [
      { id: 'etta', name: 'Etta Mallow', kind: 'person' },
      { id: 'lamp', name: 'Lamp', kind: 'item' },
    ];
    const result = parseCommand('talk to lam', mixed);
    expect(result).toMatchObject({ ok: false, problem: 'unknown-target' });
    if (!result.ok) expect(result.message).not.toContain('Lamp');
  });

  it('does not guess an unrelated command after a misspelling', () => {
    const result = parseCommand('compair brass key with door lock', targets);
    expect(result).toMatchObject({ ok: false, problem: 'unknown-command' });
    if (!result.ok) {
      expect(result.message).toContain('help');
      expect(result.message).not.toContain('hint');
    }
  });

  it.each(['n lamp', 'help lamp', 'i lamp', 'hint lock', 'undo now', 'look around lamp'])(
    'does not silently ignore extra words in %j',
    (input) => {
      expect(parseCommand(input, targets).ok).toBe(false);
    },
  );

  it.each(['take keeper', 'talk lamp', 'go lamp', 'choose lamp', 'use lock'])(
    'rejects an unsuitable target kind in %j',
    (input) => {
      expect(parseCommand(input, targets)).toMatchObject({ ok: false, problem: 'invalid' });
    },
  );

  it('explains a valid take of a visible non-item without suggesting command help', () => {
    expect(parseCommand('take keeper', targets)).toEqual({
      ok: false,
      problem: 'invalid',
      message: 'You can inspect Gate Keeper, but it is not something you can carry. Try: examine Gate Keeper.',
    });
    expect(parseCommand('take torn note', targets)).toEqual({
      ok: false,
      problem: 'invalid',
      message: 'You can read Torn Note, but it is not something you can carry. Try: examine Torn Note.',
    });
  });

  it.each(['take oil', 'x oil lzzz', 'talk keeper please', 'choose 2'])(
    'requires a complete discovered name or alias in %j',
    (input) => {
      expect(parseCommand(input, targets)).toMatchObject({ ok: false });
    },
  );

  it.each(['take key', 'x the key', 'use key on lock', 'use lamp on key'])(
    'lists discovered matches for %j without choosing one',
    (input) => {
      expect(parseCommand(input, targets)).toEqual({
        ok: false,
        problem: 'ambiguous',
        message: 'Which one do you mean? Brass Key, Silver Key.',
        options: [targets[2], targets[3]],
      });
    },
  );

  it('resolves ambiguity within the target kinds that fit the command', () => {
    const sameNames: readonly CommandTarget[] = [
      { id: 'item', name: 'Guide', aliases: ['guide'], kind: 'item' },
      { id: 'person', name: 'Guide', kind: 'person' },
    ];
    expect(parseCommand('talk guide', sameNames)).toEqual({
      ok: true, action: { kind: 'talk', targetId: 'person', targetKind: 'person' },
    });
    expect(parseCommand('x guide', sameNames)).toEqual({
      ok: false,
      problem: 'ambiguous',
      message: 'Which one do you mean? Guide (item), Guide (person).',
      options: sameNames,
    });
  });

  it('distinguishes duplicate names of the same kind by ID', () => {
    const sameNames: readonly CommandTarget[] = [
      { id: 'first-guide', name: 'Guide', kind: 'item' },
      { id: 'second-guide', name: 'Guide', kind: 'item' },
    ];
    expect(parseCommand('take guide', sameNames)).toEqual({
      ok: false,
      problem: 'ambiguous',
      message: 'Which one do you mean? Guide (first), Guide (another).',
      options: sameNames,
    });
  });

  it.each(['x secret hatch', 'take hidden gem', 'use lamp on hidden gem', 'choose hidden ending'])(
    'cannot match a hidden name in %j',
    (input) => {
      expect(parseCommand(input, targets)).toEqual({
        ok: false, problem: 'unknown-target', message: 'That name is not one you have discovered.',
      });
    },
  );

  it('does not retain discovered names between calls', () => {
    expect(parseCommand('x lamp', targets).ok).toBe(true);
    expect(parseCommand('x lamp', [])).toMatchObject({ ok: false, problem: 'unknown-target' });
  });

  it('does not confuse targets with an own ok property for lookup outcomes', () => {
    const item: CommandTarget & { readonly ok: boolean } = {
      id: 'token', name: 'Token', kind: 'item', ok: true,
    };
    const object: CommandTarget & { readonly ok: boolean } = {
      id: 'pedestal', name: 'Pedestal', kind: 'object', ok: false,
    };
    const namedTargets = [item, object];

    expect(parseCommand('examine pedestal', namedTargets)).toEqual({
      ok: true, action: { kind: 'examine', targetId: 'pedestal', targetKind: 'object' },
    });
    expect(parseCommand('use token', namedTargets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'token' },
    });
    expect(parseCommand('use token on pedestal', namedTargets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'token', targetId: 'pedestal', targetKind: 'object' },
    });
  });

  it('reports missing and unknown use targets', () => {
    expect(parseCommand('use lamp on the', targets)).toMatchObject({
      ok: false, problem: 'incomplete',
    });
    expect(parseCommand('use lamp on moon', targets)).toMatchObject({
      ok: false, problem: 'unknown-target',
    });
  });

  it('accepts discovered item and target names containing the word on', () => {
    const namedTargets: readonly CommandTarget[] = [
      { id: 'badge', name: 'Badge on a ribbon', kind: 'item' },
      { id: 'mark', name: 'Mark on the wall', kind: 'object' },
      { id: 'switch', name: 'On switch', kind: 'item' },
    ];
    expect(parseCommand('use badge on a ribbon', namedTargets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'badge' },
    });
    expect(parseCommand('use badge on a ribbon on mark on the wall', namedTargets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'badge', targetId: 'mark', targetKind: 'object' },
    });
    expect(parseCommand('use on switch on mark on the wall', namedTargets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'switch', targetId: 'mark', targetKind: 'object' },
    });
  });

  it('ignores item prefixes whose remaining target is unknown', () => {
    const namedTargets: readonly CommandTarget[] = [
      { id: 'badge', name: 'Badge', kind: 'item' },
      { id: 'ribbon-badge', name: 'Badge on ribbon', kind: 'item' },
      { id: 'wall', name: 'Wall', kind: 'object' },
    ];
    expect(parseCommand('use badge on ribbon on wall', namedTargets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'ribbon-badge', targetId: 'wall', targetKind: 'object' },
    });
  });

  it('does not choose a whole item name over a valid item-on-target action', () => {
    const namedTargets: readonly CommandTarget[] = [
      { id: 'badge', name: 'Badge', kind: 'item' },
      { id: 'ribbon-badge', name: 'Badge on ribbon', kind: 'item' },
      { id: 'ribbon', name: 'Ribbon', kind: 'object' },
    ];
    expect(parseCommand('use badge on ribbon', namedTargets)).toEqual({
      ok: false, problem: 'ambiguous',
      message: 'Which action do you mean? Use "Badge on ribbon"; Use "Badge" on "Ribbon".',
      options: [namedTargets[1], namedTargets[0]],
    });
  });

  it('validates complete targets before resolving overlapping aliases', () => {
    const namedTargets: readonly CommandTarget[] = [
      { id: 'badge', name: 'Badge on ribbon', aliases: ['badge'], kind: 'item' },
      { id: 'wall', name: 'Wall', kind: 'object' },
    ];
    expect(parseCommand('use badge on ribbon on wall', namedTargets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'badge', targetId: 'wall', targetKind: 'object' },
    });
  });

  it('deduplicates complete actions produced by different splits and aliases', () => {
    const namedTargets: readonly CommandTarget[] = [
      { id: 'badge', name: 'Badge on ribbon', aliases: ['badge'], kind: 'item' },
      { id: 'wall', name: 'Wall', aliases: ['ribbon on wall'], kind: 'object' },
    ];
    expect(parseCommand('use badge on ribbon on wall', namedTargets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'badge', targetId: 'wall', targetKind: 'object' },
    });
  });

  it('reports distinct complete actions across multiple valid splits', () => {
    const namedTargets: readonly CommandTarget[] = [
      { id: 'badge', name: 'Badge', kind: 'item' },
      { id: 'ribbon-badge', name: 'Badge on ribbon', kind: 'item' },
      { id: 'ribbon-wall', name: 'Ribbon on wall', kind: 'object' },
      { id: 'wall', name: 'Wall', kind: 'object' },
    ];
    expect(parseCommand('use badge on ribbon on wall', namedTargets)).toMatchObject({
      ok: false, problem: 'ambiguous', options: namedTargets.slice(0, 2),
    });
  });

  it('keeps distinct targets when overlapping item aliases produce valid parses', () => {
    const namedTargets: readonly CommandTarget[] = [
      { id: 'badge', name: 'Badge on ribbon', aliases: ['badge'], kind: 'item' },
      { id: 'ribbon-wall', name: 'Ribbon on wall', kind: 'object' },
      { id: 'wall', name: 'Wall', kind: 'object' },
    ];
    expect(parseCommand('use badge on ribbon on wall', namedTargets)).toEqual({
      ok: false, problem: 'ambiguous',
      message: 'Which one do you mean? Ribbon on wall, Wall.',
      options: namedTargets.slice(1),
    });
  });

  it('keeps same-ID targets of different kinds distinct when parsing use', () => {
    const sameIdTargets: readonly CommandTarget[] = [
      { id: 'key', name: 'Key', kind: 'item' },
      { id: 'door', name: 'Door', kind: 'place' },
      { id: 'door', name: 'Door', kind: 'exit' },
    ];
    expect(parseCommand('use key on door', sameIdTargets)).toEqual({
      ok: false,
      problem: 'ambiguous',
      message: 'Which one do you mean? Door (place), Door (exit).',
      options: sameIdTargets.slice(1),
    });
  });

  it('describes distinct actions even when they refer to the same entity', () => {
    const namedTargets: readonly CommandTarget[] = [
      { id: 'badge', name: 'Badge', aliases: ['badge on badge'], kind: 'item' },
    ];
    expect(parseCommand('use badge on badge', namedTargets)).toEqual({
      ok: false, problem: 'ambiguous',
      message: 'Which action do you mean? Use "Badge"; Use "Badge" on "Badge".',
      options: namedTargets,
    });
  });

  it('does not report item ambiguity when there is no valid target', () => {
    expect(parseCommand('use key on moon', targets)).toMatchObject({
      ok: false, problem: 'unknown-target',
    });
    expect(parseCommand('use key on', targets)).toMatchObject({
      ok: false, problem: 'incomplete',
    });
  });

  it('parses syntax without deciding puzzle success, availability or consuming a turn', () => {
    expect(parseCommand('use lamp on lamp', targets)).toEqual({
      ok: true, action: { kind: 'use', itemId: 'lamp', targetId: 'lamp', targetKind: 'item' },
    });
    expect(parseCommand('north', [])).toEqual({
      ok: true, action: { kind: 'move', direction: 'north' },
    });
  });

  it('never changes caller data for actions, inspections or errors', () => {
    const frozen = Object.freeze(targets.map((target) => Object.freeze({
      ...target, aliases: target.aliases && Object.freeze([...target.aliases]),
    })));
    const before = JSON.stringify(frozen);
    for (const input of [...examples.map(([input]) => input), 'take key', 'dance', 'x hidden gem']) {
      parseCommand(input, frozen);
    }
    expect(JSON.stringify(frozen)).toBe(before);
  });

  it('keeps help about grammar rather than puzzles or undiscovered names', () => {
    for (const verb of [
      'go', 'look', 'examine', 'inventory', 'take', 'use', 'show', 'return to', 'talk',
      'choose', 'hint', 'undo', 'restore', 'insert', 'play', 'load', 'listen', 'help',
    ]) {
      expect(commandHelp).toContain(verb);
    }
    expect(commandHelp).not.toMatch(/\bnorth\b/i);
    expect(commandHelp).not.toContain('Brass Key');
    expect(commandHelp).not.toContain('hidden');
  });
});
