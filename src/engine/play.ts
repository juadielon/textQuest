import type { AdventureWorld, Conditions, Effect, Exit, PuzzleStep } from '../adventure-world';
import type { ConditionalProse, Prose } from '../content/format';
import { itemsForUse, useStepOptions } from '../use-rules';
import { validateWorld } from '../winnability';
import { commandHelp, commandSuggestions, normaliseName, parseCommand } from './commands';
import type { CommandAction, CommandTarget, Direction } from './commands';

/**
 * A player's progress through one world. It is plain data, so it can be
 * compared, stored or rebuilt by replaying the same commands.
 *
 * @remarks
 * ID lists keep world order. Only pass a state to the world it came from.
 */
export interface PlayState {
  /** Where the player is now. */
  readonly placeId: string;
  /** Items the player is carrying. */
  readonly itemsHeld: readonly string[];
  /** Places the player has been to, including the start. */
  readonly placesVisited: readonly string[];
  /** Clues the player has found. */
  readonly cluesRevealed: readonly string[];
  /** Puzzle steps the player has completed. */
  readonly stepsDone: readonly string[];
  /** Locked exits the player has opened. */
  readonly unlockedExits: readonly string[];
  /** Turns that changed progress: moves, takes, successful reads, uses and choices. */
  readonly turns: number;
  /** True once the player has reached the goal or a winning ending. */
  readonly goalReached: boolean;
  /** True when a recoverable failure Ending has stopped this path. */
  readonly failureReached: boolean;
  /** The state before the last undoable world or Conversation action. Null at the start. */
  readonly previous: PlayState | null;
  /** Earlier states kept before irreversible choices, oldest first. */
  readonly recoveryPoints: readonly RecoveryPoint[];
  /** The last of the three progressive hint stages shown at this state. */
  readonly hintStage?: number;
  /** The active Character Conversation and pure topics already selected. */
  readonly conversation?: {
    readonly personId: string;
    readonly topicIdsUsed: readonly string[];
  };
  /** Completed ordinary Conversation topic IDs, grouped by Character. */
  readonly completedTopicIdsByPerson: Readonly<Record<string, readonly string[]>>;
}

/** A state kept before an irreversible choice, with safe words for its control. */
export interface RecoveryPoint {
  /** Stable position in this run's recovery history. */
  readonly id: number;
  /** Player-facing description of the choice that made this point. */
  readonly label: string;
  /** Turns taken before the irreversible choice. */
  readonly turns: number;
  /** The complete play state immediately before the choice. */
  readonly state: PlayState;
}

/** A player-facing name for a place, item, clue or choice, plus other names to accept. */
export interface NamedThing {
  /** The world ID this name belongs to. */
  readonly id: string;
  /** The name shown to the player. */
  readonly name: string;
  /** Other names the player can type. Aliases that clash with a name are ignored. */
  readonly aliases?: readonly string[];
  /** Authored summary Prose to render when the player inspects this thing. */
  readonly description?: Prose | string;
  /** Authored reading Prose for a carried item or discovered Clue. */
  readonly reading?: Prose | string;
  /** False when a visible item is fixed in place and cannot be carried. */
  readonly carryable?: false;
  /** In-world explanation when this target cannot be carried. */
  readonly nonCarryReason?: string;
  /** Clues discovered by inspecting or reading this item. */
  readonly revealClueIds?: readonly string[];
  /** True when this carried item displays the player's discovered Clues. */
  readonly recordsClues?: true;
  /** Visible object this evidence record came from. */
  readonly sourceName?: string;
  /** True when entering the Place must not reveal this Clue. */
  readonly requiresExamination?: boolean;
}

/** A player-facing choice label with optional feedback after selection. */
export interface NamedChoice extends NamedThing {
  /** Authored feedback shown after the choice is made. */
  readonly response?: string;
}

/** Someone the player can talk to while they are at the same place. */
export interface NamedPerson extends NamedThing {
  /** Where the person stays. */
  readonly placeId: string;
  /** Other Places where the person is also present. */
  readonly additionalPlaceIds?: readonly string[];
  /** Authored words the person uses when a Conversation starts. */
  readonly opening?: Prose | string;
  /** Authored account to use when shown other available evidence. */
  readonly evidenceFallback?: string;
  /** Authored conversation topics offered when this person is present. */
  readonly conversations?: readonly NamedConversationTopic[];
  /** Authored replies when the player shows relevant evidence. */
  readonly evidenceResponses?: readonly {
    readonly evidenceKind: 'item' | 'clue';
    readonly evidenceId: string;
    readonly response: string;
  }[];
}

/** A visible scene detail with an authored, location-safe response. */
export interface NamedSceneDetail extends NamedThing {
  /** The Place where this detail can be seen. */
  readonly placeId: string;
  /** The response shown when the player examines the detail. */
  readonly description: string;
  /** A Clue that examination adds to discovered evidence. */
  readonly revealClueId?: string;
  /** Safe response when the player tries to read a non-document detail. */
  readonly readPrompt?: string;
}

/** A conversation topic and all authored words that select it. */
export interface NamedConversationTopic {
  /** Stable authored topic identity. */
  readonly id: string;
  /** Player-facing topic question. */
  readonly label: string;
  /** Other player-visible wording for the same topic. */
  readonly aliases?: readonly string[];
  /** Authored reply to the topic. */
  readonly response?: Prose | string;
  /** Later topic replies selected by deterministic Story conditions. */
  readonly responseVariants?: readonly ConditionalProse[];
  /** The mutually exclusive world step selected by this topic. */
  readonly choiceStepId?: string;
}

/**
 * Content-pack names for a world. Things missing from a list fall back to
 * names built from their IDs. Exits have no authored names, so they are
 * named after where they lead once the player knows that place.
 */
export interface WorldNames {
  readonly places: readonly NamedThing[];
  readonly items: readonly NamedThing[];
  readonly clues: readonly NamedThing[];
  readonly people: readonly NamedPerson[];
  /** Examinable details that are visible only at their authored Place. */
  readonly details?: readonly NamedSceneDetail[];
  /** Renders inspectable Prose with the player's current discovery state. */
  readonly renderProse?: (prose: Prose | string, state: PlayState) => string;
}

/**
 * A world ready to play. Without `names`, place and item names come from IDs.
 * Names only change what the player sees and types, never the rules.
 */
export interface PlayWorld extends AdventureWorld {
  readonly names?: WorldNames;
  /** Spoiler-free choice labels keyed by step ID. Missing labels use neutral numbers. */
  readonly choiceNames?: readonly NamedChoice[];
  /** Story facts used to report case progress and case-first hints. */
  readonly storyFacts?: readonly PlayStoryFact[];
  /** Clues already announced in this play session, including before an undo. */
  readonly previouslySeenClues?: ReadonlySet<string>;
  /** Entity IDs whose authored names are public in the Story purpose or Objective. */
  readonly publicEntityIds?: readonly string[];
}

/** One safe, player-facing Story fact established by a completed step. */
export interface PlayStoryFact {
  readonly id: string;
  /** Spoiler-safe question that names the unresolved player-facing requirement. */
  readonly question?: string;
  readonly claim: string;
  readonly sourceStepId: string;
  /** Other completed steps that establish the same fact. */
  readonly alternateStepIds?: readonly string[];
}

/** The new state after an action, and what to tell the player. */
export interface PlayTurn {
  /** The new state. It is the same object as the input when nothing changed. */
  readonly state: PlayState;
  /** A short Australian English response. */
  readonly message: string;
  /** False when a parsed typed command was refused rather than accepted for history. */
  readonly accepted?: boolean;
  /** The Character opening to show before a directly selected Conversation topic. */
  readonly conversationOpening?: string;
}

interface Progress {
  placeId: string;
  itemsHeld: Set<string>;
  placesVisited: Set<string>;
  cluesRevealed: Set<string>;
  stepsDone: Set<string>;
  unlockedExits: Set<string>;
}

// World IDs are only unique within their own kind, so targets always carry both.
interface Target {
  readonly kind: CommandTarget['kind'];
  readonly id: string;
}

const idName = (id: string) => id.replace(/[-_]+/g, ' ').trim() || id;

// A physical Item exposes Clues whose authored source name or alias matches it.
function itemRecordIds(world: PlayWorld, itemId: string): readonly string[] {
  const item = world.items.find(({ id }) => id === itemId);
  if (!item) return [];
  const namedItem = world.names?.items.find(({ id }) => id === itemId);
  const itemName = namedItem?.name ?? idName(itemId);
  return [
    ...item.revealClueIds ?? [],
    ...world.clues.flatMap((clue) => {
      const namedClue = world.names?.clues.find(({ id }) => id === clue.id);
      const clueName = namedClue?.name ?? idName(clue.id);
      const clueNames = [clueName, ...namedClue?.aliases ?? []];
      return clueNames.some((name) =>
        normaliseName(itemName) === normaliseName(name)) ? [clue.id] : [];
    }),
  ].filter((id, index, ids) => ids.indexOf(id) === index);
}

function conversationChoiceStepIds(world: PlayWorld): ReadonlySet<string> {
  return new Set(world.names?.people.flatMap(({ conversations = [] }) =>
    conversations.flatMap(({ choiceStepId }) => choiceStepId ? [choiceStepId] : [])) ?? []);
}

function baseTargets(world: PlayWorld): CommandTarget[] {
  const { names } = world;
  if (!names) {
    return (['place', 'exit', 'item', 'clue'] as const).flatMap((kind) =>
      world[`${kind}s`].map(({ id }): CommandTarget => ({ id, kind, name: idName(id) })));
  }
  const target = (kind: CommandTarget['kind'], id: string, found?: NamedThing): CommandTarget => {
    const item = kind === 'item' ? world.items.find((entry) => entry.id === id) : undefined;
    const revealClueIds = item
      ? itemRecordIds(world, id)
      : found?.revealClueIds;
    return {
      id, kind, name: found?.name ?? idName(id),
      ...found?.aliases?.length ? { aliases: found.aliases } : {},
      ...found?.description ? { description: found.description } : {},
      ...found?.reading ? { reading: found.reading } : {},
      ...(found?.carryable === false || item?.carryable === false
        ? { carryable: false as const } : {}),
      ...found?.nonCarryReason ? { nonCarryReason: found.nonCarryReason } : {},
      ...revealClueIds?.length ? { revealClueIds } : {},
      ...(found?.recordsClues || item?.recordsClues ? { recordsClues: true as const } : {}),
      ...found?.sourceName ? { sourceName: found.sourceName } : {},
    };
  };
  const placeIds = new Set(world.places.map(({ id }) => id));
  const physicalNames = new Set((names.details ?? []).map(({ name }) =>
    normaliseTargetName(name)));
  const sourceRecordIds = new Set(world.items.flatMap(({ id }) => {
    const item = names.items.find((entry) => entry.id === id);
    return itemRecordIds(world, id).filter((clueId) => {
      const clue = names.clues.find((entry) => entry.id === clueId);
      return normaliseName(item?.name ?? idName(id))
        === normaliseName(clue?.name ?? idName(clueId));
    });
  }));
  return [
    ...(['place', 'item', 'clue'] as const).flatMap((kind) =>
      world[`${kind}s`].flatMap(({ id }) => {
        const found = names[`${kind}s`].find((entry) => entry.id === id);
        if (kind === 'clue' && sourceRecordIds.has(id)) return [];
        return kind === 'clue' && found && physicalNames.has(normaliseTargetName(found.name))
          ? [] : [target(kind, id, found)];
      })),
    ...names.people.filter(({ placeId }) => placeIds.has(placeId))
      .map((person) => target('person', person.id, person)),
    ...(names.details ?? []).filter(({ placeId }) => placeIds.has(placeId))
      .map((detail) => target('object', detail.id, detail)),
  ];
}

const normaliseTargetName = (name: string) => normaliseName(name.replace(/[\s.!?]+$/, ''));

// Drop aliases that repeat any name, or that the parser would read as a direction or article.
function usableAliases(targets: readonly CommandTarget[]): CommandTarget[] {
  const names = new Set(targets.map(({ name }) => normaliseTargetName(name)));
  return targets.map((target) => {
    const aliases = [...new Set(target.aliases ?? [])].filter((alias) => {
      if (names.has(normaliseTargetName(alias))) return false;
      const result = parseCommand(`go ${alias}`, [{ id: target.id, kind: 'place', name: alias }], false);
      return result.ok && 'targetId' in result.action;
    });
    const content = { ...target };
    if (aliases.length) content.aliases = aliases;
    else delete content.aliases;
    return content;
  });
}

// Naming parses every target, which is slow, so each world's names are kept.
// Play never changes a world, so the names stay correct.
const namesByWorld = new WeakMap<PlayWorld, readonly CommandTarget[]>();

// Keep names stable as targets are discovered, including parser normalisation.
function namedTargets(world: PlayWorld): readonly CommandTarget[] {
  const cached = namesByWorld.get(world);
  if (cached) return cached;
  const targets = nameTargets(world);
  const named = stableUseTargets(world, targets);
  namesByWorld.set(world, named);
  return named;
}

function nameTargets(world: PlayWorld): CommandTarget[] {
  const targets = usableAliases(baseTargets(world));
  const original = [...targets];
  const reachable = (target: CommandTarget, list: readonly CommandTarget[]) => {
    const verbs = target.kind === 'item' ? ['examine', 'use']
      : target.kind === 'place' || target.kind === 'exit' ? ['examine', 'go'] : ['examine'];
    return verbs.every((verb) => {
      const result = parseCommand(`${verb} ${target.name}`, list, false);
      if (!result.ok) return false;
      if (result.action.kind === 'use') {
        return result.action.itemId === target.id && !('targetId' in result.action);
      }
      return 'targetId' in result.action && result.action.targetId === target.id
        && result.action.targetKind === target.kind;
    });
  };
  // A later rename can change how an earlier item's use command is parsed.
  while (true) {
    const index = targets.findIndex((target) => !reachable(target, targets));
    if (index < 0) return targets;
    const target = original[index];
    let attempt = 0;
    while (true) {
      const label = target.kind === 'item' ? 'physical evidence'
        : target.kind === 'clue' ? 'record' : target.kind;
      const firstSuffix = target.kind === 'item' || target.kind === 'clue'
        ? label : `${label} ${index + 1}`;
      const name = attempt === 0 ? `${target.name} (${firstSuffix})`
        : `${label} ${index + 1}${attempt > 1 ? ` ${attempt - 1}` : ''}`;
      const named = { ...target, name, aliases: [target.name, ...target.aliases ?? []] };
      const candidate = parseCommand(`examine ${name}`, targets, false);
      const withCandidate = targets.map((entry, position) => position === index ? named : entry);
      if (!candidate.ok && candidate.problem === 'unknown-target'
        && reachable(named, withCandidate)) {
        targets[index] = named;
        break;
      }
      attempt++;
    }
  }
}

// Choose item-use fallbacks for the whole world without displaying hidden names.
function stableUseTargets(world: PlayWorld, targets: readonly CommandTarget[]): CommandTarget[] {
  const labels = targets.flatMap(({ name, aliases }) =>
    [name, ...aliases ?? []].map(normaliseTargetName));
  const itemLabels = targets.filter(({ kind }) => kind === 'item')
    .flatMap(({ name, aliases }) => [name, ...aliases ?? []].map(normaliseTargetName));
  const itemNames = new Set(itemLabels);
  const numbers = new Map(world.items.map(({ id }, index) => [id, index + 1]));
  return targets.map((target) => {
    if (target.kind !== 'item') return target;
    const name = normaliseTargetName(target.name);
    const words = target.name.toLowerCase().trim().split(/\s+/);
    const ambiguous = /[.!?]\s*$/.test(target.name)
      || words.some((word, index) => word === 'on'
        && itemNames.has(normaliseName(words.slice(0, index).join(' '))))
      || itemLabels.some((label) => label === `${name} on` || label.startsWith(`${name} on `));
    if (!ambiguous) return target;
    const number = numbers.get(target.id)!;
    let attempt = 0;
    let fallback: string;
    do {
      fallback = `physical evidence ${number}${attempt ? ` ${attempt}` : ''}`;
      attempt++;
    } while (labels.some((label) => label.includes(fallback)));
    labels.push(fallback);
    return { ...target, name: fallback, aliases: [target.name, ...target.aliases ?? []] };
  });
}

function nameOf(world: PlayWorld, kind: Target['kind'], id: string): string {
  return namedTargets(world).find((target) => target.kind === kind && target.id === id)?.name
    ?? id;
}

// Pack names are in sentence case and may already start with "The", as in
// "The river guest". Mid-sentence they read as "the river guest". Acronyms
// and ID names keep their capitals.
const withThe = (name: string, packName = false) => {
  const bare = name.replace(/^the\s+/i, '');
  if (!packName) return `the ${bare}`;
  if (/^[\p{Lu}][\p{L}\p{N}’'-]*['’]s\b/u.test(bare)) return bare;
  if (bare.split(/\s+/).every((word) => /^[\p{Lu}][\p{L}\p{N}’'-]*$/u.test(word))) {
    return `the ${bare}`;
  }
  return `the ${bare.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase())}`;
};

const the = (world: PlayWorld, kind: Target['kind'], id: string) =>
  withThe(nameOf(world, kind, id), Boolean(world.names));

function listOf(names: readonly string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const peopleHere = (world: PlayWorld, progress: Progress) => world.names
  ? namedTargets(world).filter(({ kind, id }) => kind === 'person'
    && world.names!.people.some((person) => person.id === id
      && (person.placeId === progress.placeId
        || person.additionalPlaceIds?.includes(progress.placeId))))
    .map(({ id }) => id)
  : [];

// Pack worlds name exits after where they lead, but only once the player knows that place.
function rawExitName(world: PlayWorld, progress: Progress, exit: Exit): string {
  const base = (entry: Exit) => isOpen(progress, entry) || progress.placesVisited.has(entry.toPlaceId)
    ? `way to ${the(world, 'place', entry.toPlaceId)}`
    : 'locked way';
  const same = exitsFrom(world, exit.fromPlaceId).filter((entry) => base(entry) === base(exit));
  return same.length < 2 ? base(exit) : `${base(exit)} ${same.indexOf(exit) + 1}`;
}

function disambiguateExitTargets(targets: readonly CommandTarget[], protectItems = false): CommandTarget[] {
  const result = targets.map((target) => target.kind === 'item'
    ? target
    : usableAliases([target])[0]);
  const choiceAliases = new Map(targets.filter(({ kind }) => kind === 'choice')
    .map(({ id, aliases }) => [id, aliases] as const));
  const reachable = (target: CommandTarget, list: readonly CommandTarget[]) => {
    const verbs = target.kind === 'item'
      ? ['examine', ...(target.carryable === false ? [] : ['take']), 'use']
      : target.kind === 'place' || target.kind === 'exit' ? ['examine', 'go']
        : target.kind === 'person' ? ['examine', 'talk to']
          : target.kind === 'choice' ? ['examine', 'choose'] : ['examine'];
    return verbs.every((verb) => {
      const parsed = parseCommand(`${verb} ${target.name}`, list, false);
      if (!parsed.ok) return false;
      if (parsed.action.kind === 'use') {
        return parsed.action.itemId === target.id && !('targetId' in parsed.action);
      }
      return 'targetId' in parsed.action && parsed.action.targetId === target.id
        && parsed.action.targetKind === target.kind;
    });
  };
  while (true) {
    let index = protectItems
      ? result.findIndex((target) => target.kind !== 'item' && !reachable(target, result))
      : -1;
    if (index < 0) index = result.findIndex((target) => !reachable(target, result));
    if (index < 0) {
      return usableAliases(result.map((target) => target.kind === 'choice'
        ? { ...target, aliases: choiceAliases.get(target.id) } : target));
    }
    const target = result[index];
    for (let attempt = 0; ; attempt++) {
      const name = attempt === 0 ? `${target.name} (${target.kind} ${index + 1})`
        : `${target.kind} ${index + 1}${attempt > 1 ? ` ${attempt - 1}` : ''}`;
      const renamed = { ...target, name, aliases: [] };
      const candidate = parseCommand(`examine ${name}`, result, false);
      const withCandidate = result.map((entry, position) => position === index ? renamed : entry);
      if (!candidate.ok && candidate.problem === 'unknown-target'
        && reachable(renamed, withCandidate)) {
        result[index] = renamed;
        break;
      }
    }
  }
}

// Only show names the player can currently discover.
function stateTargets(world: PlayWorld, progress: Progress): CommandTarget[] {
  const exits = exitsFrom(world, progress.placeId);
  const places = new Set([progress.placeId, ...progress.placesVisited,
    ...exits.filter((exit) => isOpen(progress, exit)).map((exit) => exit.toPlaceId)]);
  const names = namedTargets(world);
  const target = (kind: Target['kind']) => (id: string): CommandTarget => {
    const found = names.find((entry) => entry.kind === kind && entry.id === id);
    const local = kind === 'item' && itemsHere(world, progress).includes(id)
      || kind === 'person' && peopleHere(world, progress).includes(id)
      || kind === 'clue' && world.clues.some((clue) =>
        clue.id === id && clue.placeId === progress.placeId);
    if (found) {
      if (!local) return found;
      return Object.defineProperty({ ...found }, 'local', {
        value: true,
        enumerable: false,
      }) as CommandTarget;
    }
    const authored = kind === 'clue'
      ? world.names?.clues.find((entry) => entry.id === id)
      : undefined;
    if (!authored) throw new RangeError(`The world has no ${kind} name for "${id}".`);
    const authoredTarget = {
      id, kind, name: authored.name,
      ...authored.aliases?.length ? { aliases: authored.aliases } : {},
      ...authored.description ? { description: authored.description } : {},
      ...authored.reading ? { reading: authored.reading } : {},
      ...authored.recordsClues ? { recordsClues: true as const } : {},
      ...authored.sourceName ? { sourceName: authored.sourceName } : {},
      ...(kind === 'clue'
        ? (() => {
          const reason = world.names?.details?.find((entry) =>
            entry.placeId === progress.placeId
            && entry.revealClueId === id
            && entry.nonCarryReason)?.nonCarryReason;
          return reason ? { nonCarryReason: reason } : {};
        })()
        : {}),
    };
    return local
      ? Object.defineProperty(authoredTarget, 'local', {
        value: true,
        enumerable: false,
      }) as CommandTarget
      : authoredTarget;
  };
  const conversationChoices = conversationChoiceStepIds(world);
  const choices = choicesHere(world, progress)
    .filter(({ step }) => !conversationChoices.has(step.id))
    .map(({ id, step }): CommandTarget => {
      const label = world.choiceNames?.find((entry) => entry.id === step.id);
      return {
        id, kind: 'choice', name: label?.name ?? idName(id),
        ...label?.aliases?.length ? { aliases: label.aliases } : {},
      };
    });
  const candidates = [
    ...inWorldOrder(world.places, places).map(target('place')),
    ...world.names
      ? exits.map((exit): CommandTarget => ({ id: exit.id, kind: 'exit', name: rawExitName(world, progress, exit) }))
      : exits.map(({ id }) => id).map(target('exit')),
    ...inWorldOrder(world.items, new Set([...progress.itemsHeld, ...itemsHere(world, progress)]))
      .map(target('item')),
    ...inWorldOrder(world.clues, new Set([
      ...progress.cluesRevealed,
      ...world.clues.filter((clue) =>
        clue.placeId === progress.placeId
        && !progress.cluesRevealed.has(clue.id)
        && !world.items.some((item) =>
          itemRecordIds(world, item.id).includes(clue.id))
        && !(world.names?.details ?? []).some(({ placeId, revealClueId }) =>
          placeId === progress.placeId && revealClueId === clue.id)
      ).map(({ id }) => id),
    ])).map(target('clue')),
    ...peopleHere(world, progress).map(target('person')),
    ...(world.names?.details ?? []).filter(({ placeId }) =>
      placeId === progress.placeId)
      .map((detail) => target('object')(detail.id)),
    ...choices,
  ];
  const hereItems = new Set(itemsHere(world, progress));
  const availableItemRecords = new Set(candidates
    .filter((candidate) => {
      if (candidate.kind !== 'item') return false;
      return world.items.find(({ id }) => id === candidate.id)?.carryable !== false;
    })
    .flatMap(({ id }) => itemRecordIds(world, id)));
  const physicalNames = new Set([
    ...(world.names?.details ?? []).filter(({ placeId }) =>
      placeId === progress.placeId).map(({ name }) => normaliseTargetName(name)),
    ...candidates.filter((candidate) => candidate.kind === 'item'
      && (progress.itemsHeld.has(candidate.id) || hereItems.has(candidate.id)))
      .flatMap(({ name, aliases = [] }) =>
        [name, ...aliases].map(normaliseTargetName)),
  ]);
  const targets = candidates.filter((candidate) => {
    const clueName = world.names?.clues.find(({ id }) => id === candidate.id)?.name
      ?? candidate.name;
    if (candidate.kind === 'clue' && availableItemRecords.has(candidate.id)) return false;
    if (candidate.kind === 'clue' && physicalNames.has(normaliseTargetName(clueName))) {
      const detail = (world.names?.details ?? []).find(({ placeId, name, revealClueId }) =>
        placeId === progress.placeId && revealClueId === candidate.id
        && normaliseTargetName(name) === normaliseTargetName(clueName));
      return !detail || progress.cluesRevealed.has(candidate.id);
    }
    if (candidate.kind === 'object') {
      const detail = world.names?.details?.find(({ id }) => id === candidate.id);
      if (detail?.revealClueId && progress.cluesRevealed.has(detail.revealClueId)) return false;
    }
    return true;
  });
  const resolved = world.names || choices.length
    ? disambiguateExitTargets(targets, true) : targets;
  return resolved.map((entry) => {
    const local = entry.kind === 'item' && itemsHere(world, progress).includes(entry.id)
      || entry.kind === 'person' && peopleHere(world, progress).includes(entry.id)
      || entry.kind === 'clue' && world.clues.some((clue) =>
        clue.id === entry.id && clue.placeId === progress.placeId)
      || entry.kind === 'object';
    return local
      ? Object.defineProperty(entry, 'local', {
        value: true,
        enumerable: false,
      }) as CommandTarget
      : entry;
  });
}

function stateNameOf(
  world: PlayWorld, progress: Progress, kind: Target['kind'], id: string,
  targets: readonly CommandTarget[] = stateTargets(world, progress),
): string {
  const stateTarget = targets.find((target) => target.kind === kind && target.id === id);
  if (stateTarget) return stateTarget.name;
  if (kind === 'clue') {
    // Physical sources replace their same-named Clue in the target list.
    const source = world.items.find((item) => itemRecordIds(world, item.id).includes(id));
    if (source) return nameOf(world, 'item', source.id);
  }
  return nameOf(world, kind, id);
}

function stateThe(
  world: PlayWorld, progress: Progress, kind: Target['kind'], id: string,
  targets: readonly CommandTarget[] = stateTargets(world, progress),
): string {
  return withThe(stateNameOf(world, progress, kind, id, targets), Boolean(world.names));
}

function stateListNames(
  world: PlayWorld, progress: Progress, kind: Target['kind'], ids: readonly string[],
): string {
  const targets = stateTargets(world, progress);
  return listOf(ids.map((id) => stateThe(world, progress, kind, id, targets)));
}

function stateClueNames(
  world: PlayWorld, progress: Progress, ids: readonly string[],
  targets: readonly CommandTarget[],
): string {
  return listOf(ids.map((id) =>
    withThe(stateNameOf(world, progress, 'clue', id, targets), Boolean(world.names))));
}

function describeNewClues(
  world: PlayWorld, progress: Progress, ids: readonly string[],
  targets: readonly CommandTarget[] = stateTargets(world, progress),
): string {
  const fresh = ids.filter((id) => !world.previouslySeenClues?.has(id));
  const repeated = ids.filter((id) => world.previouslySeenClues?.has(id));
  const messages: string[] = [];
  if (fresh.length) {
    messages.push(`You note ${stateClueNames(world, progress, fresh, targets)} as evidence.`);
  }
  if (repeated.length) {
    messages.push(`${capitalise(stateClueNames(world, progress, repeated, targets))} ${
      repeated.length === 1 ? 'is' : 'are'
    } already in your notes.`);
  }
  return messages.join(' ');
}

function exitName(
  world: PlayWorld, progress: Progress, exit: Exit, targets?: readonly CommandTarget[],
): string {
  return (targets ?? stateTargets(world, progress)).find(({ kind, id }) => kind === 'exit' && id === exit.id)?.name
    ?? (world.names ? rawExitName(world, progress, exit) : nameOf(world, 'exit', exit.id));
}

function meets(world: PlayWorld, progress: Progress, conditions: Conditions): boolean {
  const choicesMade = conditions.choicesMade?.length
    ? new Set(world.solution.steps.flatMap(({ id, choiceId }) =>
      progress.stepsDone.has(id) && choiceId !== undefined ? [choiceId] : []))
    : undefined;
  return (conditions.itemsHeld ?? []).every((id) => progress.itemsHeld.has(id))
    && (conditions.placesVisited ?? []).every((id) => progress.placesVisited.has(id))
    && (conditions.stepsDone ?? []).every((id) => progress.stepsDone.has(id))
    && (conditions.oneOfStepsDone ?? []).every((group) =>
      group.some((id) => progress.stepsDone.has(id)))
    && (conditions.cluesRevealed ?? []).every((id) => progress.cluesRevealed.has(id))
    && (conditions.choicesMade ?? []).every((id) => choicesMade?.has(id));
}

function endingIdFor(
  world: PlayWorld,
  progress: Progress,
  effect: Extract<Effect, { readonly kind: 'end-adventure' }>,
): string {
  return effect.conditions && !meets(world, progress, effect.conditions)
    ? effect.otherwiseEndingId!
    : effect.endingId;
}

const needsItems = (step: PuzzleStep) => (step.conditions.itemsHeld ?? []).length > 0;

function progressFrom(state: PlayState): Progress {
  return {
    placeId: state.placeId,
    itemsHeld: new Set(state.itemsHeld),
    placesVisited: new Set(state.placesVisited),
    cluesRevealed: new Set(state.cluesRevealed),
    stepsDone: new Set(state.stepsDone),
    unlockedExits: new Set(state.unlockedExits),
  };
}

function inWorldOrder(entries: readonly { readonly id: string }[], ids: Set<string>): string[] {
  return entries.filter(({ id }) => ids.has(id)).map(({ id }) => id);
}

// World order keeps states identical however the player got there.
function stateFrom(world: PlayWorld, progress: Progress, state?: PlayState) {
  return {
    placeId: progress.placeId,
    itemsHeld: inWorldOrder(world.items, progress.itemsHeld),
    placesVisited: inWorldOrder(world.places, progress.placesVisited),
    cluesRevealed: inWorldOrder(world.clues, progress.cluesRevealed),
    stepsDone: inWorldOrder(world.solution.steps, progress.stepsDone),
    unlockedExits: inWorldOrder(world.exits, progress.unlockedExits),
    completedTopicIdsByPerson: state?.completedTopicIdsByPerson ?? {},
  };
}

function goalMet(world: PlayWorld, progress: Progress): boolean {
  const goal = world.solution.goal;
  return progress.placeId === goal.placeId && meets(world, progress, goal.conditions);
}

// Narrated discoveries are immediate; physical records wait for an explicit read.
function arrive(world: PlayWorld, progress: Progress, placeId: string): string[] {
  progress.placeId = placeId;
  progress.placesVisited.add(placeId);
  const found = world.clues.filter((clue) => clue.placeId === placeId
    && !progress.cluesRevealed.has(clue.id)
    && clue.requiresExamination !== true)
    .map(({ id }) => id);
  for (const id of found) progress.cluesRevealed.add(id);
  return found;
}

function describeEffect(
  world: PlayWorld, progress: Progress, effect: Effect, targets?: readonly CommandTarget[],
  hideRemoteName = false,
): string[] {
  switch (effect.kind) {
    case 'unlock-exit': {
      const exit = world.exits.find(({ id }) => id === effect.exitId)!;
      if (exit.fromPlaceId !== progress.placeId
        && (hideRemoteName || (world.names && !progress.placesVisited.has(exit.toPlaceId)))) {
        return ['A way is now open.'];
      }
      return [`${capitalise(withThe(exitName(world, progress, exit, targets)))} is now open.`];
    }
    case 'give-item':
      return [`You now have ${stateThe(world, progress, 'item', effect.itemId, targets)}.`];
    case 'reveal-clue':
      return [describeNewClues(
        world, progress, [effect.clueId], targets ?? stateTargets(world, progress),
      )];
    case 'end-adventure':
      return [];
  }
}

function completeStep(
  world: PlayWorld,
  progress: Progress,
  step: PuzzleStep,
  includeMessages = true,
  hideRemoteName = false,
): string[] {
  progress.stepsDone.add(step.id);
  const messages: string[] = [];
  for (const effect of step.effects) {
    const wasRevealed = effect.kind === 'reveal-clue'
      && progress.cluesRevealed.has(effect.clueId);
    switch (effect.kind) {
      case 'unlock-exit':
        progress.unlockedExits.add(effect.exitId);
        break;
      case 'give-item':
        progress.itemsHeld.add(effect.itemId);
        break;
      case 'reveal-clue':
        progress.cluesRevealed.add(effect.clueId);
        break;
      case 'end-adventure':
        break;
    }
    if (includeMessages && !wasRevealed) {
      messages.push(...describeEffect(world, progress, effect, undefined, hideRemoteName));
    }
  }
  return messages;
}

// Decisions: choices and steps that end the adventure. The player
// makes them with choose, so they never happen by themselves or through use.
const isDecision = (step: PuzzleStep) => step.choiceId !== undefined
  || step.effects.some(({ kind }) => kind === 'end-adventure');

function stepsReadyHere(world: PlayWorld, progress: Progress): PuzzleStep[] {
  const closedChoices = new Set<string>();
  for (const step of world.solution.steps) {
    if (progress.stepsDone.has(step.id) && step.choiceId !== undefined) closedChoices.add(step.choiceId);
  }
  return world.solution.steps.filter((step) => step.placeId === progress.placeId
    && !progress.stepsDone.has(step.id) && meets(world, progress, step.conditions)
    && (step.choiceId === undefined || !closedChoices.has(step.choiceId))
    && !(world.solution.goal.conditions.oneOfStepsDone ?? []).some((group) =>
      group.includes(step.id)
      && group.some((id) => id !== step.id && progress.stepsDone.has(id))));
}

const actionsReadyHere = (world: PlayWorld, progress: Progress) =>
  world.solution.steps.filter((step) => step.placeId === progress.placeId
    && !progress.stepsDone.has(step.id) && !isDecision(step) && meets(world, progress, step.conditions)
    && !(world.solution.goal.conditions.oneOfStepsDone ?? []).some((group) =>
      group.includes(step.id)
      && group.some((id) => id !== step.id && progress.stepsDone.has(id))));

// Only winning endings can be played until checkpoint recovery exists.
function winningEndingReached(world: PlayWorld, progress: Progress): boolean {
  const wins = new Set((world.solution.endings ?? [])
    .filter(({ outcome }) => outcome === 'win').map(({ id }) => id));
  return world.solution.steps.some((step) => progress.stepsDone.has(step.id)
    && step.effects.some((effect) => effect.kind === 'end-adventure'
      && wins.has(endingIdFor(world, progress, effect))));
}

function failureEndingReached(world: PlayWorld, progress: Progress): boolean {
  const failures = new Set((world.solution.endings ?? [])
    .filter(({ outcome }) => outcome === 'failure').map(({ id }) => id));
  return world.solution.steps.some((step) => progress.stepsDone.has(step.id)
    && step.effects.some((effect) => effect.kind === 'end-adventure'
      && failures.has(endingIdFor(world, progress, effect))));
}

function choicesHere(world: PlayWorld, progress: Progress): { id: string; step: PuzzleStep }[] {
  if (goalMet(world, progress) || winningEndingReached(world, progress)) return [];
  const ready = new Set(stepsReadyHere(world, progress));
  return world.solution.steps.filter((step) =>
    isDecision(step)).flatMap((step, index) =>
    ready.has(step) ? [{ id: `choice-${index + 1}`, step }] : []);
}

// Steps that need no item happen by themselves once their conditions hold.
// Steps that need items wait for the player to use one of those items.
function settle(world: PlayWorld, progress: Progress, includeMessages = true): string[] {
  const messages: string[] = [];
  const completed: { readonly step: PuzzleStep; readonly newClues: ReadonlySet<string> }[] = [];
  const automatic = world.solution.steps.filter((step) => step.placeId === progress.placeId
    && !isDecision(step) && !needsItems(step));
  for (let step = automatic.find((entry) => !progress.stepsDone.has(entry.id)
    && meets(world, progress, entry.conditions)); step;
    step = automatic.find((entry) => !progress.stepsDone.has(entry.id)
      && meets(world, progress, entry.conditions))) {
    // A later automatic step can repeat an earlier clue effect, so keep this step's real reveals.
    const knownClues = new Set(progress.cluesRevealed);
    completeStep(world, progress, step, false);
    if (includeMessages) {
      completed.push({
        step,
        newClues: new Set(step.effects.flatMap((effect) =>
          effect.kind === 'reveal-clue' && !knownClues.has(effect.clueId)
            ? [effect.clueId] : [])),
      });
    }
  }
  if (completed.length) {
    const targets = stateTargets(world, progress);
    for (const { step, newClues } of completed) {
      const describedClues = new Set<string>();
      const effects = step.effects.flatMap((effect) => {
        if (effect.kind === 'reveal-clue') {
          if (!newClues.has(effect.clueId) || describedClues.has(effect.clueId)) return [];
          describedClues.add(effect.clueId);
        }
        return describeEffect(world, progress, effect, targets);
      });
      messages.push(...effects);
    }
  }
  return messages;
}

const isOpen = (progress: Progress, exit: Exit) => !exit.locked || progress.unlockedExits.has(exit.id);

const exitsFrom = (world: PlayWorld, placeId: string) =>
  world.exits.filter((exit) => exit.fromPlaceId === placeId);

const itemsHere = (world: PlayWorld, progress: Progress) => world.items
  .filter((item) => item.placeId === progress.placeId && !progress.itemsHeld.has(item.id))
  .map(({ id }) => id);

function validatePlayWorld(world: PlayWorld): void {
  validateWorld(world);
}

/**
 * Starts a new play of a world at its starting place. Clues there are found
 * and any steps that need no items happen straight away. The world is not changed.
 *
 * @throws RangeError when the world is invalid, as `checkWinnability` reports.
 */
export function startPlay(world: PlayWorld): PlayState {
  validatePlayWorld(world);
  const progress: Progress = {
    placeId: world.startPlaceId, itemsHeld: new Set(), placesVisited: new Set(),
    cluesRevealed: new Set(), stepsDone: new Set(), unlockedExits: new Set(),
  };
  arrive(world, progress, world.startPlaceId);
  settle(world, progress, false);
  return {
    ...stateFrom(world, progress), turns: 0, goalReached: goalMet(world, progress),
    failureReached: false, previous: null, recoveryPoints: [],
  };
}

/**
 * Lists the things the player has discovered, ready to pass to `parseCommand`.
 * Puzzle steps, the goal, unvisited places out of sight, items elsewhere and
 * unfound clues never appear. Choices appear only while the
 * player is at their place, their conditions hold and the choice is still
 * open. Finished adventures have no available choices.
 * Authored scene details appear only at their Place.
 *
 * @remarks
 * Targets use IDs with their kind, because IDs are only unique within their
 * own kind. Choices use stable neutral IDs, not puzzle step IDs. Names come
 * from `world.names` when given, otherwise from IDs. Choice labels come from
 * `world.choiceNames` or neutral numbers, never from solution IDs. People
 * appear only while the player is at their place. Pack worlds
 * call an exit "locked way" until the player knows where it leads. Names
 * that collide, cannot be parsed, or make an item-on-exit command ambiguous
 * get a neutral numbered name where needed. Some original names and aliases
 * may be ignored or ambiguous. Item names stay usable as choices
 * appear or the player moves. Neutral item-use fallback numbers follow world
 * item order, not inventory or discovered target order.
 */
export function discoveredTargets(world: PlayWorld, state: PlayState): CommandTarget[] {
  const progress = progressFrom(state);
  return stateTargets(world, progress);
}

function describePlace(
  world: PlayWorld, progress: Progress, newClues: readonly string[] = [],
): string {
  const targets = stateTargets(world, progress);
  const parts = [`You are at ${stateThe(world, progress, 'place', progress.placeId, targets)}.`];
  const people = peopleHere(world, progress).map((id) =>
    stateNameOf(world, progress, 'person', id, targets).replace(/^The\s/, 'the '));
  if (people.length) parts.push(`${capitalise(listOf(people))} ${people.length > 1 ? 'are' : 'is'} here.`);
  const items = itemsHere(world, progress);
  if (items.length) {
    const labels = items.map((id) => {
      const sourceName = stateNameOf(world, progress, 'item', id, targets);
      return itemRecordIds(world, id).length
        ? `the ${sourceName.replace(/^the\s+/i, '')}`
        : stateThe(world, progress, 'item', id, targets);
    });
    parts.push(`You can see ${listOf(labels)}.`);
  }
  const details = (world.names?.details ?? []).filter(({ placeId, revealClueId }) =>
    placeId === progress.placeId && (!revealClueId
      || !progress.cluesRevealed.has(revealClueId)))
    .map(({ name }) => name);
  const records = world.clues.filter(({ id, placeId }) =>
    placeId === progress.placeId
      && !progress.cluesRevealed.has(id)
      && !world.items.some((item) => itemRecordIds(world, item.id).includes(id))
      && !(world.names?.details ?? []).some((detail) =>
        detail.placeId === progress.placeId && detail.revealClueId === id))
    .map(({ id }) => stateNameOf(world, progress, 'clue', id, targets));
  const visibleDetails = [...details, ...records];
  if (visibleDetails.length) {
    parts.push(`Nearby details include ${listOf(visibleDetails)}.`);
  }
  if (newClues.length) {
    parts.push(describeNewClues(world, progress, newClues, targets));
  }
  const choices = targets.filter(({ kind }) => kind === 'choice');
  if (choices.length) {
    parts.push(`You can choose ${listOf(choices.map(({ name }) => name))}.`);
  }
  const exits = exitsFrom(world, progress.placeId).map((exit) => {
    if (world.names) {
      const name = withThe(exitName(world, progress, exit, targets));
      return isOpen(progress, exit) || name === 'the locked way' ? name : `${name} (locked)`;
    }
    const name = stateNameOf(world, progress, 'exit', exit.id, targets);
    return isOpen(progress, exit)
      ? `the ${name} to the ${stateNameOf(world, progress, 'place', exit.toPlaceId, targets)}`
      : `the ${name} (locked)`;
  });
  parts.push(exits.length ? `Ways out: ${exits.join(', ')}.` : 'There is no way out.');
  return parts.join(' ');
}

function examine(
  world: PlayWorld, state: PlayState, progress: Progress, { kind, id }: Target,
): string {
  const textOf = (prose: Prose | string | undefined, fallback: string): string =>
    prose === undefined ? fallback
      : world.names?.renderProse ? world.names.renderProse(prose, state)
        : typeof prose === 'string' ? prose : prose.filter(
          (part): part is string => typeof part === 'string',
        ).join('');
  if (kind === 'place' && id === progress.placeId) return describePlace(world, progress);
  const targets = stateTargets(world, progress);
  const name = kind === 'person' || kind === 'choice'
    ? stateNameOf(world, progress, kind, id, targets)
    : stateThe(world, progress, kind, id, targets);
  switch (kind) {
    case 'place':
      {
        const next = nextPlaceTowards(world, progress, id);
        if (next) {
          const nextName = stateThe(world, progress, 'place', next, targets);
          return progress.placesVisited.has(id)
            ? `You remember ${name}. Try going to ${nextName}.`
            : `${capitalise(name)} is nearby. Try going to ${nextName}.`;
        }
        return progress.placesVisited.has(id)
          ? `You remember ${name}.`
          : `${capitalise(name)} is not reachable from here yet.`;
      }
    case 'exit': {
      const exit = exitsFrom(world, progress.placeId).find((entry) => entry.id === id);
      if (!exit) return 'That is not here.';
      const exitLabel = capitalise(withThe(exitName(world, progress, exit)));
      if (!isOpen(progress, exit)) return `${exitLabel} is locked.`;
      return world.names
        ? `${exitLabel} is open.`
        : `${exitLabel} leads to ${stateThe(world, progress, 'place', exit.toPlaceId, targets)}.`;
    }
    case 'item':
      if (progress.itemsHeld.has(id)) {
        const item = targets.find((target) => target.kind === 'item' && target.id === id);
        if (item?.recordsClues) {
          const records = progress.cluesRevealed.size
            ? [...progress.cluesRevealed].flatMap((clueId) => {
            const clue = world.names?.clues.find(({ id }) => id === clueId);
            return clue?.reading
              ? [`${clue.name}\n${textOf(clue.reading, '')}`]
              : [];
          }) : [];
          const facts = world.names?.renderProse
            ? (world.storyFacts ?? [])
              .filter((fact) => storyFactProved(fact, new Set(progress.stepsDone)))
              .map(({ claim }) => world.names!.renderProse!(claim, state))
            : [];
          const sections = records.reverse();
          if (facts.length) sections.push(`Confirmed case facts\n${facts.join('\n')}`);
          return sections.length ? sections.join('\n\n')
            : 'The evidence notebook’s pages are blank.';
        }
        return textOf(
          item?.reading ?? item?.description,
          `You are carrying ${name}.`,
        );
      }
      if (itemsHere(world, progress).includes(id)) {
        const item = targets.find((target) => target.kind === 'item' && target.id === id);
        const canReadHere = world.items.find((entry) => entry.id === id)?.carryable === false;
        const recordIds = itemRecordIds(world, id).filter((clueId) =>
          progress.cluesRevealed.has(clueId));
        const records = recordIds.flatMap((clueId) => {
          const record = world.names?.clues.find(({ id: recordId }) =>
            recordId === clueId);
          return record?.reading
            ? [`${textOf(record.reading, '')}`]
            : [];
        });
        if (records.length) return records.join('\n\n');
        if (!canReadHere) {
          return item?.description
            ? `${textOf(item.description, '')} You could take ${name}.`
            : `${capitalise(name)} is here. You could take ${name}.`;
        }
        if (item?.reading && !item.revealClueIds?.length) {
          return `${capitalise(name)}\n${textOf(item.reading, '')}`;
        }
        if (item?.revealClueIds?.length && item.reading) {
          return textOf(item.reading, '');
        }
        return item?.description
          ? `${textOf(item.description, '')} You could take ${name}.`
          : `${capitalise(name)} is here. You could take ${name}.`;
      }
      return 'That is not here.';
    case 'clue':
      if (!progress.cluesRevealed.has(id)) {
        const clue = world.clues.find((entry) => entry.id === id);
        if (!clue || clue.placeId !== progress.placeId) return 'You have not found that.';
      }
      {
        const clue = targets.find((target) => target.kind === 'clue' && target.id === id);
        return textOf(
          clue?.reading ?? clue?.description,
          `Your notes already include ${name}.`,
        );
      }
    case 'person':
      return peopleHere(world, progress).includes(id) ? `${name} is here.` : 'They are not here.';
    case 'object': {
      const detail = world.names?.details?.find((entry) => entry.id === id);
      return detail?.placeId === progress.placeId ? detail.description : 'You see nothing special.';
    }
    case 'choice':
      return choicesHere(world, progress).some((choice) => choice.id === id)
        ? `Try choosing ${name}.`
        : 'That choice is not here.';
    default:
      return 'You see nothing special.';
  }
}

// Is the target something the player can point at from here?
function isPresent(world: PlayWorld, progress: Progress, { kind, id }: Target): boolean {
  switch (kind) {
    case 'place': return id === progress.placeId;
    case 'exit': return exitsFrom(world, progress.placeId).some((exit) => exit.id === id);
    case 'item': return progress.itemsHeld.has(id) || itemsHere(world, progress).includes(id);
    case 'clue': return progress.cluesRevealed.has(id);
    case 'person': return peopleHere(world, progress).includes(id);
    case 'choice': return choicesHere(world, progress).some((choice) => choice.id === id);
    case 'object': return world.names?.details?.some((detail) =>
      detail.id === id && detail.placeId === progress.placeId) ?? false;
    default: return false;
  }
}

function availableTopicsFor(
  world: PlayWorld, state: PlayState, progress: Progress, personId: string,
): NamedConversationTopic[] {
  const conversations = world.names?.people.find((person) => person.id === personId)
    ?.conversations ?? [];
  const topicIdsUsed = [
    ...(state.completedTopicIdsByPerson[personId] ?? []),
    ...(state.conversation?.personId === personId
      ? state.conversation.topicIdsUsed : []),
  ];
  const readyChoiceSteps = new Set(choicesHere(world, progress).map(({ step }) => step.id));
  return conversations.filter((topic) =>
    !topicIdsUsed.includes(topic.id)
    && (topic.choiceStepId === undefined || readyChoiceSteps.has(topic.choiceStepId)));
}

/**
 * Returns a present Character's unselected topics, including only open
 * Conversation choices and pure topics. It never mutates PlayState.
 */
export function availableConversationTopics(
  world: PlayWorld, state: PlayState, personId: string,
): readonly NamedConversationTopic[] {
  return availableTopicsFor(world, state, progressFrom(state), personId);
}

/** Matches a displayed topic while ignoring its optional sentence punctuation. */
function normaliseTopicName(topic: string): string {
  return normaliseName(topic.replace(/[\s.!?,;:]+$/, ''));
}

function renderNamedProse(
  world: PlayWorld, state: PlayState, prose: Prose | string | undefined,
): string {
  if (prose === undefined) return '';
  return world.names?.renderProse
    ? world.names.renderProse(prose, state)
    : typeof prose === 'string'
      ? prose
      : prose.filter((part): part is string => typeof part === 'string').join('');
}

function renderConversationResponse(
  world: PlayWorld, state: PlayState, conversation: NamedConversationTopic,
): string {
  let response = conversation.response;
  for (const variant of conversation.responseVariants ?? []) {
    if (meets(world, progressFrom(state), variant.conditions)) response = variant.text;
  }
  return renderNamedProse(world, state, response);
}

function talk(
  world: PlayWorld,
  state: PlayState,
  progress: Progress,
  { kind, id }: Target,
  topic?: string,
): PlayTurn {
  const reply = (message: string): PlayTurn => ({ state, message });
  const people = peopleHere(world, progress);
  if (!people.length) return reply('There is no one here to talk to.');
  if (kind !== 'person') return reply('You can only talk to people.');
  if (!people.includes(id)) return reply('They are not here.');
  const targets = stateTargets(world, progress);
  const personName = stateNameOf(world, progress, 'person', id, targets);
  const person = world.names?.people.find((entry) => entry.id === id);
  const openingFor = (nextState: PlayState) =>
    renderNamedProse(world, nextState, person?.opening)
    || `${capitalise(personName.replace(/^The\s/, 'the '))} greets you.`;
  const activeConversation = state.conversation?.personId === id
    ? state.conversation : undefined;
  const topicIdsUsed = activeConversation?.topicIdsUsed
    ?? state.completedTopicIdsByPerson[id] ?? [];
  if (!topic) {
    return {
      state: {
        ...state,
        conversation: { personId: id, topicIdsUsed },
        previous: state,
      },
      message: openingFor(state),
    };
  }
  const allConversations = person?.conversations ?? [];
  const conversations = availableTopicsFor(world, state, progress, id);
  const conversation = conversations.find((entry) =>
    [entry.label, ...(entry.aliases ?? [])].some((label) =>
      normaliseTopicName(label) === normaliseTopicName(topic)));
  const discussed = allConversations.find((entry) =>
    topicIdsUsed.includes(entry.id)
    && [entry.label, ...(entry.aliases ?? [])].some((label) =>
      normaliseTopicName(label) === normaliseTopicName(topic)));
  if (discussed) {
    const label = discussed.label.replace(/[.!?]+$/, '');
    return reply(`You and ${personName.replace(/^The\s/, 'the ')} have already discussed ${label}.`);
  }
  const topics = conversations.map(({ label }) => label);
  if (!conversation) {
    return reply(`${capitalise(personName.replace(/^The\s/, 'the '))} does not know about that. ${
      topics.length
        ? `Try asking ${personName.replace(/^The\s/, 'the ')} about ${listOf(topics)}.`
        : 'Try another question or type help.'
    }`);
  }
  const nextConversation = {
    personId: id,
    topicIdsUsed: [...topicIdsUsed, conversation.id],
  };
  const completedTopicIdsByPerson = conversation.choiceStepId !== undefined
    ? state.completedTopicIdsByPerson
    : {
      ...state.completedTopicIdsByPerson,
      [id]: [...new Set([
        ...(state.completedTopicIdsByPerson[id] ?? []),
        conversation.id,
      ])],
    };
  const conversationOpening = activeConversation ? undefined : openingFor(state);
  if (conversation.choiceStepId !== undefined) {
    const choice = choicesHere(world, progress).find(({ step }) =>
      step.id === conversation.choiceStepId);
    if (!choice) {
      return reply(`${capitalise(personName.replace(/^The\s/, 'the '))} has moved on from that.`);
    }
    const changed = completeStep(world, progress, choice.step, true, true);
    const endedWell = winningEndingReached(world, progress);
    const failed = failureEndingReached(world, progress);
    const settled = endedWell || failed ? [] : settle(world, progress);
    const goalReached = endedWell || goalMet(world, progress);
    const messages = [
      ...changed,
      ...settled,
    ];
    if (endedWell) messages.push('Your adventure ends here, and you have won. Well done!');
    else if (failed) messages.push('This choice ends this path. You can restore your recovery point.');
    else if (goalReached) messages.push('You have reached your goal. Well done!');
    const recoveryPoints = recoveryPointsAfter(
      state,
      choice.step.irreversible || failed ? conversation.label : undefined,
    );
    const nextState: PlayState = {
      ...stateFrom(world, progress, state),
      turns: state.turns + 1,
      goalReached,
      failureReached: failed,
      previous: recoveryPoints.length > state.recoveryPoints.length || failed ? null : state,
      recoveryPoints,
      hintStage: 0,
      conversation: nextConversation,
      completedTopicIdsByPerson,
    };
    const dialogue = renderConversationResponse(world, nextState, conversation);
    return {
      state: nextState,
      message: [conversationOpening, dialogue, ...messages].filter(Boolean).join(' '),
      ...(conversationOpening ? { conversationOpening } : {}),
    };
  }
  const nextState: PlayState = {
    ...state,
    conversation: nextConversation,
    completedTopicIdsByPerson,
    previous: state,
  };
  const dialogue = renderConversationResponse(world, nextState, conversation);
  return {
    state: nextState,
    message: [conversationOpening, dialogue].filter(Boolean).join(' '),
    ...(conversationOpening ? { conversationOpening } : {}),
  };
}

interface Change {
  readonly done: boolean;
  readonly message: string;
  readonly arrivalClues?: readonly string[];
  readonly irreversible?: boolean;
  readonly recoveryPoint?: boolean;
  readonly recoveryLabel?: string;
  readonly messageSeparator?: string;
}

function describeArrival(world: PlayWorld, progress: Progress, found: readonly string[]): string {
  return describePlace(world, progress, found);
}

function move(
  world: PlayWorld, progress: Progress,
  action: { readonly direction: Direction }
    | { readonly targetId: string; readonly targetKind: Target['kind'] },
): Change {
  if ('direction' in action) {
    return { done: false, message: 'This adventure does not mark compass directions yet. Try go <place>.' };
  }
  const { targetKind: kind, targetId: id } = action;
  const targets = stateTargets(world, progress);
  const exits = exitsFrom(world, progress.placeId);
  let exit: Exit | undefined;
  if (kind === 'exit') {
    exit = exits.find((entry) => entry.id === id);
    if (!exit) return { done: false, message: 'That way is not here.' };
  } else if (kind === 'place') {
    if (id === progress.placeId) return { done: false, message: 'You are already here.' };
    const ways = exits.filter((entry) => entry.toPlaceId === id);
    if (!ways.length) {
      return {
        done: false,
        message: `You cannot get to ${stateThe(world, progress, 'place', id, targets)} directly from here.`,
      };
    }
    exit = ways.find((entry) => isOpen(progress, entry)) ?? ways[0];
  } else {
    return { done: false, message: 'You cannot go there.' };
  }
  if (!isOpen(progress, exit)) {
    return { done: false, message: `${capitalise(withThe(exitName(world, progress, exit)))} is locked.` };
  }
  const found = arrive(world, progress, exit.toPlaceId);
  return { done: true, message: '', arrivalClues: found };
}

function take(world: PlayWorld, progress: Progress, { kind, id }: Target): Change {
  if (kind !== 'item') return { done: false, message: 'You cannot take that.' };
  if (progress.itemsHeld.has(id)) {
    return { done: false, message: `You already have ${stateThe(world, progress, 'item', id)}.` };
  }
  if (!itemsHere(world, progress).includes(id)) return { done: false, message: 'That is not here.' };
  progress.itemsHeld.add(id);
  return { done: true, message: `You take ${stateThe(world, progress, 'item', id)}.` };
}

function use(
  world: PlayWorld, progress: Progress, action: CommandAction & { kind: 'use' },
): Change {
  const id = action.itemId;
  if (!progress.itemsHeld.has(id)) {
    return {
      done: false,
      message: itemsHere(world, progress).includes(id)
        ? `Take ${stateThe(world, progress, 'item', id)} first.`
        : 'You are not carrying that.',
    };
  }
  const target: Target | undefined = 'targetId' in action
    ? { kind: action.targetKind, id: action.targetId }
    : undefined;
  if (target && !isPresent(world, progress, target)) {
    return { done: false, message: 'That is not here.' };
  }
  const options = useStepOptions(actionsReadyHere(world, progress).filter((step) =>
    step.useTarget
      ? Boolean(target && step.useTarget.kind === target.kind && step.useTarget.id === target.id)
      : true));
  // Prefer a step that opens the exit the player named, but never block progress on the target.
  const step = (target?.kind === 'exit' ? options.byExit.get(target.id)?.get(id) : undefined)
    ?? options.byItem.get(id);
  if (!step) {
    const possible = world.solution.steps.filter((entry) =>
      entry.placeId === progress.placeId
      && !progress.stepsDone.has(entry.id)
      && !isDecision(entry)
      && (itemsForUse(entry).includes(id)
        || (target?.kind === 'item' && entry.conditions.itemsHeld?.includes(target.id))
        || (target && entry.useTarget?.kind === target.kind
          && entry.useTarget.id === target.id)));
    const targetItemId = target?.kind === 'item' ? target.id : undefined;
    const incomplete = possible.find((entry) =>
      (target === undefined
        ? itemsForUse(entry).includes(id)
        : entry.useTarget?.kind === target.kind
          && entry.useTarget.id === target.id)
      && (entry.conditions.itemsHeld ?? []).some((itemId) =>
        !progress.itemsHeld.has(itemId)))
      ?? possible.find((entry) => targetItemId
        && entry.conditions.itemsHeld?.includes(id)
        && entry.conditions.itemsHeld?.includes(targetItemId))
      ?? possible.find((entry) => itemsForUse(entry).includes(id))
      ?? possible[0];
    if (incomplete) {
      const missingItem = incomplete.conditions.itemsHeld
        ?.find((itemId) => !progress.itemsHeld.has(itemId));
      if (missingItem) {
        const itemPlaceId = world.items.find(({ id }) => id === missingItem)?.placeId;
        if (itemPlaceId === undefined || !progress.placesVisited.has(itemPlaceId)) {
          return {
            done: false,
            message: 'That is not ready to use yet. Look for what it needs first.',
          };
        }
        return {
          done: false,
          message: `Take ${stateThe(world, progress, 'item', missingItem)} first.`,
        };
      }
      const missingStep = incomplete.conditions.stepsDone
        ?.find((stepId) => !progress.stepsDone.has(stepId));
      if (missingStep) {
        if (incomplete.blockedUseMessage) {
          return { done: false, message: incomplete.blockedUseMessage };
        }
        const itemId = itemsForUse(incomplete)[0] ?? id;
        return {
          done: false,
          message: `${capitalise(stateThe(world, progress, 'item', itemId))
          } is not ready to use yet. Finish preparing it first.`,
        };
      }
      if (incomplete.useTarget) {
        const itemId = itemsForUse(incomplete)[0] ?? id;
        const itemPlaceId = world.items.find(({ id }) => id === itemId)?.placeId;
        if (!progress.itemsHeld.has(itemId)
          && itemPlaceId !== undefined
          && !progress.placesVisited.has(itemPlaceId)) {
          return {
            done: false,
            message: 'Those items do not fit together.',
          };
        }
        const requiredTarget = stateNameOf(
          world, progress, incomplete.useTarget.kind, incomplete.useTarget.id,
        );
        return {
          done: false,
          message: `Use ${stateThe(world, progress, 'item', itemId)} on ${
            withThe(requiredTarget, Boolean(world.names))
          }.`,
        };
      }
    }
    return {
      done: false,
      message: target?.kind === 'item' ? 'Those items do not fit together.' : 'Nothing happens.',
    };
  }
  const targets = stateTargets(world, progress);
  const onTarget = !target ? ''
    : target.kind === 'person'
      ? ` on ${stateNameOf(world, progress, 'person', target.id, targets).replace(/^The\s/, 'the ')}`
      : target.kind === 'exit'
        ? ` on ${withThe(exitName(world, progress, world.exits.find(({ id }) => id === target.id)!, targets))}`
        : ` on ${stateThe(world, progress, target.kind, target.id, targets)}`;
  return {
    done: true,
    message: [
      `You use ${stateThe(world, progress, 'item', id, targets)}${onTarget}.`,
      ...completeStep(world, progress, step),
    ].join(' '),
  };
}

function comparisonUnavailable(
  firstKind: Extract<CommandAction, { kind: 'compare' }>['firstKind'],
  secondKind: Extract<CommandAction, { kind: 'compare' }>['secondKind'],
): string {
  return firstKind === 'item' || secondKind === 'item'
    ? 'This physical evidence does not offer a clear comparison.'
    : 'These records do not offer a clear comparison.';
}

function comparisonRecords(
  world: PlayWorld,
  progress: Progress,
  kind: 'item' | 'clue',
  id: string,
): readonly string[] {
  if (kind === 'clue') return progress.cluesRevealed.has(id) ? [id] : [];
  return itemRecordIds(world, id).filter((clueId) =>
    progress.cluesRevealed.has(clueId));
}

/** Renders the records represented by compared physical or written evidence. */
function comparisonText(
  world: PlayWorld,
  state: PlayState,
  ids: readonly string[],
): string {
  const render = (reading: Prose | string) => world.names?.renderProse
    ? world.names.renderProse(reading, state)
    : typeof reading === 'string' ? reading
      : reading.filter((part): part is string => typeof part === 'string').join('');
  return [...new Set(ids)].flatMap((id) => {
    const record = world.names?.clues.find((entry) => entry.id === id);
    return record?.reading ? [render(record.reading)] : [];
  }).join(' ');
}

function showEvidence(
  world: PlayWorld, state: PlayState, progress: Progress,
  action: CommandAction & { kind: 'show' },
): string {
  const evidence: Target = { kind: action.evidenceKind, id: action.evidenceId };
  if (!isPresent(world, progress, evidence)) {
    return 'That evidence is not available here.';
  }
  if (!isPresent(world, progress, { kind: 'person', id: action.personId })) {
    return 'That Character is not here.';
  }
  const person = world.names?.people.find(({ id }) => id === action.personId);
  const response = person?.evidenceResponses?.find((entry) =>
    entry.evidenceKind === action.evidenceKind && entry.evidenceId === action.evidenceId);
  const authoredResponse = response?.response ?? person?.evidenceFallback;
  const text = authoredResponse
    ? world.names?.renderProse
      ? world.names.renderProse(authoredResponse, state)
      : authoredResponse
    : '';
  return `You show ${stateThe(world, progress, evidence.kind, evidence.id)} `
    + `to ${stateNameOf(world, progress, 'person', action.personId)
      .replace(/^The\s/, 'the ')}.`
    + (text ? ` ${text}` : '');
}

function choose(world: PlayWorld, progress: Progress, { kind, id }: Target): Change {
  const choice = kind === 'choice' ? choicesHere(world, progress).find((entry) => entry.id === id) : undefined;
  if (!choice) {
    return { done: false, message: 'There is no choice to make here.' };
  }
  const name = stateNameOf(world, progress, 'choice', id);
  const response = world.choiceNames?.find(({ id }) =>
    id === choice.step.id)?.response;
  return {
    done: true,
    irreversible: choice.step.irreversible,
    recoveryPoint: choice.step.recoveryPoint,
    recoveryLabel: name,
    message: [
      `You choose ${name}.`,
      ...completeStep(world, progress, choice.step, true, true),
      ...(response ? [response] : []),
    ].join(' '),
  };
}

function cloneProgress(progress: Progress): Progress {
  return {
    placeId: progress.placeId,
    itemsHeld: new Set(progress.itemsHeld),
    placesVisited: new Set(progress.placesVisited),
    cluesRevealed: new Set(progress.cluesRevealed),
    stepsDone: new Set(progress.stepsDone),
    unlockedExits: new Set(progress.unlockedExits),
  };
}

function progressKey(progress: Progress): string {
  return JSON.stringify([progress.placeId, ...[progress.itemsHeld, progress.placesVisited,
    progress.stepsDone, progress.cluesRevealed, progress.unlockedExits].map((ids) => [...ids].sort())]);
}

function settleGreedily(world: PlayWorld, progress: Progress): void {
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of itemsHere(world, progress)) {
      if (world.items.find((item) => item.id === id)?.carryable !== false) {
        progress.itemsHeld.add(id);
      }
    }
    for (const clue of world.clues) {
      if (clue.placeId === progress.placeId
        && clue.requiresExamination !== true) {
        progress.cluesRevealed.add(clue.id);
      }
    }
    for (const step of stepsReadyHere(world, progress)) {
      completeStep(world, progress, step, false);
      changed = true;
    }
  }
}

const searchLimitReached = Symbol('search-limit');

function nextPlaceToGoal(
  world: PlayWorld,
  start: Progress,
): string | null | typeof searchLimitReached {
  const first = cloneProgress(start);
  settleGreedily(world, first);
  const queue: { progress: Progress; firstPlaceId: string | null }[] = [{ progress: first, firstPlaceId: null }];
  const seen = new Set([progressKey(first)]);
  for (let index = 0; index < queue.length; index++) {
    const { progress, firstPlaceId } = queue[index];
    for (const exit of exitsFrom(world, progress.placeId)) {
      if (!isOpen(progress, exit)) continue;
      const next = cloneProgress(progress);
      arrive(world, next, exit.toPlaceId);
      settleGreedily(world, next);
      const placeId = firstPlaceId ?? exit.toPlaceId;
      if (goalMet(world, next)) return placeId;
      const key = progressKey(next);
      if (seen.has(key)) continue;
      if (seen.size >= 10_000) return searchLimitReached;
      seen.add(key);
      queue.push({ progress: next, firstPlaceId: placeId });
    }
  }
  return null;
}

/** Finds the first open route step towards a discovered Place. */
function nextPlaceTowards(
  world: PlayWorld,
  start: Progress,
  targetPlaceId: string,
): string | null {
  const queue = [{ placeId: start.placeId, firstPlaceId: null as string | null }];
  const seen = new Set([start.placeId]);
  for (let index = 0; index < queue.length; index++) {
    const { placeId, firstPlaceId } = queue[index];
    for (const exit of exitsFrom(world, placeId)) {
      if (!isOpen(start, exit) || seen.has(exit.toPlaceId)) continue;
      const first = firstPlaceId ?? exit.toPlaceId;
      if (exit.toPlaceId === targetPlaceId) return first;
      seen.add(exit.toPlaceId);
      queue.push({ placeId: exit.toPlaceId, firstPlaceId: first });
    }
  }
  return null;
}

function choiceHasWinningContinuation(
  world: PlayWorld,
  start: Progress,
  choice: { id: string; step: PuzzleStep },
): boolean {
  const initial = cloneProgress(start);
  completeStep(world, initial, choice.step, false);
  settleGreedily(world, initial);
  const queue: Progress[] = [initial];
  const seen = new Set([progressKey(initial)]);
  for (let index = 0; index < queue.length; index++) {
    const progress = queue[index];
    if (goalMet(world, progress) || winningEndingReached(world, progress)) return true;
    for (const nextChoice of choicesHere(world, progress)) {
      const next = cloneProgress(progress);
      completeStep(world, next, nextChoice.step, false);
      settleGreedily(world, next);
      if (goalMet(world, next) || winningEndingReached(world, next)) return true;
      const key = progressKey(next);
      if (!seen.has(key)) {
        seen.add(key);
        queue.push(next);
      }
    }
    for (const exit of exitsFrom(world, progress.placeId)) {
      if (!isOpen(progress, exit)) continue;
      const next = cloneProgress(progress);
      arrive(world, next, exit.toPlaceId);
      settleGreedily(world, next);
      if (goalMet(world, next) || winningEndingReached(world, next)) return true;
      const key = progressKey(next);
      if (seen.size >= 10_000) return false;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return false;
}

function hintFinal(world: PlayWorld, progress: Progress): string {
  const nextItemStep = nextHintStep(world, progress);
  const readyItemStep = nextItemStep
    ? actionsReadyHere(world, progress).find(({ id }) => id === nextItemStep.id)
    : undefined;
  const readyItemId = readyItemStep
    ? itemsForUse(readyItemStep).find((id) => progress.itemsHeld.has(id))
    : undefined;
  if (readyItemStep?.useTarget && readyItemId) {
    const target = stateNameOf(
      world, progress, readyItemStep.useTarget.kind, readyItemStep.useTarget.id,
    );
    return readyItemStep.useVerb === 'compare'
      ? `Try comparing ${stateThe(world, progress, 'item', readyItemId)} `
        + `with ${withThe(target, Boolean(world.names))}.`
      : `Try using ${stateThe(world, progress, 'item', readyItemId)} `
        + `on ${withThe(target, Boolean(world.names))}.`;
  }
  if (nextItemStep?.useItemId
    && (nextItemStep.conditions.itemsHeld ?? []).some((id) =>
      !progress.itemsHeld.has(id))) {
    const evidencePlaceId = hintEvidencePlace(world, progress, nextItemStep);
    if (evidencePlaceId) {
      const next = nextPlaceTowards(world, progress, evidencePlaceId);
      if (next) return `Try going to ${stateThe(world, progress, 'place', next)}.`;
    }
  }
  const choices = choicesHere(world, progress);
  if (choices.length) {
    const winningChoice = choices.find((choice) =>
      (!world.storyFacts?.length
        || !choice.step.effects.some(({ kind }) => kind === 'end-adventure'))
      && choiceHasWinningContinuation(world, progress, choice));
    if (winningChoice) {
      const conversationChoice = world.names?.people.flatMap((person) =>
        (person.conversations ?? []).flatMap((topic) =>
          topic.choiceStepId === winningChoice.step.id ? [{ person, topic }] : []))[0];
      if (conversationChoice) {
        return `Try talking to ${conversationChoice.person.name} about ${
          conversationChoice.topic.label
        }.`;
      }
      const name = stateNameOf(world, progress, 'choice', winningChoice.id);
      return `Try choosing ${name}.`;
    }
    return 'Try looking around.';
  }
  if (!world.solution.steps.some(({ itemChain }) => itemChain)
    && world.solution.steps.some(isDecision)) {
    const changedLogicalRoute = [...progress.stepsDone].some((id) =>
      choiceChangesLogicalRoute(world, id));
    if (changedLogicalRoute) {
      return 'Try looking around.';
    }
  }
  const nextStep = nextItemStep;
  const neededClues = new Set((nextStep?.conditions.cluesRevealed ?? [])
    .filter((id) => !progress.cluesRevealed.has(id)));
  const readableItem = inWorldOrder(world.items, new Set([
    ...progress.itemsHeld,
    ...itemsHere(world, progress),
  ])).find((id) => {
    const item = world.items.find((entry) => entry.id === id);
    return item?.revealClueIds?.some((clueId) => neededClues.has(clueId));
  });
  if (readableItem) {
    const canRead = progress.itemsHeld.has(readableItem)
      || world.items.find(({ id }) => id === readableItem)?.carryable === false;
    return canRead
      ? `Try reading ${stateThe(world, progress, 'item', readableItem)}.`
      : `Try taking ${stateThe(world, progress, 'item', readableItem)}.`;
  }
  const roomRecord = world.clues.find(({ id, placeId, requiresExamination }) =>
    placeId === progress.placeId && requiresExamination
    && !progress.cluesRevealed.has(id) && neededClues.has(id));
  if (roomRecord) {
    return `Try reading ${stateThe(world, progress, 'clue', roomRecord.id)}.`;
  }
  const evidencePlaceId = hintEvidencePlace(world, progress, nextStep);
  if (evidencePlaceId) {
    const next = nextPlaceTowards(world, progress, evidencePlaceId);
    if (next) return `Try going to ${stateThe(world, progress, 'place', next)}.`;
  }
  const neededItems = new Set(nextStep?.conditions.itemsHeld ?? []);
  const itemHere = itemsHere(world, progress).find((id) => neededItems.has(id));
  if (itemHere) {
    const name = stateNameOf(world, progress, 'item', itemHere);
    return `Try taking ${withThe(name, Boolean(world.names))}.`;
  }
  const ready = actionsReadyHere(world, progress);
  if (ready.length) {
    const readyStep = ready.find((step) =>
      (step.conditions.itemsHeld ?? []).some((id) => progress.itemsHeld.has(id)));
    const itemId = readyStep
      ? itemsForUse(readyStep).find((id) => progress.itemsHeld.has(id))
      : undefined;
    if (itemId) {
      const name = stateNameOf(world, progress, 'item', itemId);
      if (readyStep?.useTarget) {
        const target = stateNameOf(
          world, progress, readyStep.useTarget.kind, readyStep.useTarget.id,
        );
        return readyStep.useVerb === 'compare'
          ? `Try comparing ${withThe(name, Boolean(world.names))} `
            + `with ${withThe(target, Boolean(world.names))}.`
          : `Try using ${withThe(name, Boolean(world.names))} `
            + `on ${withThe(target, Boolean(world.names))}.`;
      }
      const clueId = (readyStep?.conditions.cluesRevealed ?? [])
        .find((id) => progress.cluesRevealed.has(id));
      if (clueId) {
        const clue = stateNameOf(world, progress, 'clue', clueId);
        return `Try comparing ${withThe(name, Boolean(world.names))} `
          + `with ${withThe(clue, Boolean(world.names))}.`;
      }
      return `Try using ${withThe(name, Boolean(world.names))} here.`;
    }
  }
  const next = nextPlaceToGoal(world, progress);
  if (next === searchLimitReached || next === null) return 'Try looking around.';
  return `Try going to ${stateThe(world, progress, 'place', next)}.`;
}

// Presentation-only Conversation choices should not silence later route hints.
function choiceChangesLogicalRoute(world: PlayWorld, stepId: string): boolean {
  const selected = world.solution.steps.find(({ id }) => id === stepId);
  if (!selected?.choiceId) return false;
  const groupSteps = world.solution.steps.filter(({ choiceId }) =>
    choiceId === selected.choiceId);
  const groupStepIds = new Set(groupSteps.map(({ id }) => id));
  const goalDependsOnChoice = (world.solution.goal.conditions.stepsDone ?? [])
    .some((id) => groupStepIds.has(id))
    || (world.solution.goal.conditions.oneOfStepsDone ?? [])
      .flat().some((id) => groupStepIds.has(id));
  const logicalStepDependsOnChoice = world.solution.steps.some((step) =>
    step.choiceId === undefined
    && (
      (step.conditions.stepsDone ?? []).some((id) => groupStepIds.has(id))
      || (step.conditions.choicesMade ?? []).includes(selected.choiceId!)
    ));
  return selected.effects.length > 0 || goalDependsOnChoice || logicalStepDependsOnChoice;
}

function storyFactProved(
  fact: PlayStoryFact, stepsDone: ReadonlySet<string>,
): boolean {
  return [fact.sourceStepId, ...fact.alternateStepIds ?? []]
    .some((stepId) => stepsDone.has(stepId));
}

// Case facts are ordered, while ordinary worlds may list dependent steps out of order.
function nextHintStep(
  world: PlayWorld, progress: Progress,
): Pick<
  PuzzleStep,
  'blockedUseMessage' | 'conditions' | 'id' | 'placeId' | 'useItemId'
> | undefined {
  const firstMissingDependency = (
    step: PuzzleStep,
    seen: ReadonlySet<string> = new Set(),
  ): PuzzleStep => {
    if (seen.has(step.id)) return step;
    const dependency = step.conditions.stepsDone
      ?.map((id) => world.solution.steps.find((entry) => entry.id === id))
      .find((entry) => entry && !progress.stepsDone.has(entry.id));
    return dependency
      ? firstMissingDependency(dependency, new Set([...seen, step.id]))
      : step;
  };
  const missingDependency = (step: PuzzleStep): PuzzleStep => {
    const dependency = step.conditions.stepsDone
      ?.map((id) => world.solution.steps.find((entry) => entry.id === id))
      .find((entry) => entry && !progress.stepsDone.has(entry.id));
    return dependency ?? step;
  };
  const fact = world.storyFacts?.find((entry) =>
    !storyFactProved(entry, progress.stepsDone));
  if (fact) {
    const proofSteps = world.solution.steps.filter(({ id }) =>
      [fact.sourceStepId, ...fact.alternateStepIds ?? []].includes(id));
    const ready = proofSteps.find((step) => meets(world, progress, step.conditions));
    const engaged = proofSteps.find((step) =>
      step.id !== fact.sourceStepId
      && (
        (step.useItemId !== undefined && progress.itemsHeld.has(step.useItemId))
        || step.conditions.stepsDone?.some((id) => progress.stepsDone.has(id))
      ));
    const selected = engaged ?? ready;
    if (selected) return selected;
    const primary = proofSteps.find(({ id }) => id === fact.sourceStepId);
    if (primary) {
      if (hintEvidencePlace(world, progress, primary) === progress.placeId) {
        return primary;
      }
      return world.solution.steps.some(({ itemChain }) => itemChain)
        ? firstMissingDependency(primary)
        : primary;
    }
  }
  const chainStep = world.solution.steps.find((step) =>
    step.itemChain
    && !progress.stepsDone.has(step.id)
    && (step.conditions.stepsDone ?? []).every((id) => progress.stepsDone.has(id)));
  if (chainStep) return chainStep;
  const engagedItemStep = world.solution.steps.find((step) =>
    step.useItemId !== undefined
    && !progress.stepsDone.has(step.id)
    && progress.itemsHeld.has(step.useItemId)
    && (
      !step.conditions.stepsDone?.length
      || (step.conditions.itemsHeld ?? []).every((id) => progress.itemsHeld.has(id))
    ));
  if (engagedItemStep) return missingDependency(engagedItemStep);
  const remaining = world.solution.steps.filter(({ id }) => !progress.stepsDone.has(id));
  return remaining.find(({ conditions }) =>
    (conditions.stepsDone ?? []).every((id) => progress.stepsDone.has(id))
      && (conditions.oneOfStepsDone ?? []).every((group) =>
        group.some((id) => progress.stepsDone.has(id))))
    ?? remaining[0]
    ?? world.solution.goal;
}

function hintRequirements(
  world: PlayWorld,
  progress: Progress,
  step: Pick<PuzzleStep, 'conditions' | 'placeId'>,
): string[] {
  const targets = stateTargets(world, progress);
  const visitTo = (id: string): string | undefined => {
    const next = id === progress.placeId ? id : nextPlaceTowards(world, progress, id);
    const place = next && targets.find((target) =>
      target.kind === 'place' && target.id === next);
    return place
      ? `a visit to ${stateThe(world, progress, 'place', next!, targets)}`
      : undefined;
  };
  if (step.placeId !== progress.placeId) {
    return [visitTo(step.placeId) ?? 'a reachable route to the next destination'];
  }

  const missingItem = (step.conditions.itemsHeld ?? []).find((id) =>
    !progress.itemsHeld.has(id));
  if (missingItem) {
    const visible = targets.find(({ kind, id }) =>
      kind === 'item' && id === missingItem);
    if (visible) {
      return [`${stateThe(world, progress, 'item', missingItem, targets)} to carry`];
    }
    const placeId = world.items.find(({ id }) => id === missingItem)?.placeId;
    const visit = placeId ? visitTo(placeId) : undefined;
    if (visit) return [visit];
  }

  const missingClue = (step.conditions.cluesRevealed ?? []).find((id) =>
    !progress.cluesRevealed.has(id));
  if (missingClue) {
    const visible = targets.find(({ kind, id }) =>
      kind === 'clue' && id === missingClue);
    if (visible) {
      return [`${stateThe(world, progress, 'clue', missingClue, targets)} to examine`];
    }
    const placeId = world.clues.find(({ id }) => id === missingClue)?.placeId;
    const visit = placeId ? visitTo(placeId) : undefined;
    if (visit) return [visit];
  }

  const missingPlace = (step.conditions.placesVisited ?? []).find((id) =>
    !progress.placesVisited.has(id));
  if (missingPlace) {
    return [visitTo(missingPlace) ?? 'the missing route to be found'];
  }

  const missingStep = (step.conditions.stepsDone ?? []).find((id) =>
    !progress.stepsDone.has(id));
  const missingRoute = (step.conditions.oneOfStepsDone ?? []).find((group) =>
    group.every((id) => !progress.stepsDone.has(id)));
  const dependency = world.solution.steps.find(({ id }) =>
    id === missingStep || missingRoute?.includes(id));
  if (dependency) {
    const visit = visitTo(dependency.placeId);
    return [visit ? `earlier work at ${visit.slice('a visit to '.length)}` : 'earlier work here'];
  }

  return ['a closer investigation here'];
}

function hintSubject(world: PlayWorld, progress: Progress): string {
  const facts = world.storyFacts ?? [];
  if (!facts.length) return 'the next useful step';
  return facts.every((fact) => storyFactProved(fact, progress.stepsDone))
    ? 'the final goal'
    : 'the next case fact';
}

function hintState(world: PlayWorld, progress: Progress): string {
  const step = nextHintStep(world, progress);
  if (!step) return 'The case is stuck, and no useful next step is available.';
  const nextFact = world.storyFacts?.find((fact) =>
    !storyFactProved(fact, progress.stepsDone));
  if (nextFact?.question) {
    return `the next case fact needs an answer: ${nextFact.question}`;
  }
  if (world.storyFacts?.length && !nextFact) {
    return 'the final Objective needs the completed case to be presented.';
  }
  const requirements = hintRequirements(world, progress, step);
  const subject = hintSubject(world, progress);
  return requirements.length
    ? `${subject} still needs ${listOf(requirements)}.`
    : subject === 'the final goal'
      ? `${subject} is ready to reach from this Place.`
      : `${subject} is ready to establish at this Place.`;
}

/** Finds a missing record or required item in a Place the player has already visited. */
function hintEvidencePlace(
  world: PlayWorld,
  progress: Progress,
  step: Pick<PuzzleStep, 'conditions'> | undefined,
): string | undefined {
  const missingClues = new Set((step?.conditions.cluesRevealed ?? [])
    .filter((id) => !progress.cluesRevealed.has(id)));
  const missingItems = new Set((step?.conditions.itemsHeld ?? [])
    .filter((id) => !progress.itemsHeld.has(id)));
  const clue = world.clues.find(({ id, placeId }) =>
    missingClues.has(id) && placeId !== undefined
      && progress.placesVisited.has(placeId));
  if (clue?.placeId) return clue.placeId;
  const item = world.items.find(({ id, placeId, revealClueIds }) =>
    placeId !== undefined && progress.placesVisited.has(placeId)
      && (missingItems.has(id)
        || revealClueIds?.some((clueId) => missingClues.has(clueId))));
  return item?.placeId;
}

// Stage 2 names only targets that the player's current state has already discovered.
function hintTarget(world: PlayWorld, progress: Progress): string {
  const step = nextHintStep(world, progress);
  const subject = hintSubject(world, progress);
  const missingClues = new Set((step?.conditions.cluesRevealed ?? [])
    .filter((id) => !progress.cluesRevealed.has(id)));
  const readableHere = inWorldOrder(world.items, new Set([
    ...progress.itemsHeld,
    ...itemsHere(world, progress),
  ])).find((id) => {
    const item = world.items.find((entry) => entry.id === id);
    const canRead = progress.itemsHeld.has(id) || item?.carryable === false;
    return canRead
      && itemRecordIds(world, id).some((clueId) => missingClues.has(clueId));
  });
  if (readableHere) {
    return `${capitalise(stateThe(world, progress, 'item', readableHere))} can be read here; it may help establish ${subject}.`;
  }
  const missingItems = new Set((step?.conditions.itemsHeld ?? [])
    .filter((id) => !progress.itemsHeld.has(id)));
  const itemHere = itemsHere(world, progress).find((id) =>
    missingItems.has(id)
    || itemRecordIds(world, id).some((clueId) => missingClues.has(clueId)));
  if (itemHere) {
    return `${capitalise(stateThe(world, progress, 'item', itemHere))} is nearby; it may help establish ${subject}.`;
  }
  const evidencePlaceId = hintEvidencePlace(world, progress, step);
  if (evidencePlaceId && evidencePlaceId !== progress.placeId) {
    return `${capitalise(stateThe(world, progress, 'place', evidencePlaceId))} `
      + `is a useful Place to check for ${subject}.`;
  }
  const carriedItem = [...progress.itemsHeld].find((id) => missingItems.has(id)
    || (step?.conditions.itemsHeld ?? []).includes(id));
  const usefulCarriedItem = step && itemsForUse(step)[0] && progress.itemsHeld.has(itemsForUse(step)[0])
    ? itemsForUse(step)[0]
    : carriedItem;
  if (usefulCarriedItem) {
    return `${capitalise(stateThe(world, progress, 'item', usefulCarriedItem))} is already in your inventory; it may help establish ${subject}.`;
  }
  const usefulClue = [...progress.cluesRevealed].find((id) =>
    (step?.conditions.cluesRevealed ?? []).includes(id));
  if (usefulClue) {
    return `${capitalise(stateThe(world, progress, 'clue', usefulClue))} is recorded evidence that may help with ${subject}.`;
  }
  const next = nextPlaceToGoal(world, progress);
  if (typeof next === 'string' && stateTargets(world, progress)
    .some((target) => target.kind === 'place' && target.id === next)) {
    return `${capitalise(stateThe(world, progress, 'place', next))} is a useful Place to check for ${subject}.`;
  }
  const person = peopleHere(world, progress)[0];
  if (person) {
    return `${stateNameOf(world, progress, 'person', person)} is here and may help narrow ${subject}.`;
  }
  return `${capitalise(stateThe(world, progress, 'place', progress.placeId))} `
    + 'is the discovered Place to review for the next step.';
}

function hintStageMessage(world: PlayWorld, progress: Progress, state: PlayState, stage: number): string {
  const facts = world.storyFacts ?? [];
  const proved = facts.filter((fact) => storyFactProved(fact, progress.stepsDone)).length;
  if (facts.length && stage === 1) {
    const provedFacts = world.names?.renderProse
      ? facts.filter((fact) => storyFactProved(fact, progress.stepsDone))
        .map(({ claim }) => world.names!.renderProse!(claim, state))
      : [];
    const confirmed = provedFacts.length
      ? ` Confirmed so far: ${provedFacts.join(' ')}`
      : '';
    return `Case progress: ${proved} of ${facts.length} facts proved. `
      + capitalise(hintState(world, progress)) + confirmed;
  }
  if (facts.length && stage === 2) {
    return `Case progress: ${proved} of ${facts.length} facts proved. `
      + hintTarget(world, progress);
  }
  if (stage === 1) return capitalise(hintState(world, progress));
  if (stage === 2) return hintTarget(world, progress);
  return hintFinal(world, progress);
}

function recoveryPointsAfter(
  state: PlayState,
  label: string | undefined,
): readonly RecoveryPoint[] {
  if (label === undefined) return state.recoveryPoints;
  return [
    ...state.recoveryPoints,
    { id: state.recoveryPoints.length + 1, label, turns: state.turns, state },
  ];
}

function undoState(state: PlayState): PlayState | null {
  if (!state.previous) return null;
  return state.recoveryPoints.length
    ? { ...state.previous, recoveryPoints: state.recoveryPoints }
    : state.previous;
}

function restoreState(state: PlayState): PlayState | null {
  const point = state.recoveryPoints.at(-1);
  return point
    ? { ...point.state, recoveryPoints: state.recoveryPoints }
    : null;
}

// Applies the same settling, ending and undoable turn bookkeeping to every successful action.
function finishChange(
  world: PlayWorld, state: PlayState, progress: Progress, change: Change,
): PlayTurn {
  const endedWell = winningEndingReached(world, progress);
  const failed = failureEndingReached(world, progress);
  const settled = endedWell || failed ? [] : settle(world, progress);
  const goalReached = endedWell || goalMet(world, progress);
  const message = change.arrivalClues === undefined
    ? change.message : describeArrival(world, progress, change.arrivalClues);
  const messages = [message, ...settled];
  if (endedWell) messages.push('Your adventure ends here, and you have won. Well done!');
  else if (failed) messages.push('This choice ends this path. You can restore your recovery point.');
  else if (goalReached) messages.push('You have reached your goal. Well done!');
  const recoveryPoints = recoveryPointsAfter(
    state,
    change.irreversible || change.recoveryPoint || failed
      ? change.recoveryLabel ?? 'this irreversible choice' : undefined,
  );
  return {
    state: {
      ...stateFrom(world, progress, state), turns: state.turns + 1, goalReached,
      failureReached: failed,
      previous: change.irreversible || failed ? null : state,
      recoveryPoints, hintStage: 0,
    },
    message: messages.join(change.messageSeparator ?? ' '),
  };
}

/**
 * Carries out one parsed action and returns the new state and a response.
 * Neither the world nor the input state is changed.
 *
 * @remarks
 * Moves, takes, successful evidence reads, uses and ordinary choices count as turns and can be undone.
 * Look, inspection without a new Clue, inventory, hint, help and ordinary Conversation actions are turn-free. People from
 * `world.names` can be talked to and examined at their place. A step that needs items happens
 * when the player uses one of those items at its place; other steps happen by
 * themselves once their conditions hold. Opening a Conversation and selecting
 * pure topics update replayable state without affecting turns or evidence.
 * These match the winnability
 * checker's rules, so any winnable world can be won with typed commands.
 *
 * Decisions, meaning steps with a `choiceId` or an
 * `end-adventure` effect, never happen by themselves or through use. Once
 * their conditions hold at their place they are offered as choices, and
 * `choose` makes one. Making one step of a choice shuts out the others. A
 * winning ending finishes the adventure straight away. An authored irreversible
 * choice or failure Ending keeps the state from just before it as a recovery
 * point. Restore returns there, and later undo preserves the recovery history.
 * Automatic effect messages use the final discovered names after settling.
 *
 * Hints point at the next useful step without naming puzzle answers, and
 * suggest undo at a dead end only when a previous turn exists. Worlds with
 * choices stay general, while worlds without choices may suggest a route.
 *
 * @throws RangeError when the world is invalid.
 */
export function runAction(world: PlayWorld, state: PlayState, action: CommandAction): PlayTurn {
  validatePlayWorld(world);
  const progress = progressFrom(state);
  const reply = (message: string): PlayTurn => ({ state, message });
  switch (action.kind) {
    case 'help': return reply(commandHelp);
    case 'look': return reply(describePlace(world, progress));
    case 'examine':
      {
        const target = { kind: action.targetKind, id: action.targetId };
        const detail = action.targetKind === 'object'
          ? world.names?.details?.find(({ id }) => id === action.targetId)
          : undefined;
        const message = examine(world, state, progress, target);
        const inspected = stateTargets(world, progress).find((entry) =>
          entry.kind === action.targetKind && entry.id === action.targetId);
        const directRoomClue = action.targetKind === 'clue'
          && world.clues.some(({ id, placeId }) =>
            id === action.targetId && placeId === progress.placeId)
          ? [action.targetId] : [];
        const itemClueIds = action.targetKind === 'item'
          ? itemRecordIds(world, action.targetId)
          : undefined;
        const carried = action.targetKind !== 'item'
          || progress.itemsHeld.has(action.targetId)
          || world.items.find(({ id }) => id === action.targetId)?.carryable === false;
        const visibleItemClueIds = itemClueIds?.filter((clueId) => {
          if (carried) return true;
          const itemName = world.names?.items.find(({ id }) =>
            id === action.targetId)?.name ?? idName(action.targetId);
          const clueName = world.names?.clues.find(({ id }) =>
            id === clueId)?.name ?? idName(clueId);
          return normaliseName(itemName) === normaliseName(clueName);
        });
        const revealClueIds = detail?.placeId === progress.placeId && detail.revealClueId
          ? [detail.revealClueId]
          : visibleItemClueIds?.length ? visibleItemClueIds
              : inspected?.revealClueIds?.length ? inspected.revealClueIds : directRoomClue;
        const freshClueIds = revealClueIds.filter((clueId) =>
          !progress.cluesRevealed.has(clueId));
        if (!freshClueIds.length) {
          if (detail?.revealClueId) {
            const record = world.names?.clues.find(({ id }) => id === detail.revealClueId);
            if (record?.reading) {
              const render = (reading: Prose | string) => world.names?.renderProse
                ? world.names.renderProse(reading, state)
                : typeof reading === 'string' ? reading
                  : reading.filter((part): part is string => typeof part === 'string').join('');
              return reply(`${detail.name}\n${render(record.reading)}`);
            }
          }
          return reply(message);
        }
        for (const clueId of freshClueIds) progress.cluesRevealed.add(clueId);
        const readingState: PlayState = {
          ...stateFrom(world, progress, state),
          turns: state.turns,
          goalReached: state.goalReached,
          failureReached: state.failureReached,
          previous: state,
          recoveryPoints: state.recoveryPoints,
          hintStage: 0,
        };
        const readings = freshClueIds.flatMap((clueId) => {
          const target = world.names?.clues.find((entry) => entry.id === clueId);
          return target?.reading ? [{
            label: detail?.revealClueId === clueId ? detail.name : target.name,
            prose: target.reading,
          }] : [];
        });
        const render = (reading: Prose | string) => world.names?.renderProse
          ? world.names.renderProse(reading, readingState)
          : typeof reading === 'string' ? reading
            : reading.filter((part): part is string => typeof part === 'string').join('');
        const inspectedReading = inspected?.reading;
        const rawRecords = [
          ...(inspectedReading && action.targetKind === 'item'
            ? [{ label: inspected.name, prose: inspectedReading }] : []),
          ...readings,
        ];
        const renderedRecords = rawRecords.map(({ label, prose }) => ({
          label,
          text: render(prose),
        }));
        const records = renderedRecords.filter(({ text }, index) =>
          renderedRecords.findIndex((record) => record.text === text) === index)
          .map(({ label, text }) => `${label}\n${text}`);
        return finishChange(world, state, progress, {
          done: true,
          message: records.length
            ? records.join('\n\n')
            : message,
          messageSeparator: '\n\n',
        });
      }
    case 'talk':
      return talk(world, state, progress,
        { kind: action.targetKind, id: action.targetId }, 'topic' in action ? action.topic : undefined);
    case 'inventory':
      return reply(state.itemsHeld.length
        ? `You are carrying ${stateListNames(world, progress, 'item', state.itemsHeld)}.`
        : 'You are not carrying anything.');
    case 'show':
      {
        const evidence = { kind: action.evidenceKind, id: action.evidenceId } as const;
        const person = { kind: 'person', id: action.personId } as const;
        const message = showEvidence(world, state, progress, action);
        return isPresent(world, progress, evidence) && isPresent(world, progress, person)
          ? reply(message)
          : { state, message, accepted: false };
      }
    case 'compare': break;
    case 'hint':
      if (state.goalReached) {
        return reply('You have already finished this adventure.');
      }
      {
        const stage = ((state.hintStage ?? 0) % 3) + 1;
        return {
          state: { ...state, hintStage: stage },
          message: hintStageMessage(world, progress, state, stage),
        };
      }
    case 'undo':
      {
        const previous = undoState(state);
        return previous
          ? { state: previous, message: 'You undo your last turn.' }
          : reply(state.recoveryPoints.length
            ? 'There is nothing to undo. You can restore your latest recovery point instead.'
            : 'There is nothing to undo.');
      }
    case 'restore':
      {
        const restored = restoreState(state);
        return restored
          ? { state: restored, message: 'You return to your latest recovery point. The story is safe to play from here.' }
          : reply('There is no recovery point to restore yet.');
      }
    default:
      break;
  }
  if (state.failureReached) {
    return reply('This path has ended. Restore the latest recovery point to continue.');
  }
  if (state.goalReached) {
    return reply('You have already finished this adventure. Type undo to go back a turn.');
  }
  let change: Change;
  switch (action.kind) {
    case 'move': change = move(world, progress, action); break;
    case 'take':
      change = take(world, progress, { kind: action.targetKind, id: action.targetId });
      break;
    case 'use': change = use(world, progress, action); break;
    case 'compare':
      if (action.firstKind === action.secondKind && action.firstId === action.secondId) {
        return reply(comparisonUnavailable(action.firstKind, action.secondKind));
      }
      {
        const secondRecords = comparisonRecords(
          world, progress, action.secondKind, action.secondId,
        );
        const itemComparisonStep = action.firstKind === 'item'
          ? world.solution.steps.find((step) =>
            step.placeId === progress.placeId
            && !progress.stepsDone.has(step.id)
            && !isDecision(step)
            && itemsForUse(step).includes(action.firstId)
            && (
              step.useTarget?.kind === action.secondKind
                && step.useTarget.id === action.secondId
              || step.useTarget?.kind === 'clue'
                && secondRecords.includes(step.useTarget.id)
              || (!world.solution.steps.some(({ itemChain }) => itemChain)
                && step.useTarget === undefined
                && action.secondKind === 'clue'
                && step.conditions.cluesRevealed?.includes(action.secondId))
            ))
          : undefined;
        if (itemComparisonStep) {
          const target = itemComparisonStep.useTarget;
          change = use(world, progress, {
            kind: 'use',
            itemId: action.firstId,
            ...(target ? {
              targetId: target.id,
              targetKind: target.kind,
            } : {}),
          });
          break;
        }
        const firstRecords = comparisonRecords(
          world, progress, action.firstKind, action.firstId,
        );
        const matchesPair = (step: PuzzleStep) => {
          const records = step.conditions.cluesRevealed ?? [];
          return firstRecords.some((id) => records.includes(id))
            && secondRecords.some((id) => records.includes(id));
        };
        const ready = world.solution.steps.find((step) =>
          step.placeId === progress.placeId
          && !progress.stepsDone.has(step.id)
          && meets(world, progress, step.conditions)
          && matchesPair(step));
        if (ready) {
          const completed = completeStep(world, progress, ready);
          const comparedState: PlayState = {
            ...state,
            ...stateFrom(world, progress, state),
          };
          const recordIds = [...firstRecords, ...secondRecords]
            .filter((id) => ready.conditions.cluesRevealed?.includes(id));
          change = {
            done: true,
            message: [comparisonText(world, comparedState, recordIds), ...completed]
              .filter(Boolean).join(' '),
          };
          break;
        }
        const completed = world.solution.steps.find((step) =>
          step.placeId === progress.placeId
          && progress.stepsDone.has(step.id)
          && matchesPair(step));
        if (completed) {
          return reply(comparisonText(world, state, [...firstRecords, ...secondRecords]));
        }
        return reply(comparisonUnavailable(action.firstKind, action.secondKind));
      }
      break;
    case 'choose':
      change = choose(world, progress, { kind: action.targetKind, id: action.targetId });
      break;
  }
  if (!change.done) return reply(change.message);
  return finishChange(world, state, progress, change);
}

/**
 * Parses typed input against the player's discovered names, then runs it.
 * Parser problems come back as the message, with the state unchanged.
 *
 * @param world - The world whose discovered names parse the command.
 * @param state - The player's state before the command.
 * @param input - The typed command to parse.
 * @param responseWorld - An optional world whose authored names format a successful response.
 * It must contain the same world IDs as `world`.
 */
function executeCommand(
  world: PlayWorld,
  state: PlayState,
  input: string,
  responseWorld: PlayWorld = world,
): PlayTurn {
  const progress = progressFrom(state);
  let result = parseCommand(input, discoveredTargets(world, state), true, false);
  if (result.ok && result.action.kind === 'use' && !('targetId' in result.action)) {
    const action = result.action;
    const requiredTargets = actionsReadyHere(world, progress)
      .filter((step) =>
        itemsForUse(step).includes(action.itemId)
        && step.useTarget !== undefined);
    const uniqueTargets = [...new Map(requiredTargets.flatMap((step) =>
      step.useTarget
        ? [[JSON.stringify([step.useTarget.kind, step.useTarget.id]), step.useTarget] as const]
        : [])).values()];
    if (uniqueTargets.length === 1) {
      const [target] = uniqueTargets;
      result = {
        ok: true,
        action: {
          ...action,
          targetId: target.id,
          targetKind: target.kind,
        },
      };
    }
  }
  const useObject = /^\s*use\s+(.+?)\s*[.!?]?\s*$/i.exec(input)?.[1];
  if (!result.ok && useObject) {
    const target = discoveredTargets(world, state).find((entry) =>
      entry.kind === 'object'
        && normaliseName(entry.name.replace(/[\s.!?]+$/, '')) === normaliseName(useObject));
    const step = target
      ? actionsReadyHere(world, progress).find((entry) =>
        entry.useTarget?.kind === target.kind
          && entry.useTarget.id === target.id
          && itemsForUse(entry).some((id) => progress.itemsHeld.has(id)))
      : undefined;
    const itemId = step
      ? itemsForUse(step).find((id) => progress.itemsHeld.has(id))
      : undefined;
    if (itemId && target) {
      const item = discoveredTargets(responseWorld, state).find((entry) =>
        entry.kind === 'item' && entry.id === itemId);
      if (item) {
        return {
          state,
          message: `Use ${withThe(item.name, Boolean(world.names))} on ${
            withThe(target.name, Boolean(world.names))
          }.`,
        };
      }
    }
  }
  if (result.ok && result.action.kind === 'examine' && result.action.targetKind === 'item') {
    const targetId = result.action.targetId;
    const fixed = responseWorld.items.find(({ id }) => id === targetId)?.carryable === false;
    const item = discoveredTargets(responseWorld, state).find((target) =>
      target.kind === 'item' && target.id === targetId);
    if (/^\s*read\b/i.test(input) && !fixed && !item?.reading
      && !item?.recordsClues) {
      return {
        state,
        message: item
          ? `Examine ${withThe(item.name, Boolean(responseWorld.names))} instead of reading it.`
          : 'Examine that physical object instead of reading it.',
        accepted: false,
      };
    }
    if (!state.itemsHeld.includes(targetId) && /^\s*read\b/i.test(input) && !fixed) {
      return {
        state,
        message: item
          ? `Take ${withThe(item.name, Boolean(responseWorld.names))} before reading it.`
          : 'Take that item before reading it.',
        accepted: false,
      };
    }
  }
  if (result.ok && result.action.kind === 'examine'
    && result.action.targetKind === 'object') {
    const targetId = result.action.targetId;
    const detail = responseWorld.names?.details?.find(({ id }) =>
      id === targetId);
    if (detail && !detail.revealClueId && /^\s*read\b/i.test(input)) {
      return {
        state,
        message: detail.readPrompt ?? `${detail.name} is not something you can read.`,
        accepted: false,
      };
    }
  }
  const incidental = /^\s*(?:look\s+at|examine|inspect|read)\s+(.+?)\s*[.!?]?\s*$/i.exec(input);
  if (!result.ok && result.problem === 'unknown-target' && incidental) {
    const target = incidental[1].trim();
    return {
      state,
      message: target
        ? `There is nothing unusual about the ${target.replace(
          /^(?:a|an|the)\s+/i, '',
        )}.`
        : 'Nothing unusual catches your eye.',
    };
  }
  if (!result.ok) return { state, message: result.message };
  const turn = runAction(responseWorld, state, result.action);
  if (result.action.kind === 'examine' && result.action.targetKind === 'item') {
    const targetId = result.action.targetId;
    if (/^\s*(?:look\s+at|examine)\b/i.test(input)
    && !state.itemsHeld.includes(targetId)
    && responseWorld.items.find(({ id }) => id === targetId)
      ?.carryable !== false
    && !turn.message.includes('You could take')) {
      const item = discoveredTargets(responseWorld, state).find((target) =>
        target.kind === 'item' && target.id === targetId);
      if (item) {
        return {
          ...turn,
          message: `${turn.message} You could take ${
            withThe(item.name, Boolean(responseWorld.names))
          }.`,
        };
      }
    }
  }
  return turn;
}

function suggestionNeedsStateChange(action: CommandAction): boolean {
  return ['move', 'take', 'use', 'compare', 'choose', 'undo', 'restore', 'hint']
    .includes(action.kind);
}

function executableSuggestion(
  action: CommandAction,
  turn: PlayTurn,
  state: PlayState,
): boolean {
  return turn.accepted !== false
    && (!suggestionNeedsStateChange(action) || turn.state !== state);
}

/**
 * Parses and runs one command, adding a complete recovery that succeeds from
 * the same state when the attempted command is refused.
 *
 * @param world - The world whose discovered names parse the command.
 * @param state - The player's state before the command.
 * @param input - The typed command to parse.
 * @param responseWorld - An optional world with the same IDs for authored replies.
 */
function playCommandWithOptions(
  world: PlayWorld,
  state: PlayState,
  input: string,
  responseWorld: PlayWorld = world,
  suggestRecovery = true,
): PlayTurn {
  const targets = discoveredTargets(world, state);
  const parsed = parseCommand(input, targets, true, false);
  const turn = executeCommand(world, state, input, responseWorld);
  if (!suggestRecovery) return turn;
  const refused = !parsed.ok
    ? parsed.problem !== 'ambiguous'
      && !/^Nothing unusual catches your eye\.|^There is nothing unusual about /.test(
        turn.message,
      )
    : turn.accepted === false
      || suggestionNeedsStateChange(parsed.action) && turn.state === state;
  if (!refused) return turn;
  const message = turn.message.replace(/\s+Try:[\s\S]*$/, '');
  const directRecovery = message.trim().replace(/[.!?]+$/, '');
  const suggestion = [directRecovery, ...commandSuggestions(input, targets)].find((candidate) => {
    const candidateResult = parseCommand(candidate, targets, true, false);
    return candidateResult.ok
      && executableSuggestion(candidateResult.action,
        executeCommand(world, state, candidate, responseWorld), state);
  });
  if (!suggestion) return turn;
  if (normaliseName(message.replace(/[.!?]+$/, '')) === normaliseName(suggestion)) {
    return { ...turn, message };
  }
  return {
    ...turn,
    message: `${message} Try: ${suggestion}.`,
  };
}

/** Parses and runs one player command with state-validated recovery suggestions. */
export function playCommand(
  world: PlayWorld,
  state: PlayState,
  input: string,
  responseWorld: PlayWorld = world,
): PlayTurn {
  return playCommandWithOptions(world, state, input, responseWorld, true);
}

/**
 * Replays one saved command, including accepted commands from the previous
 * player-facing physical-evidence wording.
 *
 * @param world - The world used to replay the save.
 * @param state - The player's state before the saved command.
 * @param input - The command stored in the save.
 * @param responseWorld - An optional world with the same IDs for authored replies.
 * @param legacyPhysicalEvidence - Whether the save used the previous physical-evidence wording.
 */
export function playSavedCommand(
  world: PlayWorld,
  state: PlayState,
  input: string,
  responseWorld: PlayWorld = world,
  legacyPhysicalEvidence = false,
): PlayTurn {
  if (!legacyPhysicalEvidence) {
    return playCommandWithOptions(world, state, input, responseWorld, false);
  }
  const withoutDevelopmentLabel = input.replace(
    /\s+\(item\s+\d+\)(?=\s*$)/i,
    '',
  );
  const legacy = /^\s*read\s+(.+?)\s*[.!?]?\s*$/i.exec(withoutDevelopmentLabel);
  const compatible = legacy
    ? `examine ${legacy[1]}`
    : withoutDevelopmentLabel;
  const parsed = parseCommand(
    compatible, discoveredTargets(world, state), true, false,
  );
  if (parsed.ok && parsed.action.kind === 'examine'
  && parsed.action.targetKind === 'item') {
    const itemId = parsed.action.targetId;
    const item = responseWorld.items.find(({ id }) => id === itemId);
    if (item?.carryable !== false && !state.itemsHeld.includes(itemId)) {
      const name = discoveredTargets(responseWorld, state).find((target) =>
        target.kind === 'item' && target.id === itemId)?.name;
      if (name) {
        const taken = playCommandWithOptions(
          world, state, `take ${name}`, responseWorld, false,
        );
        if (taken.state !== state) {
          const examined = playCommandWithOptions(
            world, taken.state, compatible, responseWorld, false,
          );
          return {
            ...examined,
            message: [taken.message, examined.message].filter(Boolean).join(' '),
          };
        }
      }
    }
  }
  return playCommandWithOptions(
    world, state, compatible, responseWorld, false,
  );
}

/** Simulates one command for route search without rendering Parser recovery. */
export function simulateCommand(
  world: PlayWorld,
  state: PlayState,
  input: string,
  responseWorld: PlayWorld = world,
): PlayTurn {
  return playCommandWithOptions(world, state, input, responseWorld, false);
}

/**
 * Starts a world and plays typed commands in order with the current grammar.
 */
export function replayCommands(
  world: PlayWorld,
  inputs: readonly string[],
): PlayState {
  const legacyPhysicalEvidence = inputs.some((input) =>
    /\s+\(item\s+\d+\)\s*$/i.test(input));
  return inputs.reduce(
    (state, input) => playSavedCommand(
      world, state, input, world, legacyPhysicalEvidence,
    ).state,
    startPlay(world),
  );
}
