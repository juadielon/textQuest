import type { AdventureGenre, AdventureLength, AdventureSettings } from './adventure-settings';
import type { AdventureWorld } from './adventure-world';
import type { ContentPack, EntityReference, PlotStructure } from './content/format';
import { checkWinnability, validateWorld } from './winnability';
import { alteredRecordAdventures } from './content/altered-record';

/** A stable machine ID for one complete fixed Adventure. */
export type FixedAdventureId =
  | 'silver-teapot-short'
  | 'altered-ledger-short'
  | 'altered-ledger-medium'
  | 'altered-ledger-long';

/** A Story fact supported by one explicit player-completed step. */
export interface AdventureStoryFact {
  readonly id: string;
  readonly claim: string;
  readonly sourceStepId: string;
  /** Named content entities established by this fact and reachable in the run. */
  readonly entityRefs?: readonly EntityReference[];
}

/** A player-facing claim and the Story facts that support it. */
export interface AdventureClaim {
  readonly text: string;
  readonly factIds: readonly string[];
}

/** The proof that connects an authored route to its Story claims. */
export interface AdventureProof {
  readonly facts: readonly AdventureStoryFact[];
  readonly storyPurpose: AdventureClaim;
  readonly objective: AdventureClaim;
  readonly ending: AdventureClaim;
}

/** One complete fixed Adventure from the authored catalogue. */
export interface FixedAdventure {
  readonly id: FixedAdventureId;
  readonly shareWord: string;
  readonly settings: AdventureSettings;
  readonly pack: ContentPack;
  readonly world: AdventureWorld;
  readonly plot: PlotStructure;
  readonly proof: AdventureProof;
}

const silverTeapotSettings: AdventureSettings = {
  seed: 0,
  length: 'short',
  genre: 'cosy-mystery',
  catalogueId: 'silver-teapot-short',
};

const silverTeapotPack = {
  genre: 'cosy-mystery',
  startPlaceId: 'village-green',
  places: [
    { id: 'village-green', name: 'Village green', description: ['Bunting droops over an empty silver stand. Mrs Finch tries to look calm.'] },
    { id: 'tea-room', name: 'Primrose tea room', description: ['Mabel keeps polishing a teaspoon that is already very shiny.'] },
    { id: 'library', name: 'Lending library', description: ['A fete register lies open beside a neat stack of returned books.'] },
    { id: 'post-office', name: 'Post office', description: ['A repair ticket waits in the tray marked for collection.'] },
    { id: 'antique-shop', name: 'Bramble antique shop', description: ['Mr Pells is polishing the shop bell, although it has no tarnish.'] },
    { id: 'potting-shed', name: 'Allotment potting shed', description: ['A locked cupboard sits under a sign that says “clean tools only”.'] },
    { id: 'garden-path', name: 'Garden path', description: ['Wheelbarrows track a clear route between the allotments and the fete.'] },
    { id: 'fete-tent', name: 'Fete tent', description: ['A place has been left for the Silver Teapot beside the prize rosettes.'] },
  ],
  exits: [
    { id: 'green-tea-room', fromPlaceId: 'village-green', toPlaceId: 'tea-room', locked: false },
    { id: 'tea-room-green', fromPlaceId: 'tea-room', toPlaceId: 'village-green', locked: false },
    { id: 'green-library', fromPlaceId: 'village-green', toPlaceId: 'library', locked: false },
    { id: 'library-green', fromPlaceId: 'library', toPlaceId: 'village-green', locked: false },
    { id: 'library-post', fromPlaceId: 'library', toPlaceId: 'post-office', locked: false },
    { id: 'post-library', fromPlaceId: 'post-office', toPlaceId: 'library', locked: false },
    { id: 'post-antiques', fromPlaceId: 'post-office', toPlaceId: 'antique-shop', locked: false },
    { id: 'antiques-post', fromPlaceId: 'antique-shop', toPlaceId: 'post-office', locked: false },
    { id: 'antiques-shed', fromPlaceId: 'antique-shop', toPlaceId: 'potting-shed', locked: false },
    { id: 'shed-antiques', fromPlaceId: 'potting-shed', toPlaceId: 'antique-shop', locked: false },
    { id: 'shed-path', fromPlaceId: 'potting-shed', toPlaceId: 'garden-path', locked: false },
    { id: 'path-shed', fromPlaceId: 'garden-path', toPlaceId: 'potting-shed', locked: false },
    { id: 'path-tent', fromPlaceId: 'garden-path', toPlaceId: 'fete-tent', locked: false },
    { id: 'tent-path', fromPlaceId: 'fete-tent', toPlaceId: 'garden-path', locked: false },
  ],
  characters: [
    {
      id: 'finch', name: 'Mrs Finch', placeId: 'village-green',
      description: ['The fete organiser holds a clipboard like a small, stern shield.'],
      motive: ['She needs the teapot identified and returned without accusing the wrong villager.'],
      conversations: [
        { id: 'stand', label: 'The empty stand', aliases: ['teapot', 'stand'], response: ['The lender left a signed card. Find it, then check the reason before blaming anyone.'] },
      ],
    },
    {
      id: 'mabel', name: 'Mabel', placeId: 'tea-room',
      description: ['Mabel runs the tea room and remembers everyone’s usual order.'],
      motive: ['She borrowed the teapot to make sure it was safe for the fete.'],
      conversations: [
        { id: 'teapot', label: 'The teapot', aliases: ['silver teapot'], response: ['I signed for it, but the mark on the card is only half the story. The repair paper says why.'] },
      ],
    },
    {
      id: 'pells', name: 'Mr Pells', placeId: 'antique-shop',
      description: ['The repairer keeps receipts in one pocket and biscuits in the other.'],
      motive: ['He wants the repaired teapot returned to the fete, polished and with no fuss.'],
      conversations: [
        { id: 'repair', label: 'The repair', aliases: ['teapot', 'polish'], response: ['The spout was loose. I repaired it for Mabel, then asked her to put it in the clean cupboard.'] },
      ],
    },
  ],
  items: [
    { id: 'signed-card', placeId: 'library', name: 'Signed borrowing card', description: ['A card bearing Mabel’s bold signature and the date of the fete.'] },
    { id: 'repair-ticket', placeId: 'post-office', name: 'Repair ticket', description: ['A ticket naming Mabel and a loose spout on the Silver Teapot.'] },
    { id: 'cupboard-key', placeId: 'antique-shop', name: 'Potting-shed key', description: ['A green cupboard key with “clean tools” scratched on its tag.'] },
    { id: 'silver-teapot', name: 'Silver Teapot', description: ['The polished fete teapot, now warm from the sun and sound at the spout.'] },
  ],
  clues: [
    { id: 'tea-order', placeId: 'tea-room', name: 'Mabel’s tea order', text: ['Mabel’s handwriting on today’s order matches the borrowed-object card.'] },
    { id: 'polish-sample', placeId: 'antique-shop', name: 'Polish sample', text: ['A clean spout and the matching ticket show the teapot was repaired, not stolen.'] },
    { id: 'cupboard-note', placeId: 'potting-shed', name: 'Cupboard note', text: ['The note says: repaired teapot, left in the clean cupboard for the fete helpers.'] },
  ],
  puzzles: [
    {
      id: 'prove-borrower', placeId: 'tea-room', family: 'compare-clues',
      prompt: ['Compare the signed card with the tea order to prove who borrowed the teapot.'],
      completion: ['The handwriting matches. Mabel signed for the Silver Teapot.'],
    },
    {
      id: 'prove-reason', placeId: 'antique-shop', family: 'compare-clues',
      prompt: ['Use the repair ticket to explain why Mabel borrowed the teapot.'],
      completion: ['Mabel borrowed it because its loose spout needed repairing before the fete.'],
    },
    {
      id: 'find-teapot', placeId: 'potting-shed', family: 'use-item',
      prompt: ['Open the clean cupboard with the shed key.'],
      completion: ['The cupboard opens. The Silver Teapot waits inside, repaired and polished.'],
    },
    {
      id: 'return-teapot', placeId: 'fete-tent', family: 'use-item',
      prompt: ['Return the Silver Teapot to its stand.'],
      completion: ['You put the Silver Teapot on its stand. The fete can begin without a whisper of theft.'],
    },
  ],
  optionalDiscoveries: [],
  plots: [
    {
      id: 'silver-teapot-short', name: 'The Silver Teapot Mystery',
      introduction: ['The Silver Teapot has vanished before the village fete. Mrs Finch asks you to prove who borrowed it, find why, recover it and return it before the judging begins.'],
      lengths: {
        short: {
          placeIds: ['village-green', 'tea-room', 'library', 'post-office', 'antique-shop', 'potting-shed', 'garden-path', 'fete-tent'],
          requiredStepIds: ['prove-borrower', 'prove-reason', 'find-teapot', 'return-teapot'],
        },
        medium: { placeIds: [], requiredStepIds: [] },
        long: { placeIds: [], requiredStepIds: [] },
      },
      dependencies: {
        'prove-borrower': [],
        'prove-reason': ['prove-borrower'],
        'find-teapot': ['prove-reason'],
        'return-teapot': ['find-teapot'],
      },
      endingIds: ['teapot-returned'],
    },
  ],
  endings: [
    {
      id: 'teapot-returned',
      conditions: {},
      text: ['Mabel borrowed the Silver Teapot to repair its loose spout. You found it in the clean cupboard and returned it to the fete stand. Mrs Finch opens the judging, while Mabel earns a scone for being honest.'],
    },
  ],
  solution: {
    steps: [
      { id: 'prove-borrower', placeId: 'tea-room', conditions: { itemsHeld: ['signed-card'], cluesRevealed: ['tea-order'] }, effects: [] },
      { id: 'prove-reason', placeId: 'antique-shop', conditions: { itemsHeld: ['repair-ticket'], cluesRevealed: ['polish-sample'], stepsDone: ['prove-borrower'] }, effects: [] },
      { id: 'find-teapot', placeId: 'potting-shed', conditions: { itemsHeld: ['cupboard-key'], cluesRevealed: ['cupboard-note'], stepsDone: ['prove-reason'] }, effects: [{ kind: 'give-item', itemId: 'silver-teapot' }] },
      { id: 'return-teapot', placeId: 'fete-tent', conditions: { itemsHeld: ['silver-teapot'], stepsDone: ['find-teapot'] }, effects: [] },
    ],
    goal: {
      placeId: 'fete-tent',
      conditions: { stepsDone: ['prove-borrower', 'prove-reason', 'find-teapot', 'return-teapot'] },
    },
  },
} as const satisfies ContentPack;

const silverTeapotWorld: AdventureWorld = {
  startPlaceId: silverTeapotPack.startPlaceId,
  places: silverTeapotPack.places.map(({ id }) => ({ id })),
  exits: silverTeapotPack.exits,
  items: silverTeapotPack.items.map(({ id, ...item }) =>
    'placeId' in item ? { id, placeId: item.placeId } : { id }),
  clues: silverTeapotPack.clues.map(({ id, ...clue }) =>
    'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
  solution: silverTeapotPack.solution,
};

const silverTeapot: FixedAdventure = {
  id: 'silver-teapot-short',
  shareWord: 'silverteapotshort',
  settings: silverTeapotSettings,
  pack: silverTeapotPack,
  world: silverTeapotWorld,
  plot: silverTeapotPack.plots[0],
  proof: {
    facts: [
      { id: 'mabel-borrowed', claim: 'Mabel borrowed the Silver Teapot.', sourceStepId: 'prove-borrower' },
      { id: 'spout-repair', claim: 'Mabel borrowed it to repair its loose spout.', sourceStepId: 'prove-reason' },
      { id: 'teapot-found', claim: 'The player found the repaired Silver Teapot.', sourceStepId: 'find-teapot' },
      { id: 'teapot-returned', claim: 'The player returned the Silver Teapot to the fete.', sourceStepId: 'return-teapot' },
    ],
    storyPurpose: {
      text: 'Resolve who borrowed the Silver Teapot, why, and its whereabouts.',
      factIds: ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
    },
    objective: {
      text: 'Prove who borrowed the Silver Teapot and why, find it and return it.',
      factIds: ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
    },
    ending: {
      text: 'Mabel borrowed it for a repair, and the player found and returned it.',
      factIds: ['mabel-borrowed', 'spout-repair', 'teapot-found', 'teapot-returned'],
    },
  },
};

const catalogue: readonly FixedAdventure[] = [silverTeapot, ...alteredRecordAdventures];
const validatedCatalogueEntries = new WeakSet<FixedAdventure>();

/**
 * Lists fixed Adventures available for one genre and length.
 *
 * @param genre - The player-selected genre.
 * @param length - The player-selected length.
 * @param excludedCatalogueId - A catalogue entry to leave out when another is available.
 * @returns Detached settings for every matching catalogue entry.
 */
export function fixedSettingsMatching(
  genre: AdventureGenre,
  length: AdventureLength,
  excludedCatalogueId?: string,
): readonly AdventureSettings[] {
  return catalogue
    .filter(({ settings }) =>
      settings.genre === genre
      && settings.length === length
      && settings.catalogueId !== excludedCatalogueId)
    .map(({ settings }) => ({ ...settings }));
}

/**
 * Selects the first fixed Adventure for a genre and length, if one is released.
 *
 * @param genre - The player-selected genre.
 * @param length - The player-selected length.
 * @param excludedCatalogueId - A catalogue entry to leave out when another is available.
 * @returns Settings for the matching catalogue entry, or undefined.
 */
export function fixedSettingsFor(
  genre: AdventureGenre,
  length: AdventureLength,
  excludedCatalogueId?: string,
): AdventureSettings | undefined {
  const [entry] = fixedSettingsMatching(genre, length, excludedCatalogueId);
  if (!entry) return undefined;
  return { ...entry };
}

/**
 * Resolves fixed settings to a complete catalogue entry.
 *
 * @param settings - Starting settings that carry a catalogue ID.
 * @returns A detached complete Adventure.
 * @throws RangeError if the catalogue ID or selected content is invalid.
 */
export function selectFixedAdventure(settings: AdventureSettings): FixedAdventure {
  const entry = catalogue.find(({ id }) => id === settings.catalogueId);
  if (!entry || entry.settings.genre !== settings.genre || entry.settings.length !== settings.length) {
    throw new RangeError('That fixed Adventure is not in the catalogue.');
  }
  if (!validatedCatalogueEntries.has(entry)) {
    validateFixedAdventure(entry);
    validatedCatalogueEntries.add(entry);
  }
  return structuredClone(entry);
}

/**
 * Finds the fixed catalogue entry represented by a new-format share word.
 *
 * @param input - A player-entered share word.
 * @returns Fixed Adventure settings, or undefined when the word is not fixed.
 */
export function fixedSettingsFromShareWord(input: string): AdventureSettings | undefined {
  const normalised = input.toLowerCase().replace(/[\s-]+/g, '');
  const entry = catalogue.find(({ shareWord }) => shareWord === normalised);
  return entry ? { ...entry.settings } : undefined;
}

/**
 * Checks the complete causal proof for one fixed catalogue entry.
 *
 * @param adventure - The complete world, story and machine-readable proof.
 * @throws RangeError if a Story claim can be reached without its required facts.
 */
export function validateFixedAdventure(adventure: FixedAdventure): void {
  validateWorld(adventure.world);
  if (adventure.pack.plots.find(({ id }) => id === adventure.plot.id) !== adventure.plot
    && JSON.stringify(adventure.pack.plots[0]) !== JSON.stringify(adventure.plot)) {
    throw new RangeError('The fixed plot does not belong to its content pack.');
  }
  const result = checkWinnability(adventure.world);
  if ('tooLarge' in result || !result.winnable) {
    throw new RangeError('The fixed Adventure is not winnable.');
  }

  const facts = new Map(adventure.proof.facts.map((fact) => [fact.id, fact]));
  if (facts.size !== adventure.proof.facts.length) {
    throw new RangeError('The Adventure proof has a repeated Story fact ID.');
  }
  const goalSteps = requiredGoalSteps(adventure.world);
  for (const fact of adventure.proof.facts) {
    const sourceStep = adventure.world.solution.steps.find(({ id }) => id === fact.sourceStepId);
    if (!sourceStep) {
      throw new RangeError(`The Story fact "${fact.id}" has no source step.`);
    }
    const explicitAction = (sourceStep.conditions.itemsHeld?.length ?? 0) > 0
      || sourceStep.choiceId !== undefined
      || sourceStep.effects.some(({ kind }) => kind === 'end-adventure');
    if (!explicitAction) {
      throw new RangeError(
        `The Story fact "${fact.id}" is not proved by an explicit player action.`,
      );
    }
    if (!goalSteps.has(fact.sourceStepId)) {
      throw new RangeError(`A winning route need not prove the Story fact "${fact.id}".`);
    }
    for (const entityRef of fact.entityRefs ?? []) {
      validateReachableEntity(adventure, entityRef);
    }
  }
  for (const [label, claim] of [
    ['Story purpose', adventure.proof.storyPurpose],
    ['Objective', adventure.proof.objective],
    ['Ending', adventure.proof.ending],
  ] as const) {
    if (!claim.text.trim()) {
      throw new RangeError('The Adventure proof contains an empty Story claim.');
    }
    for (const factId of claim.factIds) {
      if (!facts.has(factId)) {
        throw new RangeError(`A Story claim refers to the unknown fact "${factId}".`);
      }
    }
    for (const fact of adventure.proof.facts) {
      if (!claim.factIds.includes(fact.id)) {
        throw new RangeError(`The ${label} must require the Story fact "${fact.id}".`);
      }
    }

    const endingFactIds = new Set(adventure.proof.ending.factIds);
    const provedEntities = new Set(adventure.proof.facts
      .filter(({ id }) => endingFactIds.has(id))
      .flatMap(({ entityRefs = [] }) => entityRefs.map(entityReferenceKey)));
    for (const endingId of adventure.plot.endingIds) {
      const ending = adventure.pack.endings.find(({ id }) => id === endingId);
      for (const part of ending?.text ?? []) {
        if (typeof part === 'string' || provedEntities.has(entityReferenceKey(part))) continue;
        throw new RangeError(
          `The Ending names the ${part.kind} "${part.id}" without a supporting Story fact.`,
        );
      }
    }
  }
}

function requiredGoalSteps(world: AdventureWorld): ReadonlySet<string> {
  const required = new Set(world.solution.goal.conditions.stepsDone ?? []);
  const byId = new Map(world.solution.steps.map((step) => [step.id, step]));
  for (const stepId of required) {
    for (const dependency of byId.get(stepId)?.conditions.stepsDone ?? []) {
      required.add(dependency);
    }
  }
  return required;
}

function entityReferenceKey(reference: EntityReference): string {
  return `${reference.kind}:${reference.id}`;
}

function validateReachableEntity(
  adventure: FixedAdventure,
  reference: EntityReference,
): void {
  const { pack, world } = adventure;
  const places = new Set(world.places.map(({ id }) => id));
  const sourceExists = reference.kind === 'place'
    ? pack.places.some(({ id }) => id === reference.id) && places.has(reference.id)
    : reference.kind === 'character'
      ? pack.characters.some(({ id, placeId }) =>
        id === reference.id && places.has(placeId))
      : reference.kind === 'item'
        ? pack.items.some(({ id }) => id === reference.id)
          && (world.items.some(({ id, placeId }) =>
            id === reference.id && (placeId === undefined || places.has(placeId)))
            || world.solution.steps.some((step) =>
              step.effects.some((effect) =>
                effect.kind === 'give-item' && effect.itemId === reference.id)))
        : pack.clues.some(({ id }) => id === reference.id)
          && (world.clues.some(({ id, placeId }) =>
            id === reference.id && (placeId === undefined || places.has(placeId)))
            || world.solution.steps.some((step) =>
              step.effects.some((effect) =>
                effect.kind === 'reveal-clue' && effect.clueId === reference.id)));
  if (!sourceExists) {
    throw new RangeError(
      `The Story fact names an unreachable ${reference.kind} "${reference.id}".`,
    );
  }
}
