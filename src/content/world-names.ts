import type { AdventureWorld } from '../adventure-world';
import type { NamedThing, WorldNames } from '../engine/play';
import type { ContentPack } from './format';

/**
 * Shorter names a player might type for a pack name. "Mara the miller" gives
 * "mara" and "miller"; "Spare power cell" gives "power cell" and "cell".
 * Commas are dropped, so "Wren, the station mind" also gives
 * "wren the station mind". The result never includes the name itself.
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

/**
 * Looks up pack names, explicit aliases and inspect text for everything in a
 * world made from that pack. People and scene details are included when their
 * Place is in the world. Neither argument is changed.
 *
 * @throws RangeError when the world has a place, item or clue the pack lacks.
 */
export function worldNamesFrom(
  pack: Pick<ContentPack, 'genre' | 'places' | 'items' | 'clues' | 'characters'>,
  world: AdventureWorld,
): WorldNames {
  const textOf = (prose: readonly (string | { readonly kind: string; readonly id: string })[]): string | undefined =>
    prose.every((part) => typeof part === 'string') ? prose.join('') : undefined;
  const examinationClues = new Set(pack.places.flatMap((place) =>
    (place.details ?? []).flatMap(({ revealClueId }) => revealClueId ? [revealClueId] : [])));
  const named = (kind: 'place' | 'item' | 'clue', entries: readonly {
    readonly id: string;
    readonly name: string;
    readonly description?: readonly (string | { readonly kind: string; readonly id: string })[];
    readonly reading?: readonly (string | { readonly kind: string; readonly id: string })[];
    readonly text?: readonly (string | { readonly kind: string; readonly id: string })[];
  }[]) =>
    world[`${kind}s`].map(({ id }): NamedThing => {
      const entry = entries.find((candidate) => candidate.id === id);
      if (!entry) throw new RangeError(`The ${pack.genre} pack has no ${kind} "${id}".`);
      const description = entry.description ? textOf(entry.description)
        : kind !== 'clue' && entry.text ? textOf(entry.text) : undefined;
      const reading = kind === 'clue'
        ? entry.text ? textOf(entry.text) : undefined
        : entry.reading ? textOf(entry.reading) : undefined;
      return {
        id, name: entry.name, aliases: aliasesFor(entry.name),
        ...(description ? { description } : {}),
        ...(reading ? { reading } : {}),
        ...(kind === 'clue' && examinationClues.has(id) ? { requiresExamination: true } : {}),
      };
    });
  const placeIds = new Set(world.places.map(({ id }) => id));
  const details = pack.places.filter(({ id }) => placeIds.has(id))
    .flatMap((place) => (place.details ?? []).map((detail) => ({
      ...detail,
      placeId: place.id,
    })));
  return {
    places: named('place', pack.places),
    items: named('item', pack.items),
    clues: named('clue', pack.clues),
    people: pack.characters.filter(({ placeId }) => placeIds.has(placeId))
      .map(({ id, name, aliases = [], placeId, conversations }) => ({
        id,
        name,
        placeId,
        aliases: [...aliasesFor(name), ...aliases],
        ...conversations?.length ? {
          conversations: conversations.map(({ id: topicId, label, aliases, choiceStepId }) =>
            ({ id: topicId, label, aliases, ...(choiceStepId ? { choiceStepId } : {}) })),
        } : {},
      })),
    ...(details.length ? { details } : {}),
  };
}
