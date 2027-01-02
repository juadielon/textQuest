import type { Prose } from '../content/format';

/** A named thing or authored option already discovered by the player. */
export interface CommandTarget {
  readonly id: string;
  readonly name: string;
  readonly kind: 'place' | 'exit' | 'item' | 'person' | 'clue' | 'object' | 'choice';
  /** True when the target is physically available at the player's current Place. */
  readonly local?: true;
  readonly aliases?: readonly string[];
  /** Authored inspect summary to render for an item or Clue. */
  readonly description?: Prose | string;
  /** Authored text to render for a carried item or discovered Clue. */
  readonly reading?: Prose | string;
  /** False when this visible item is fixed in place and cannot be carried. */
  readonly carryable?: false;
  /** In-world explanation when a visible target cannot be carried. */
  readonly nonCarryReason?: string;
  /** Clues discovered by inspecting or reading this item. */
  readonly revealClueIds?: readonly string[];
  /** True when this carried item displays the player's discovered Clues. */
  readonly recordsClues?: true;
  /** Visible object this evidence record came from. */
  readonly sourceName?: string;
}

/** A compass direction or a simple relative movement. */
export type Direction =
  | 'north' | 'south' | 'east' | 'west'
  | 'northeast' | 'northwest' | 'southeast' | 'southwest'
  | 'up' | 'down' | 'in' | 'out';

/** A parsed request; target actions retain the entity kind and need execution checks. */
export type CommandAction =
  | { readonly kind: 'move'; readonly direction: Direction }
  | { readonly kind: 'look' | 'inventory' | 'hint' | 'undo' | 'restore' | 'help' }
  | {
    readonly kind: 'move' | 'examine' | 'take' | 'talk' | 'choose';
    readonly targetId: string;
    readonly targetKind: CommandTarget['kind'];
    readonly topic?: string;
  }
  | {
    readonly kind: 'show';
    readonly evidenceId: string;
    readonly evidenceKind: 'item' | 'clue';
    readonly personId: string;
  }
  | {
    readonly kind: 'compare';
    readonly firstId: string;
    readonly firstKind: 'item' | 'clue';
    readonly secondId: string;
    readonly secondKind: 'item' | 'clue';
  }
  | { readonly kind: 'use'; readonly itemId: string }
  | {
    readonly kind: 'use';
    readonly itemId: string;
    readonly targetId: string;
    readonly targetKind: CommandTarget['kind'];
  };

/** An action, a plain-language error, or discovered options for an ambiguous name. */
export type CommandResult =
  | { readonly ok: true; readonly action: CommandAction }
  | {
    readonly ok: false;
    readonly problem: 'unknown-command' | 'unknown-target' | 'incomplete' | 'invalid';
    readonly message: string;
  }
  | {
    readonly ok: false;
    readonly problem: 'ambiguous';
    readonly message: string;
    readonly options: readonly CommandTarget[];
  };

/** Help for the supported grammar, without world details or puzzle advice. */
export const commandHelp =
  'Try go/move/walk/travel <place or exit>, look (l), examine/inspect/check/read <name> (x), inventory (i), '
  + 'take/get/grab or pick up <item>, compare <item> with <name>, use <item> [on or with <name>], '
  + 'show/present <item or clue> to <person>, return to <place> or go back to <place>, '
  + 'play/load/insert <item> [on, in or into <name>], return/place/put <item> '
  + '[to, on, in or into <name>], listen to <item>, ring <item>, '
  + 'ask, talk or speak [to <person>] [about <topic>], choose <option>, '
  + 'hint (h), undo (u), restore or help (?). Use names you have discovered.';

const directions = new Map<string, Direction>([
  ['north', 'north'], ['n', 'north'], ['south', 'south'], ['s', 'south'],
  ['east', 'east'], ['e', 'east'], ['west', 'west'], ['w', 'west'],
  ['northeast', 'northeast'], ['ne', 'northeast'], ['northwest', 'northwest'], ['nw', 'northwest'],
  ['southeast', 'southeast'], ['se', 'southeast'], ['southwest', 'southwest'], ['sw', 'southwest'],
  ['up', 'up'], ['down', 'down'], ['d', 'down'], ['in', 'in'], ['out', 'out'],
]);

const simpleCommands = new Map<string, 'help' | 'inventory' | 'hint' | 'undo' | 'restore'>([
  ['help', 'help'], ['?', 'help'], ['inventory', 'inventory'], ['inv', 'inventory'],
  ['i', 'inventory'], ['hint', 'hint'], ['h', 'hint'], ['undo', 'undo'], ['u', 'undo'],
  ['restore', 'restore'],
]);

/** Every keyword the command parser can use while handling typed player input. */
export const commandKeywords = [
  ...directions.keys(),
  ...simpleCommands.keys(),
  'look', 'l', 'around', 'at', 'examine', 'inspect', 'check', 'read', 'x',
  'go', 'move', 'walk', 'travel', 'to', 'back', 'take', 'get', 'grab', 'pick', 'up',
  'talk', 'speak', 't', 'ask', 'about', 'choose', 'c', 'restore',
  'use', 'show', 'present', 'compare', 'return', 'ring', 'place', 'put', 'insert',
  'play', 'load', 'listen',
  'with', 'against', 'on', 'by', 'at', 'into', 'in',
] as const;

function normalise(input: string): string {
  return input.toLowerCase().trim()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ');
}

/**
 * Puts a name in the form the parser matches: lower case, single spaces and
 * no `a`, `an` or `the`. Two names clash when this gives the same result.
 */
export function normaliseName(input: string): string {
  return normalise(input).split(' ').filter((word) => !['a', 'an', 'the'].includes(word)).join(' ');
}

function error(
  problem: 'unknown-command' | 'unknown-target' | 'incomplete' | 'invalid',
  message: string,
): CommandResult & { readonly ok: false } {
  return { ok: false, problem, message };
}

function action(value: CommandAction): CommandResult {
  return { ok: true, action: value };
}

function showAction(evidence: CommandTarget, person: CommandTarget): CommandResult {
  if (evidence.kind !== 'item' && evidence.kind !== 'clue') {
    return error('invalid', 'Show a discovered item or Clue.');
  }
  if (person.kind !== 'person') {
    return error('invalid', 'Show it to a discovered Character.');
  }
  return action({
    kind: 'show',
    evidenceId: evidence.id,
    evidenceKind: evidence.kind,
    personId: person.id,
  });
}

function matchingTargets(input: string, targets: readonly CommandTarget[], forgiving = false): CommandTarget[] {
  const name = normaliseName(input);
  return name ? targets.filter((target) =>
    [target.name, ...(target.aliases ?? [])].some((label) =>
      // Typed input loses its trailing punctuation, so names must too.
      normaliseName(label.replace(forgiving ? /[\s.!?,;:]+$/ : /[\s.!?]+$/, '')) === name)
    || (target.kind === 'person'
      && normaliseName(target.name).split(' ')[0] === name),
  ) : [];
}

function preferredTargets(matches: readonly CommandTarget[]): CommandTarget[] {
  const localMatches = matches.filter(({ local }) => local);
  return matches.length > 1 && localMatches.length === 1
    ? localMatches
    : [...matches];
}

function editDistance(left: string, right: string): number {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row++) {
    const current = [row];
    for (let column = 1; column <= right.length; column++) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[right.length];
}

function nearbyTargets(input: string, targets: readonly CommandTarget[]): CommandTarget[] {
  const name = normaliseName(input);
  const ranked = targets.map((target) => ({
    target,
    distance: Math.min(...[
      target.name,
      ...target.aliases ?? [],
      ...(target.kind === 'person' ? [normaliseName(target.name).split(' ')[0]] : []),
    ]
      .map((label) => editDistance(name, normaliseName(label)))),
  }));
  return ranked
    .sort((left, right) => left.distance - right.distance)
    .filter(({ distance }) => distance <= 3)
    .slice(0, 1)
    .map(({ target }) => target);
}

function unknownTargetMessage(input: string, targets: readonly CommandTarget[]): string {
  const [nearby] = nearbyTargets(input, targets);
  if (!nearby) return 'That name is not one you have discovered.';
  const command = nearby.kind === 'place' || nearby.kind === 'exit'
    ? `go ${nearby.name}`
    : nearby.kind === 'person'
      ? `talk to ${nearby.name}`
      : nearby.kind === 'choice'
        ? `choose ${nearby.name}`
        : `look at ${nearby.name}`;
  return `That name is not one you have discovered. Try: ${command}.`;
}

/** Gives complete deterministic recovery commands for the attempted verb and targets. */
export function commandSuggestions(
  input: string,
  targets: readonly CommandTarget[],
): readonly string[] {
  const text = normalise(input).replace(/[.!?,;:]+$/, '');
  const [verb = ''] = text.split(' ');
  const ofKind = (...kinds: readonly CommandTarget['kind'][]) =>
    targets.filter(({ kind }) => kinds.includes(kind));
  const evidence = ofKind('item', 'clue');
  const items = ofKind('item');
  const people = ofKind('person');
  const places = ofKind('place');
  const exits = ofKind('exit');
  const choices = ofKind('choice');
  const allTargets = ofKind(
    'place', 'exit', 'item', 'person', 'clue', 'object', 'choice',
  );
  const targetText = normaliseName(text.split(' ').slice(1).join(' ')
    .replace(/^up\b/, ''));
  const attemptedTargets = [
    ...allTargets.filter((target) =>
      [target.name, ...target.aliases ?? []]
        .some((label) => normaliseName(text).includes(normaliseName(label)))),
    ...nearbyTargets(targetText, allTargets),
  ].filter((target, index, entries) =>
    entries.findIndex((entry) =>
      entry.kind === target.kind && entry.id === target.id) === index);
  const matchedTarget = (command: string) => targets.some((target) =>
    normaliseName(command).includes(normaliseName(target.name))
    && [target.name, ...target.aliases ?? []].some((label) =>
      normaliseName(text).includes(normaliseName(label))));
  const unique = (commands: readonly string[]) =>
    [...new Set(commands)].sort((left, right) =>
      Number(matchedTarget(right)) - Number(matchedTarget(left))
      || editDistance(normaliseName(text), normaliseName(left))
        - editDistance(normaliseName(text), normaliseName(right))).slice(0, 32);

  if (directions.has(normaliseName(verb))) return unique([verb]);
  if (simpleCommands.has(verb)) return unique([simpleCommands.get(verb)!]);
  switch (verb) {
    case 'go': case 'move': case 'walk': case 'travel':
      return unique((places.length ? places : exits).map(({ name }) => `go ${name}`));
    case 'return':
      return unique(/^return\s+to\b/i.test(text)
        ? (places.length ? places : exits).map(({ name }) => `go ${name}`)
        : [
          ...items.flatMap((item) => allTargets
            .filter((target) => target.kind !== 'item' || target.id !== item.id)
            .map((target) => `use ${item.name} on ${target.name}`)),
          ...items.map(({ name }) => `take ${name}`),
        ]);
    case 'look': case 'l': case 'examine': case 'inspect': case 'check': case 'read': case 'x':
      return unique([
        ...(verb === 'read' ? evidence : allTargets).map(({ name }) =>
          `${verb === 'look' ? 'look at'
            : verb === 'l' || verb === 'x' || verb === 'read' ? 'examine' : verb} ${name}`),
        ...(verb === 'read'
          ? [
            ...items.filter(({ local }) => local).map(({ name }) => `take ${name}`),
            ...ofKind('object').map(({ name }) => `examine ${name}`),
            ...attemptedTargets
              .filter(({ kind }) => kind !== 'item' && kind !== 'clue' && kind !== 'object')
              .map(({ name }) => `examine ${name}`),
          ]
          : []),
      ]);
    case 'take': case 'get': case 'grab': case 'pick':
      return unique([
        ...items.filter(({ local }) => local).map(({ name }) => `take ${name}`),
        ...items.map(({ name }) => `take ${name}`),
        ...items.map(({ name }) => `examine ${name}`),
        ...attemptedTargets
          .filter(({ kind }) => kind !== 'item')
          .map(({ name }) => `examine ${name}`),
      ]);
    case 'talk': case 'speak': case 't': case 'ask':
      return unique(people.map(({ name }) => `talk to ${name}`));
    case 'choose': case 'c':
      return unique(choices.map(({ name }) => `choose ${name}`));
    case 'show': case 'present':
      return unique(evidence.flatMap((entry) =>
        people.map((person) => `show ${entry.name} to ${person.name}`)));
    case 'compare':
      return unique(evidence.flatMap((first, firstIndex) =>
        evidence.slice(firstIndex + 1).flatMap((second) => [
          `compare ${first.name} with ${second.name}`,
          `compare ${second.name} with ${first.name}`,
        ]))
        .concat(items.flatMap((item) =>
          allTargets
            .filter((target) =>
              evidence.includes(target)
              && (target.kind !== 'item' || target.id !== item.id)
              || (target.kind !== 'item' && target.kind !== 'clue'
                && [target.name, ...target.aliases ?? []]
                  .some((label) => normaliseName(text).includes(normaliseName(label)))))
            .map((target) => `compare ${item.name} with ${target.name}`))));
    case 'use': case 'ring': case 'place': case 'put': case 'insert': case 'play':
    case 'load': case 'listen':
      return unique([
        ...items.flatMap((item) => [
          `use ${item.name}`,
          ...allTargets
            .filter((target) => target.kind !== 'item' || target.id !== item.id)
            .map((target) => `use ${item.name} on ${target.name}`),
        ]),
        ...items.map(({ name }) => `take ${name}`),
        ...items.map(({ name }) => `examine ${name}`),
      ]);
    default:
      return ['look'];
  }
}

function targetLabels(targets: readonly CommandTarget[]): string[] {
  const uniqueTargets = [...new Map(targets.map((target) => [
    JSON.stringify([target.kind, target.id]),
    target,
  ])).values()];
  return targets.map((target) => {
    const sameName = uniqueTargets.filter((candidate) => candidate.name === target.name);
    if (sameName.length < 2) {
      return target.name;
    }
    const sameKind = sameName.filter((candidate) => candidate.kind === target.kind);
    const publicName = target.name.replace(
      /\s+\((?:place|exit|item|person|clue|object|choice)(?::\s*[^)]*)?\)$/i,
      '',
    );
    const publicKind = target.kind === 'object' ? 'nearby record' : target.kind;
    return `${publicName} (${sameKind.length < 2 ? publicKind : sameKind.indexOf(target) === 0
      ? 'first' : 'another'})`;
  });
}

type TargetLookup =
  | { readonly found: true; readonly target: CommandTarget }
  | { readonly found: false; readonly error: CommandResult & { readonly ok: false } };

function findTarget(
  input: string,
  targets: readonly CommandTarget[],
  kinds?: readonly CommandTarget['kind'][],
  forgiving = false,
): TargetLookup {
  const name = normaliseName(input);
  if (!name) {
    return { found: false, error: error('incomplete', 'Add the name of something you have discovered.') };
  }
  let matches = matchingTargets(input, targets, forgiving);
  if (!matches.length && forgiving && /^[\p{L}\p{N} ]{3,}$/u.test(name)) {
    const available = kinds ? targets.filter(({ kind }) => kinds.includes(kind)) : targets;
    matches = available.filter((target) =>
      [target.name, ...target.aliases ?? [],
        ...(target.kind === 'person' ? [normaliseName(target.name).split(' ')[0]] : [])]
        .some((label) => {
          const candidate = normaliseName(label.replace(/[\s.!?,;:]+$/, ''));
          return /^[\p{L}\p{N} ]{4,}$/u.test(candidate) && editDistance(name, candidate) === 1;
        }));
  }
  if (!matches.length) {
    const available = kinds ? targets.filter(({ kind }) => kinds.includes(kind)) : targets;
    return { found: false, error: error('unknown-target', unknownTargetMessage(input, available)) };
  }
  const options = preferredTargets(
    kinds ? matches.filter((target) => kinds.includes(target.kind)) : matches,
  );
  if (!options.length) {
    if (kinds?.includes('item')) {
      const target = matches[0];
      const reason = target.nonCarryReason;
      return {
        found: false,
        error: error('invalid',
          reason ?? `You can ${target.kind === 'clue' ? 'read' : 'inspect'} ${
            target.name
          }, but it is not something you can carry.`),
      };
    }
    return {
      found: false,
      error: error('invalid', 'That kind of thing does not fit this command. Type help for commands.'),
    };
  }
  if (options.length === 1
    && kinds?.length === 1
    && kinds[0] === 'item'
    && options[0].carryable === false) {
    return {
      found: false,
      error: error('invalid', options[0].nonCarryReason
        ?? `You cannot carry ${options[0].name}, but you can read it here.`),
    };
  }
  if (options.length === 1) {
    return { found: true, target: options[0] };
  }
  if (options.length > 1) {
    return {
      found: false,
      error: {
        ok: false,
        problem: 'ambiguous',
        message: `Which one do you mean? ${targetLabels(options).join(', ')}.`,
        options,
      },
    };
  }
  return { found: true, target: options[0] };
}

/** Parse typed input using only caller-supplied discovered names, without changing them.
 * Trailing `.`, `!`, `?`, `,`, `;` and `:` are ignored after the first character,
 * so `?` and `??` ask for help. Strict parser checks keep the narrower punctuation rules.
 * Names and aliases match after case, whitespace, trailing punctuation and article normalisation.
 * By default, a one-character typo in a name of at least four characters can match
 * a unique discovered target. Pass `false` for strict name-shape checks.
 * `talk` selects a Character automatically only when exactly one is present.
 * Distinct complete use actions are ambiguous; repeated aliases for one action are not.
 * The caller must exclude hidden names, hidden aliases and unavailable story options.
 */
function parseCommandWithoutSuggestion(
  input: string, targets: readonly CommandTarget[], forgiving = true,
): CommandResult {
  const text = normalise(input).replace(
    forgiving ? /(?<=.)\s*[.!?,;:]+$/ : /(?<=.)\s*[.!?]+$/, '',
  );
  if (!text) {
    return error('incomplete', 'Type a command. Type help for commands.');
  }
  const [verb, ...words] = text.split(' ');
  const rest = words.join(' ');
  const find = (name: string, kinds?: readonly CommandTarget['kind'][]) =>
    findTarget(name, targets, kinds, forgiving);
  if (!forgiving && ['check', 'travel', 'grab', 'speak', 'show', 'present'].includes(verb)) {
    return error('unknown-command', 'That command is not supported. Type help for commands.');
  }
  const direction = directions.get(verb);
  if (direction) {
    return rest
      ? error('invalid', 'Use a direction on its own, such as north or n.')
      : action({ kind: 'move', direction });
  }
  const simple = simpleCommands.get(verb);
  if (simple) {
    return rest
      ? error('invalid', 'Use this command on its own. Type help for commands.')
      : action({ kind: simple });
  }

  let kind: 'move' | 'examine' | 'take' | 'talk' | 'choose';
  let name = rest;
  let kinds: readonly CommandTarget['kind'][] | undefined;
  switch (verb) {
    case 'look': case 'l':
      if (!rest || rest === 'around') {
        return action({ kind: 'look' });
      }
      name = rest.replace(/^at(?: |$)/, '');
      kind = 'examine';
      break;
    case 'examine': case 'inspect': case 'check': case 'read': case 'x':
      kind = 'examine';
      break;
    case 'listen':
      if (words[0] !== 'to') {
        return error('incomplete', 'Try listen to <item>.');
      }
      name = words.slice(1).join(' ');
      const listened = find(name, ['item']);
      return listened.found
        ? action({ kind: 'use', itemId: listened.target.id })
        : listened.error;
    case 'go': case 'move': case 'walk': case 'travel': {
      name = rest.replace(/^to(?: |$)/, '');
      if (forgiving) name = name.replace(/^back(?:\s+to)?\s+/, '');
      const movement = directions.get(normaliseName(name));
      if (movement) {
        return action({ kind: 'move', direction: movement });
      }
      kind = 'move';
      kinds = ['place', 'exit'];
      break;
    }
    case 'take': case 'get': case 'grab':
      kind = 'take';
      kinds = ['item'];
      break;
    case 'pick':
      if (words[0] !== 'up') {
        return error('unknown-command', 'Try pick up <item>, or type help for commands.');
      }
      name = words.slice(1).join(' ');
      kind = 'take';
      kinds = ['item'];
      break;
    case 'talk': case 'speak': case 't': case 'ask':
      kind = 'talk';
      kinds = ['person'];
      if (!rest) {
        const people = targets.filter(({ kind }) => kind === 'person');
        if (people.length === 1) {
          return action({ kind, targetId: people[0].id, targetKind: people[0].kind });
        }
        if (people.length > 1) {
          return {
            ok: false,
            problem: 'ambiguous',
            message: `Which person do you mean? ${targetLabels(people).join(', ')}.`,
            options: people,
          };
        }
        return error('invalid', 'There is no one here to talk to.');
      }
      name = rest.replace(/^to(?: |$)/, '');
      const topicMatch = name.match(/^(.+?)\s+about(?:\s+(.*))?$/i);
      if (topicMatch) {
        name = topicMatch[1];
        const topic = topicMatch[2]?.trim() ?? '';
        const person = find(name, kinds);
        if (!person.found) return person.error;
        if (!topic) return error('incomplete', 'Add a conversation topic after about.');
        return action({ kind, targetId: person.target.id, targetKind: person.target.kind, topic });
      }
      break;
    case 'choose': case 'c':
      kind = 'choose';
      kinds = ['choice'];
      break;
    case 'show': case 'present': {
      const separators = words.flatMap((word, index) => word === 'to' ? [index] : []);
      if (!separators.length) {
        const evidence = find(rest, ['item', 'clue']);
        if (!evidence.found) return evidence.error;
        const people = targets.filter(({ kind: targetKind }) => targetKind === 'person');
        if (!people.length) return error('incomplete', 'Add the Character you want to show it to.');
        if (people.length > 1) {
          return {
            ok: false,
            problem: 'ambiguous',
            message: `Which person do you mean? ${targetLabels(people).join(', ')}.`,
            options: people,
          };
        }
        return showAction(evidence.target, people[0]);
      }
      const possibilities: {
        evidence: CommandTarget;
        person: CommandTarget;
      }[] = [];
      const lookup = (name: string, acceptedKinds: readonly CommandTarget['kind'][]) => {
        const result = find(name, acceptedKinds);
        if (result.found) return [result.target];
        return result.error.problem === 'ambiguous' ? result.error.options : [];
      };
      for (const index of separators) {
        const evidenceTargets = lookup(words.slice(0, index).join(' '), ['item', 'clue']);
        const people = lookup(words.slice(index + 1).join(' '), ['person']);
        for (const evidence of evidenceTargets) {
          for (const person of people) possibilities.push({ evidence, person });
        }
      }
      const unique = [...new Map(possibilities.map((possibility) => [
        JSON.stringify([possibility.evidence.kind, possibility.evidence.id,
          possibility.person.kind, possibility.person.id]),
        possibility,
      ])).values()];
      if (unique.length === 1) {
        return showAction(unique[0].evidence, unique[0].person);
      }
      if (unique.length > 1) {
        const sameEvidence = unique.every(({ evidence }) =>
          evidence.kind === unique[0].evidence.kind && evidence.id === unique[0].evidence.id);
        const candidates = sameEvidence
          ? unique.map(({ person }) => person)
          : unique.map(({ evidence }) => evidence);
        const options = [...new Map(candidates.map((target) => [
          JSON.stringify([target.kind, target.id]), target,
        ])).values()];
        return {
          ok: false,
          problem: 'ambiguous',
          message: `Which ${sameEvidence ? 'person' : 'evidence'} do you mean? ${targetLabels(options).join(', ')}.`,
          options,
        };
      }
      const index = separators[0];
      const evidence = find(words.slice(0, index).join(' '), ['item', 'clue']);
      if (!evidence.found) return evidence.error;
      const person = find(words.slice(index + 1).join(' '), ['person']);
      return !person.found ? person.error : showAction(evidence.target, person.target);
    }
    case 'use': case 'compare': case 'return': case 'ring': case 'place': case 'put':
    case 'insert': case 'play': case 'load': {
      if (verb === 'compare' && forgiving) {
        for (const index of words.flatMap((word, position) =>
          ['with', 'against'].includes(word) ? [position] : [])) {
          const first = find(words.slice(0, index).join(' '), ['item', 'clue']);
          if (!first.found) {
            if (first.error.problem === 'ambiguous') return first.error;
            continue;
          }
          const second = find(words.slice(index + 1).join(' '), ['item', 'clue']);
          if (!second.found) {
            if (first.target.kind === 'clue') return second.error;
            continue;
          }
          return action({
            kind: 'compare',
            firstId: first.target.id,
            firstKind: first.target.kind === 'item' ? 'item' : 'clue',
            secondId: second.target.id,
            secondKind: second.target.kind === 'item' ? 'item' : 'clue',
          });
        }
      }
      if (verb === 'return' && forgiving && /^to(?: |$)/.test(rest)) {
        const destination = find(rest.replace(/^to(?: |$)/, ''), ['place']);
        return !destination.found ? destination.error : action({
          kind: 'move',
          targetId: destination.target.id,
          targetKind: destination.target.kind,
        });
      }
      if (verb === 'ring') {
        const item = find(rest, ['item']);
        return !item.found ? item.error : action({ kind: 'use', itemId: item.target.id });
      }
      if (verb === 'compare' && !words.some((word) => ['with', 'against'].includes(word))) {
        return error('incomplete', 'Try compare <item> with <name>.');
      }
      const separatorWords = verb === 'use' || verb === 'place' || verb === 'put'
        || verb === 'insert' || verb === 'play' || verb === 'load'
        ? ['on', 'with', 'by', 'at', 'into', 'in']
        : verb === 'compare' ? ['with', 'against'] : ['to'];
      const separators = words.flatMap((word, index) =>
        separatorWords.includes(word) ? [index] : []);
      const candidates = new Map<string, { item: CommandTarget; target?: CommandTarget }>();
      for (const item of preferredTargets(
        matchingTargets(rest, targets, forgiving).filter((target) => target.kind === 'item'),
      )) {
        candidates.set(JSON.stringify([item.kind, item.id]), { item });
      }
      for (const index of separators) {
        const items = preferredTargets(
          matchingTargets(words.slice(0, index).join(' '), targets, forgiving)
            .filter((target) => target.kind === 'item'),
        );
        const matches = preferredTargets(
          matchingTargets(words.slice(index + 1).join(' '), targets, forgiving),
        );
        for (const item of items) {
          for (const target of matches) {
            candidates.set(JSON.stringify([item.kind, item.id, target.kind, target.id]), { item, target });
          }
        }
      }
      // Try every split for near names only when no complete exact action exists.
      if (!candidates.size && forgiving) {
        const possible = (input: string, kinds?: readonly CommandTarget['kind'][]) => {
          const result = find(input, kinds);
          if (result.found) return [result.target];
          return result.error.problem === 'ambiguous' ? result.error.options : [];
        };
        for (const item of possible(rest, ['item'])) {
          candidates.set(JSON.stringify([item.kind, item.id]), { item });
        }
        for (const index of separators) {
          const items = possible(words.slice(0, index).join(' '), ['item']);
          const matches = possible(words.slice(index + 1).join(' '));
          for (const item of items) {
            for (const target of matches) {
              candidates.set(JSON.stringify([item.kind, item.id, target.kind, target.id]), { item, target });
            }
          }
        }
      }
      const parses = [...candidates.values()];
      if (parses.length === 1) {
        const { item, target } = parses[0];
        return action(target
          ? { kind: 'use', itemId: item.id, targetId: target.id, targetKind: target.kind }
          : { kind: 'use', itemId: item.id });
      }
      if (parses.length > 1) {
        const sameItem = parses.every(({ item }) =>
          item.kind === parses[0].item.kind && item.id === parses[0].item.id,
        );
        const sameTarget = parses.every(({ target }) =>
          target?.kind === parses[0].target?.kind && target?.id === parses[0].target?.id,
        );
        const options = [...new Map(parses.map(({ item, target }) => {
          const option = sameItem ? target ?? item : item;
          return [JSON.stringify([option.kind, option.id]), option] as const;
        })).values()];
        const names = targetLabels(options).join(', ');
        const itemLabels = targetLabels(parses.map(({ item }) => item));
        const targetParses = parses.filter(({ target }) => target);
        const parsedTargets = targetParses.map(({ target }) => target!);
        const parsedTargetLabels = targetLabels(parsedTargets);
        const labelsByTarget = new Map(
          parsedTargets.map((target, index) => [
            JSON.stringify([target.kind, target.id]),
            parsedTargetLabels[index],
          ]),
        );
        const descriptions = parses.map(({ target }, index) =>
          `Use "${itemLabels[index]}"${target
            ? ` on "${labelsByTarget.get(JSON.stringify([target.kind, target.id]))}"`
            : ''}`,
        ).join('; ');
        return {
          ok: false, problem: 'ambiguous',
          message: sameTarget || (sameItem && parses.every(({ target }) => target))
            ? `Which one do you mean? ${names}.`
            : `Which action do you mean? ${descriptions}.`,
          options,
        };
      }
      const separator = separators.find((index) =>
        matchingTargets(words.slice(0, index).join(' '), targets, forgiving)
          .some((target) => target.kind === 'item'),
      ) ?? separators[0];
      const itemName = separator === undefined ? rest : words.slice(0, separator).join(' ');
      const item = find(itemName, ['item']);
      if (separator !== undefined && (item.found || matchingTargets(itemName, targets, forgiving)
        .some((target) => target.kind === 'item'))) {
        const target = find(words.slice(separator + 1).join(' '));
        if (!target.found) {
          const collective = words.slice(separator + 1).join(' ').replace(/^the\s+/, '');
          const collectiveCompare = verb === 'compare'
            && /^(?:three |two |several )?(?:records|evidence|clues)$/.test(collective);
          const genericDestination = (verb === 'return' || verb === 'place' || verb === 'put')
            && /^(?:(?:the|its|their|his|her|our|my)\s+)?(?:stand|platform|shelf|table|display|place|position|holder|home)$/
              .test(words.slice(separator + 1).join(' '));
          if ((!forgiving || target.error.problem === 'unknown-target') && (collectiveCompare || genericDestination)) {
            return !item.found ? item.error : action({ kind: 'use', itemId: item.target.id });
          }
          return target.error;
        }
      }
      if (!item.found) {
        return item.error;
      }
      if (separator === undefined) {
        return action({ kind: 'use', itemId: item.target.id });
      }
      const target = find(words.slice(separator + 1).join(' '));
      return !target.found ? target.error : action({
        kind: 'use', itemId: item.target.id, targetId: target.target.id, targetKind: target.target.kind,
      });
    }
    default:
      return error('unknown-command', 'That command is not supported. Type help for commands.');
  }
  const target = find(name, kinds);
  return !target.found ? target.error : action({
    kind, targetId: target.target.id, targetKind: target.target.kind,
  });
}

/**
 * Parse typed input and add one complete deterministic recovery command to failures.
 *
 * @param suggestRecovery - False for internal state simulation that does not render a reply.
 */
export function parseCommand(
  input: string,
  targets: readonly CommandTarget[],
  forgiving = true,
  suggestRecovery = true,
): CommandResult {
  const result = parseCommandWithoutSuggestion(input, targets, forgiving);
  if (!suggestRecovery) return result;
  if (result.ok || result.problem === 'ambiguous') return result;
  if (result.problem === 'unknown-target' && !result.message.includes('Try:')) return result;
  const suggestion = commandSuggestions(input, targets)[0];
  const message = result.message.replace(/\s+Try:[\s\S]*$/, '');
  return {
    ...result,
    message: suggestion ? `${message} Try: ${suggestion}.` : message,
  };
}
