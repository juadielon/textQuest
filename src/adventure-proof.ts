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
 * @param parts - The exact prose parts and Story facts backing each one.
 * @returns A detached proof for every displayed Ending part.
 */
export function linkEndingProof(
  endingId: string,
  parts: readonly AdventureEndingProofPart[],
): AdventureEndingProof {
  return {
    endingId,
    parts: parts.map((part) => ({
      prose: typeof part.prose === 'string' ? part.prose : { ...part.prose },
      factIds: [...part.factIds],
    })),
  };
}
