import type { PlayState, PlayWorld } from '../engine/play';
import type { CommandTarget } from '../engine/commands';
import { commandKeywords } from '../engine/commands';
import type { ContentPack, EntityReference, Prose } from './format';

type RenderablePack = Pick<
  ContentPack, 'places' | 'items' | 'clues' | 'characters'
>;

/**
 * Builds shorter typed aliases for an authored name without returning the
 * name itself.
 */
export function aliasesFor(name: string): string[] {
  const full = name.toLowerCase().replace(/,/g, ' ').trim().replace(/\s+/g, ' ');
  const aliases = new Set<string>([full]);
  for (const part of full.split(/\bthe\b/)) {
    const words = part.trim().split(' ').filter(Boolean);
    for (let index = 0; index < words.length; index++) aliases.add(words.slice(index).join(' '));
  }
  aliases.delete(name.toLowerCase().trim().replace(/\s+/g, ' '));
  return [...aliases];
}

/** Resolves authored Prose while withholding names the player has not discovered. */
export function renderProse(
  prose: Prose | string, pack: RenderablePack, world: PlayWorld,
  state: PlayState, targets: readonly CommandTarget[], knownPlaces: ReadonlySet<string>,
  hideNames = true,
): string {
  const text = typeof prose === 'string' ? prose : prose.map((part) =>
    typeof part === 'string' ? part : entityName(
      part, pack, world, state, targets, knownPlaces,
    )).join('');
  return hideNames ? hideUndiscoveredNames(
    text, pack, world, state, targets, knownPlaces, true,
  ) : text;
}

/** Replaces undiscovered entity names and aliases in player-facing text. */
export function hideUndiscoveredNames(
  text: string, pack: RenderablePack, world: PlayWorld, state: PlayState,
  targets: readonly CommandTarget[], knownPlaces: ReadonlySet<string>,
  authoredProse = false,
): string {
  const discovered = new Set(targets.map(({ kind, id }) => `${kind}:${id}`));
  for (const id of world.publicEntityIds ?? []) discovered.add(id);
  for (const id of knownPlaces) discovered.add(`place:${id}`);
  const visibleNames = new Set(targets.map(({ name }) => name.toLowerCase()));
  for (const person of pack.characters) {
    if (world.places.some(({ id }) => id === person.placeId)
      && state.placesVisited.includes(person.placeId)) {
      visibleNames.add(person.name.toLowerCase());
    }
  }
  for (const item of pack.items) {
    const worldItem = world.items.find(({ id }) => id === item.id);
    if (worldItem && (state.itemsHeld.includes(item.id)
      || Boolean(worldItem.placeId && state.placesVisited.includes(worldItem.placeId)))) {
      visibleNames.add(item.name.toLowerCase());
    }
  }
  const entities = [
    ...pack.places.map(({ id, name }) =>
      ({ id: `place:${id}`, name, aliases: [], replacement: 'place' })),
    ...pack.characters.map(({ id, name, aliases = [] }) =>
      ({ id: `person:${id}`, name, aliases, replacement: 'person' })),
    ...pack.items.map(({ id, name, aliases = [] }) =>
      ({ id: `item:${id}`, name, aliases, replacement: 'item' })),
    ...pack.clues.map(({ id, name, aliases = [] }) =>
      ({ id: `clue:${id}`, name, aliases, replacement: 'clue' })),
  ];
  const aliasOwners = new Map<string, Set<string>>();
  for (const entity of entities) {
    for (const name of [
      entity.name,
      ...aliasesFor(entity.name),
    ]) {
      const key = name.toLowerCase();
      const owners = aliasOwners.get(key) ?? new Set<string>();
      owners.add(entity.id);
      aliasOwners.set(key, owners);
    }
  }
  const commandWords = new Set(commandKeywords);
  const isVisible = ({ id, name }: (typeof entities)[number]) =>
    discovered.has(id) || visibleNames.has(name.toLowerCase());
  const normaliseName = (name: string) =>
    ` ${name.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, ' ').trim()} `;
  const visibleEntityNames = entities.filter(isVisible)
    .flatMap(({ name, aliases }) => [name, ...aliases].map(normaliseName));
  const overlapsVisibleEntityName = (candidate: string): boolean =>
    visibleEntityNames.some((name) => name.includes(normaliseName(candidate)));
  const hidden = entities.filter((entity) => !isVisible(entity))
    .flatMap(({ name, replacement }) => [
      { name, replacement },
      ...aliasesFor(name).filter((alias) =>
        aliasOwners.get(alias.toLowerCase())?.size === 1
        && (!authoredProse || /\s/.test(alias))
        && !commandWords.has(alias.toLowerCase())
        && !overlapsVisibleEntityName(alias))
        .map((alias) => ({ name: alias, replacement })),
    ])
    .sort((left, right) => right.name.length - left.name.length);
  if (!hidden.length) return text;

  const replacements = new Map(hidden.map(({ name, replacement }) =>
    [name.toLowerCase(), replacement]));
  const pattern = hidden.map(({ name }) =>
    name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const boundary = new RegExp(
    `(^|[^\\p{L}\\p{N}_])(?:(a|an|the)\\s+)?(${pattern})(?=$|[^\\p{L}\\p{N}_])`, 'giu',
  );
  return text.replace(boundary, (
    match, prefix: string, article: string | undefined, name: string, offset: number,
  ) => {
    const kind = replacements.get(name.toLowerCase());
    const before = text.slice(0, offset + prefix.length);
    const after = text.slice(offset + match.length);
    let replacement: string;
    switch (kind) {
      case 'person':
        replacement = 'someone';
        break;
      case 'item':
        replacement = /\bempty\s$/i.test(before)
          && /^\s+(?:stand|shelf|slot|space|place)\b/i.test(after)
          ? '' : 'something';
        break;
      case 'clue':
        replacement = article ? 'a record' : 'record';
        break;
      default:
        replacement = 'somewhere';
    }
    return replacement === '' && /^\s+$/.test(prefix) ? '' : `${prefix}${replacement}`;
  });
}

function entityName(
  reference: EntityReference, pack: RenderablePack, world: PlayWorld,
  state: PlayState, targets: readonly CommandTarget[], knownPlaces: ReadonlySet<string>,
): string {
  // References use generic terms until the referenced entity is player-visible.
  const targetKind = reference.kind === 'character' ? 'person' : reference.kind;
  const discovered = targets.find(({ id, kind }) =>
    id === reference.id && kind === targetKind);
  if (discovered) return discovered.name;

  switch (reference.kind) {
    case 'place': {
      const place = knownPlaces.has(reference.id)
        ? pack.places.find(({ id }) => id === reference.id) : undefined;
      return place?.name ?? 'a place';
    }
    case 'character': {
      const person = pack.characters.find(({ id }) => id === reference.id);
      return person && world.places.some(({ id }) => id === person.placeId)
        && state.placesVisited.includes(person.placeId) ? person.name : 'someone';
    }
    case 'item': {
      const item = world.items.find(({ id }) => id === reference.id);
      return item && (state.itemsHeld.includes(reference.id)
        || Boolean(item.placeId && state.placesVisited.includes(item.placeId)))
        ? pack.items.find(({ id }) => id === reference.id)?.name ?? 'something'
        : 'something';
    }
    case 'clue':
      return state.cluesRevealed.includes(reference.id)
        ? pack.clues.find(({ id }) => id === reference.id)?.name ?? 'a clue'
        : 'a detail';
  }
}
