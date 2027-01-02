import type { AdventureWorld } from './adventure-world';
import type { AdventureEndingProof } from './adventure-proof';
import type { ContentPack, EntityReference, PlotStructure } from './content/format';
import { checkWinnability, validateWorld } from './winnability';

/** A Story fact supported by one explicit player-completed step. */
export interface AdventureStoryFact {
  readonly id: string;
  readonly claim: string;
  readonly sourceStepId: string;
  /** Other explicit routes that establish the same fact. */
  readonly alternateStepIds?: readonly string[];
  /** The spoiler-safe question answered by this fact. */
  readonly question?: string;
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
  /** Choice-backed facts used only to prove conditional presentation variants. */
  readonly consequenceFacts?: readonly AdventureStoryFact[];
  readonly storyPurpose: AdventureClaim;
  readonly objective: AdventureClaim;
  /** Proof for the plot's first Ending. */
  readonly ending: AdventureEndingProof;
  /** Proofs for any later condition-selected Ending variants. */
  readonly endingVariants?: readonly AdventureEndingProof[];
}

/** The complete deterministic content and proof for one authored Adventure. */
export interface AuthoredAdventure {
  readonly id: string;
  readonly pack: ContentPack;
  readonly world: AdventureWorld;
  readonly plot: PlotStructure;
  readonly proof: AdventureProof;
}

/**
 * Checks the complete causal proof for one private or fixed authored Adventure.
 *
 * @param adventure - The complete world, story and machine-readable proof.
 * @throws RangeError if a Story claim is unreachable or unsupported.
 */
export function validateAuthoredAdventure(adventure: AuthoredAdventure): void {
  validateWorld(adventure.world);
  if (adventure.pack.plots.find(({ id }) => id === adventure.plot.id) !== adventure.plot
    && JSON.stringify(adventure.pack.plots[0]) !== JSON.stringify(adventure.plot)) {
    throw new RangeError('The fixed plot does not belong to its content pack.');
  }
  const endingConditions = adventure.plot.endingIds.flatMap((endingId) => {
    const ending = adventure.pack.endings.find(({ id }) => id === endingId);
    return ending ? [ending.conditions] : [];
  });
  const result = checkWinnability(adventure.world, endingConditions);
  if ('tooLarge' in result || !result.winnable) {
    throw new RangeError('The fixed Adventure is not winnable.');
  }
  if (result.canGetStuck) {
    throw new RangeError(
      'An ordinary action can leave the fixed Adventure in a Blocked state.',
    );
  }

  const stepsById = new Map(adventure.world.solution.steps.map((step) => [step.id, step]));
  const worldEvidenceIds = {
    item: new Set(adventure.world.items.map(({ id }) => id)),
    clue: new Set(adventure.world.clues.map(({ id }) => id)),
  };
  const evidenceIds = {
    item: new Set(adventure.pack.items
      .filter(({ id }) => worldEvidenceIds.item.has(id))
      .map(({ id }) => id)),
    clue: new Set(adventure.pack.clues
      .filter(({ id }) => worldEvidenceIds.clue.has(id))
      .map(({ id }) => id)),
  };
  const useTargetIds = {
    place: new Set(adventure.world.places.map(({ id }) => id)),
    exit: new Set(adventure.world.exits.map(({ id }) => id)),
    item: evidenceIds.item,
    clue: evidenceIds.clue,
    object: new Set(adventure.pack.places.flatMap(({ details = [] }) => details.map(
      ({ id }) => id,
    ))),
    person: new Set(adventure.pack.characters.map(({ id }) => id)),
  };
  for (const step of adventure.world.solution.steps) {
    if (step.useTarget && !useTargetIds[step.useTarget.kind].has(step.useTarget.id)) {
      throw new RangeError(
        `The use target for "${step.id}" needs known authored text and a player-facing target.`,
      );
    }
  }
  const conversationChoiceSteps = new Set<string>();
  for (const character of adventure.pack.characters) {
    if (character.evidenceFallback.trim() === '') {
      throw new RangeError(
        `The Character "${character.id}" needs an authored reply for other evidence.`,
      );
    }
    for (const response of character.evidenceResponses ?? []) {
      if (!evidenceIds[response.evidenceKind].has(response.evidenceId)
        || response.response.trim() === '') {
        throw new RangeError(
          `The evidence response for "${character.id}" needs known evidence and player-facing text.`,
        );
      }
    }
    for (const topic of character.conversations ?? []) {
      if (topic.choiceStepId === undefined) continue;
      const step = stepsById.get(topic.choiceStepId);
      if (!step?.choiceId || step.placeId !== character.placeId) {
        throw new RangeError(
          `The Conversation topic "${topic.id}" does not select a local mutually exclusive step.`,
        );
      }
      conversationChoiceSteps.add(step.id);
    }
    for (const testimony of character.testimony ?? []) {
      if (!conversationChoiceSteps.has(testimony.sourceStepId)) {
        throw new RangeError(
          `The testimony for "${character.id}" does not come from a disclosed Conversation choice.`,
        );
      }
    }
  }

  const facts = new Map(adventure.proof.facts.map((fact) => [fact.id, fact]));
  if (facts.size !== adventure.proof.facts.length) {
    throw new RangeError('The Adventure proof has a repeated Story fact ID.');
  }
  const consequenceFacts = adventure.proof.consequenceFacts ?? [];
  const consequenceFactsById = new Map(consequenceFacts.map((fact) => [fact.id, fact]));
  const proofFacts = new Map([...facts, ...consequenceFacts.map(
    (fact) => [fact.id, fact] as const,
  )]);
  if (proofFacts.size !== adventure.proof.facts.length + consequenceFacts.length) {
    throw new RangeError('The Adventure proof has a repeated Story fact ID.');
  }
  const goalSteps = requiredGoalSteps(adventure.world);
  const readableClueIds = new Set([
    ...adventure.world.clues.filter(({ requiresExamination }) => requiresExamination)
      .map(({ id }) => id),
    ...adventure.world.items.flatMap(({ revealClueIds = [] }) => revealClueIds),
  ]);
  const provesReadAction = (step: (typeof adventure.world.solution.steps)[number]) =>
    (step.conditions.cluesRevealed ?? []).some((id) => readableClueIds.has(id))
    && (step.conditions.itemsHeld?.length ?? 0) >= 0;
  for (const fact of adventure.proof.facts) {
    if (!fact.question?.trim() || !fact.question.trim().endsWith('?')) {
      throw new RangeError(`The Story fact "${fact.id}" needs an open question.`);
    }
    const sourceStep = adventure.world.solution.steps.find(({ id }) => id === fact.sourceStepId);
    if (!sourceStep) {
      throw new RangeError(`The Story fact "${fact.id}" has no source step.`);
    }
    const explicitAction = provesReadAction(sourceStep)
      || (sourceStep.conditions.itemsHeld?.length ?? 0) > 0
      || sourceStep.choiceId !== undefined
      || sourceStep.effects.some(({ kind }) => kind === 'end-adventure');
    if (!explicitAction) {
      throw new RangeError(
        `The Story fact "${fact.id}" is not proved by an explicit player action.`,
      );
    }
    const goalGroup = (adventure.world.solution.goal.conditions.oneOfStepsDone ?? [])
      .find((group) => group.includes(fact.sourceStepId));
    if (!goalGroup && (fact.alternateStepIds?.length ?? 0) > 0) {
      throw new RangeError(
        `The Story fact "${fact.id}" needs one goal group for its proof routes.`,
      );
    }
    for (const stepId of fact.alternateStepIds ?? []) {
      const alternateStep = stepsById.get(stepId);
      if (!alternateStep) {
        throw new RangeError(
          `The Story fact "${fact.id}" has an unknown alternate source step.`,
        );
      }
      const explicitAlternateAction =
        provesReadAction(alternateStep)
        || (alternateStep.conditions.itemsHeld?.length ?? 0) > 0
        || alternateStep.choiceId !== undefined
        || alternateStep.effects.some(({ kind }) => kind === 'end-adventure');
      if (!explicitAlternateAction) {
        throw new RangeError(
          `The Story fact "${fact.id}" has an automatic alternate proof route.`,
        );
      }
      if (!goalGroup?.includes(stepId)) {
        throw new RangeError(
          `The Story fact "${fact.id}" alternate route is not interchangeable in the goal.`,
        );
      }
    }
    const proofStepIds = [fact.sourceStepId, ...fact.alternateStepIds ?? []];
    if (!goalGroup
      ? !goalSteps.has(fact.sourceStepId)
      : !proofStepIds.every((stepId) => goalGroup.includes(stepId))) {
      throw new RangeError(`A winning route need not prove the Story fact "${fact.id}".`);
    }
    for (const entityRef of fact.entityRefs ?? []) {
      validateReachableEntity(adventure, entityRef);
    }
    for (const entityRef of entityReferencesNamedIn(adventure, fact.claim)) {
      validateReachableEntity(adventure, entityRef);
    }
  }
  for (const fact of consequenceFacts) {
    const sourceStep = stepsById.get(fact.sourceStepId);
    if (!sourceStep?.choiceId) {
      throw new RangeError(
        `The consequence Story fact "${fact.id}" must come from a choice step.`,
      );
    }
    for (const entityRef of fact.entityRefs ?? []) {
      validateReachableEntity(adventure, entityRef);
    }
    for (const entityRef of entityReferencesNamedIn(adventure, fact.claim)) {
      validateReachableEntity(adventure, entityRef);
    }
  }
  for (const [label, claim] of [
    ['Story purpose', adventure.proof.storyPurpose],
    ['Objective', adventure.proof.objective],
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
  }

  const endingProofs = [adventure.proof.ending, ...(adventure.proof.endingVariants ?? [])];
  if (endingProofs.length !== adventure.plot.endingIds.length
    || endingProofs.some(({ endingId }) => !adventure.plot.endingIds.includes(endingId))
    || new Set(endingProofs.map(({ endingId }) => endingId)).size !== endingProofs.length) {
    throw new RangeError('Every plot Ending needs one distinct linked proof.');
  }
  const linkedConsequenceFactIds = new Set<string>();
  for (const endingProof of endingProofs) {
    const ending = adventure.pack.endings.find(({ id }) => id === endingProof.endingId);
    if (!ending) {
      throw new RangeError('The Ending proof refers to unknown authored text.');
    }
    const endingChoiceStepIds = new Set(
      (ending.conditions.stepsDone ?? []).filter((id) =>
        stepsById.get(id)?.choiceId !== undefined),
    );
    for (const choiceId of ending.conditions.choicesMade ?? []) {
      for (const step of adventure.world.solution.steps) {
        if (step.choiceId === choiceId) endingChoiceStepIds.add(step.id);
      }
    }
    const endingLinkedFactIds = new Set<string>();
    const linkedTreatmentFactIds = new Set<string>();
    for (let index = 0; index < ending.text.length; index += 1) {
      const part = ending.text[index];
      const proofPart = endingProof.parts[index];
      const factIds = proofPart?.factIds ?? [];
      const prose = typeof part === 'string' ? part : '';
      if (proofPart && !factIds.length) {
        throw new RangeError('Every displayed Ending part must link to a Story fact.');
      }
      for (const factId of factIds) {
        const fact = consequenceFactsById.get(factId);
        if (fact && (!endingChoiceStepIds.has(fact.sourceStepId)
          || !prose.toLocaleLowerCase().includes(fact.claim.toLocaleLowerCase()))) {
          throw new RangeError(
            'Ending treatment claims must link a choice consequence Story fact.',
          );
        }
      }
      for (const fact of consequenceFacts) {
        if (endingChoiceStepIds.has(fact.sourceStepId)
          && prose.toLocaleLowerCase().includes(fact.claim.toLocaleLowerCase())) {
          if (!factIds.includes(fact.id)) {
            throw new RangeError(
              'Ending treatment claims must link a choice consequence Story fact.',
            );
          }
          linkedTreatmentFactIds.add(fact.id);
        }
      }
      const provedEntities = new Set(factIds.flatMap((factId) => {
        const fact = proofFacts.get(factId);
        if (!fact) {
          throw new RangeError(`A Story claim refers to the unknown fact "${factId}".`);
        }
        endingLinkedFactIds.add(factId);
        return [
          ...(fact.entityRefs ?? []).map(entityReferenceKey),
          ...entityReferencesNamedIn(adventure, fact.claim).map(entityReferenceKey),
        ];
      }));
      const namedEntities = typeof part === 'string'
        ? entityReferencesNamedIn(adventure, part)
        : [part];
      for (const reference of namedEntities) {
        if (!provedEntities.has(entityReferenceKey(reference))) {
          throw new RangeError(
            `The Ending names the ${reference.kind} "${reference.id}" without a supporting Story fact.`,
          );
        }
      }
      if (proofPart && !sameProsePart(proofPart.prose, part)) {
        throw new RangeError('The displayed Ending is not backed by a linked proof claim.');
      }
    }
    if (endingChoiceStepIds.size && !linkedTreatmentFactIds.size) {
      throw new RangeError(
        'Ending treatment claims must link a choice consequence Story fact.',
      );
    }
    for (const factId of linkedTreatmentFactIds) {
      linkedConsequenceFactIds.add(factId);
    }
    if (endingProof.parts.length !== ending.text.length) {
      throw new RangeError('The displayed Ending is not backed by a linked proof claim.');
    }
    const isFailureEnding = adventure.world.solution.endings
      ?.some((candidate) =>
        candidate.id === endingProof.endingId && candidate.outcome === 'failure');
    if (isFailureEnding) continue;
    for (const fact of adventure.proof.facts) {
      if (!endingLinkedFactIds.has(fact.id)) {
        throw new RangeError(`The Ending must require the Story fact "${fact.id}".`);
      }
    }
  }
  for (const fact of consequenceFacts) {
    if (!linkedConsequenceFactIds.has(fact.id)) {
      throw new RangeError(
        `The consequence Story fact "${fact.id}" is not linked to a displayed Ending.`,
      );
    }
  }
}

/** Compares literal prose and entity references without relying on object identity. */
function sameProsePart(left: string | EntityReference, right: string | EntityReference): boolean {
  return typeof left === 'string' || typeof right === 'string'
    ? left === right
    : left.kind === right.kind && left.id === right.id;
}

function requiredGoalSteps(world: AdventureWorld): ReadonlySet<string> {
  const required = new Set([
    ...(world.solution.goal.conditions.stepsDone ?? []),
    ...(world.solution.goal.conditions.oneOfStepsDone ?? []).flat(),
  ]);
  const byId = new Map(world.solution.steps.map((step) => [step.id, step]));
  for (const stepId of required) {
    const conditions = byId.get(stepId)?.conditions;
    for (const dependency of [
      ...(conditions?.stepsDone ?? []),
      ...(conditions?.oneOfStepsDone ?? []).flat(),
    ]) {
      required.add(dependency);
    }
  }
  return required;
}

function entityReferenceKey(reference: EntityReference): string {
  return `${reference.kind}:${reference.id}`;
}

function entityReferencesNamedIn(
  adventure: AuthoredAdventure,
  text: string,
): readonly EntityReference[] {
  const references: EntityReference[] = [];
  const { pack } = adventure;
  const add = (kind: EntityReference['kind'], entries: readonly { id: string; name: string }[]) => {
    for (const entry of entries) {
      if (text.toLocaleLowerCase().includes(entry.name.toLocaleLowerCase())) {
        references.push({ kind, id: entry.id });
      }
    }
  };
  add('place', pack.places);
  add('character', pack.characters);
  add('item', pack.items);
  add('clue', pack.clues);
  return references;
}

function validateReachableEntity(
  adventure: AuthoredAdventure,
  reference: EntityReference,
): void {
  const { pack, world } = adventure;
  const places = reachablePlaceIds(world);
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
              places.has(step.placeId) && step.effects.some((effect) =>
                effect.kind === 'give-item' && effect.itemId === reference.id)))
        : pack.clues.some(({ id }) => id === reference.id)
          && (world.clues.some(({ id, placeId }) =>
            id === reference.id && (placeId === undefined || places.has(placeId)))
            || world.solution.steps.some((step) =>
              places.has(step.placeId) && step.effects.some((effect) =>
                effect.kind === 'reveal-clue' && effect.clueId === reference.id)));
  if (!sourceExists) {
    throw new RangeError(
      `The Story fact names an unreachable ${reference.kind} "${reference.id}".`,
    );
  }
}

function reachablePlaceIds(world: AdventureWorld): ReadonlySet<string> {
  const reachable = new Set([world.startPlaceId]);
  const exitsByPlace = new Map<string, string[]>();
  for (const exit of world.exits) {
    const destinations = exitsByPlace.get(exit.fromPlaceId) ?? [];
    destinations.push(exit.toPlaceId);
    exitsByPlace.set(exit.fromPlaceId, destinations);
  }
  for (const placeId of reachable) {
    for (const destination of exitsByPlace.get(placeId) ?? []) {
      reachable.add(destination);
    }
  }
  return reachable;
}
