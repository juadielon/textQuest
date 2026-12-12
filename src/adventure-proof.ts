import type { EntityReference } from './content/format';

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
 * Creates an independently authored proof part for displayed Ending prose.
 *
 * @param endingId - The authored Ending ID shown after a successful run.
 * @param prose - The exact prose that the player will see.
 * @param factIds - The Story facts that support the Ending.
 * @returns A proof for the single displayed Ending part.
 */
export function linkEndingProof(
  endingId: string,
  proseOrParts: string | EntityReference | readonly AdventureEndingProofPart[],
  factIds?: readonly string[],
): AdventureEndingProof {
  if (factIds === undefined) {
    const parts = proseOrParts as readonly AdventureEndingProofPart[];
    return {
      endingId,
      parts: parts.map((part) => ({
        prose: typeof part.prose === 'string' ? part.prose : { ...part.prose },
        factIds: [...part.factIds],
      })),
    };
  }
  const prose = proseOrParts as string | EntityReference;
  return {
    endingId,
    parts: [{
      prose: typeof prose === 'string' ? prose : { ...prose },
      factIds: [...factIds],
    }],
  };
}
