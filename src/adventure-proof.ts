import type { ContentEnding, EntityReference } from './content/format';

/** One displayed Ending part and the Story facts that support it. */
export interface AdventureEndingProofPart {
  readonly prose: string | EntityReference;
  readonly factIds: readonly string[];
}

/** Links the displayed Ending prose to the Story facts that support it. */
export interface AdventureEndingProof {
  readonly endingId: string;
  readonly parts: readonly AdventureEndingProofPart[];
}

/**
 * Links every displayed part of an Ending to its supporting Story facts.
 *
 * @param ending - The authored Ending shown after a successful run.
 * @param factIds - The Story facts that support the Ending.
 * @returns One proof link per displayed prose part.
 */
export function linkEndingProof(
  ending: ContentEnding,
  factIds: readonly string[],
): AdventureEndingProof {
  return {
    endingId: ending.id,
    parts: ending.text.map((prose) => ({
      prose: typeof prose === 'string' ? prose : { ...prose },
      factIds: [...factIds],
    })),
  };
}
