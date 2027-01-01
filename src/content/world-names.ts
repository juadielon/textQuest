import type { AdventureWorld } from '../adventure-world';
import { discoveredTargets, type NamedThing, type WorldNames } from '../engine/play';
import { aliasesFor, renderProse } from './prose';
import type { ContentPack, Prose } from './format';

export { aliasesFor } from './prose';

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
  const examinationClues = new Set([
    ...world.clues.flatMap(({ id, requiresExamination }) =>
      requiresExamination ? [id] : []),
    ...pack.places.flatMap((place) =>
      (place.details ?? []).flatMap(({ revealClueId }) => revealClueId ? [revealClueId] : [])),
    ...pack.items.flatMap(({ revealClueIds = [] }) => revealClueIds),
  ]);
  const nonCarryReasons = new Map(pack.places.flatMap((place) =>
    (place.details ?? []).flatMap(({ revealClueId, nonCarryReason }) =>
      revealClueId && nonCarryReason ? [[revealClueId, nonCarryReason] as const] : [])));
  const named = (kind: 'place' | 'item' | 'clue', entries: readonly {
    readonly id: string;
    readonly name: string;
    readonly aliases?: readonly string[];
    readonly description?: Prose;
    readonly reading?: Prose;
    readonly text?: Prose;
    readonly carryable?: false;
    readonly nonCarryReason?: string;
    readonly revealClueIds?: readonly string[];
    readonly recordsClues?: true;
    readonly sourceName?: string;
  }[]) =>
    world[`${kind}s`].map(({ id }): NamedThing => {
      const entry = entries.find((candidate) => candidate.id === id);
      if (!entry) throw new RangeError(`The ${pack.genre} pack has no ${kind} "${id}".`);
      const description = entry.description
        ?? (kind !== 'clue' && entry.text ? entry.text : undefined);
      const reading = kind === 'clue'
        ? entry.text
        : entry.reading;
      return {
        id,
        name: entry.name,
        aliases: [...new Set([...aliasesFor(entry.name), ...(entry.aliases ?? [])])],
        ...(description ? { description } : {}),
        ...(reading ? { reading } : {}),
        ...(entry.carryable === false ? { carryable: false as const } : {}),
        ...(entry.nonCarryReason ? { nonCarryReason: entry.nonCarryReason } : {}),
        ...(kind === 'clue' && nonCarryReasons.has(id)
          ? { nonCarryReason: nonCarryReasons.get(id)! } : {}),
        ...(entry.revealClueIds?.length ? { revealClueIds: entry.revealClueIds } : {}),
        ...(entry.recordsClues ? { recordsClues: true as const } : {}),
        ...(entry.sourceName ? { sourceName: entry.sourceName } : {}),
        ...(kind === 'clue' && examinationClues.has(id) ? { requiresExamination: true } : {}),
      };
    });
  const placeIds = new Set(world.places.map(({ id }) => id));
  const details = pack.places.filter(({ id }) => placeIds.has(id))
    .flatMap((place) => (place.details ?? []).map((detail) => {
      const record = detail.revealClueId
        ? pack.clues.find(({ id }) => id === detail.revealClueId)
        : undefined;
      return {
        ...detail,
        placeId: place.id,
        ...(record ? {
          aliases: [...new Set([
            ...detail.aliases ?? [],
            ...aliasesFor(record.name),
            record.name,
          ])],
        } : {}),
      };
    }));
  const names: WorldNames = {
    places: named('place', pack.places),
    items: named('item', pack.items),
    clues: named('clue', pack.clues),
    people: pack.characters.filter(({ placeId, additionalPlaceIds = [] }) =>
      placeIds.has(placeId) || additionalPlaceIds.some((id) => placeIds.has(id)))
      .map(({ id, name, aliases = [], placeId, additionalPlaceIds, motive,
        evidenceFallback, conversations, evidenceResponses }) => ({
        id,
        name,
        placeId,
        opening: motive,
        evidenceFallback,
        ...(additionalPlaceIds?.length ? { additionalPlaceIds } : {}),
        aliases: [...aliasesFor(name), ...aliases],
        ...evidenceResponses?.length ? {
          evidenceResponses,
        } : {},
        ...conversations?.length ? {
          conversations: conversations.map(({
            id: topicId, label, aliases, response, responseVariants, choiceStepId,
          }) => ({
            id: topicId,
            label,
            aliases,
            response,
            ...(responseVariants?.length ? { responseVariants } : {}),
            ...(choiceStepId ? { choiceStepId } : {}),
          })),
        } : {},
      })),
    ...(details.length ? { details } : {}),
    renderProse: (prose, state) => {
      const worldWithNames = { ...world, names: names };
      const targets = discoveredTargets(worldWithNames, state);
      const knownPlaces = new Set(targets
        .filter(({ kind }) => kind === 'place')
        .map(({ id }) => id));
      return renderProse(
        prose, pack, worldWithNames, state, targets, knownPlaces,
      );
    },
  };
  return names;
}
