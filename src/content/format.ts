import type { Clue, Conditions, Exit, Goal, Item, Place, PuzzleStep } from '../adventure-world';

/** A name reference, resolved only from entities included in the adventure. */
export type EntityReference = {
  readonly kind: 'place' | 'character' | 'item' | 'clue';
  readonly id: string;
};

/** Literal prose interleaved with entity names; not executable interpolation. */
export type Prose = readonly (string | EntityReference)[];

/** Authored prose shown after its normal PlayState conditions match. */
export interface ConditionalProse {
  readonly conditions: Conditions;
  readonly text: Prose;
}

/** A visible detail the player can examine while at its authored Place. */
export interface ContentSceneDetail {
  readonly id: string;
  readonly name: string;
  readonly aliases?: readonly string[];
  readonly description: string;
  /** In-world explanation when the player tries to carry this detail away. */
  readonly nonCarryReason?: string;
  /** A Clue discovered by examining this detail, rather than by entering the Place. */
  readonly revealClueId?: string;
  /** Safe response when the player tries to read a non-document detail. */
  readonly readPrompt?: string;
}

/** A named Place whose description must remain true before and after puzzles. */
export interface ContentPlace extends Place {
  readonly name: string;
  readonly description: Prose;
  /** Later descriptions replace the opening prose after the matching progress. */
  readonly descriptionVariants?: readonly ConditionalProse[];
  /** Meaningful details explicitly authored as examinable parts of this Place. */
  readonly details?: readonly ContentSceneDetail[];
}

/** An authored topic that a character can discuss. */
export interface ConversationTopic {
  readonly id: string;
  readonly label: string;
  readonly aliases: readonly string[];
  readonly response: Prose;
  /** Later responses replace the base response after the matching progress. */
  readonly responseVariants?: readonly ConditionalProse[];
  /** The mutually exclusive world step completed when this topic is selected. */
  readonly choiceStepId?: string;
}

/** A neutral summary of testimony disclosed by one completed step. */
export interface CharacterTestimony {
  readonly sourceStepId: string;
  readonly summary: Prose;
}

/** A named character and the reason they take part in the story. */
export interface ContentCharacter {
  readonly id: string;
  readonly name: string;
  /** Other safe names the player can use once this Character is present. */
  readonly aliases?: readonly string[];
  readonly placeId: string;
  /** Other Places where this Character also appears. */
  readonly additionalPlaceIds?: readonly string[];
  readonly description: Prose;
  readonly motive: Prose;
  readonly conversations?: readonly ConversationTopic[];
  /** In-world reply when shown evidence has no specific authored response. */
  readonly evidenceFallback: string;
  /** Character replies to relevant evidence shown through the typed command. */
  readonly evidenceResponses?: readonly {
    readonly evidenceKind: 'item' | 'clue';
    readonly evidenceId: string;
    readonly response: string;
  }[];
  /** Only completed source steps may contribute summaries to People involved. */
  readonly testimony?: readonly CharacterTestimony[];
}

/** An item, either placed initially or awarded by a step. */
export interface ContentItem extends Item {
  readonly name: string;
  /** Other player-visible names accepted for this physical item. */
  readonly aliases?: readonly string[];
  readonly description: Prose;
  /** Full text read when taken and available while carried. */
  readonly reading?: Prose;
  /** False when this visible item is fixed in place and cannot be carried. */
  readonly carryable?: false;
  /** In-world reason a visible fixed object cannot be carried. */
  readonly nonCarryReason?: string;
  /** Evidence records exposed only when the item is inspected or read. */
  readonly revealClueIds?: readonly string[];
  /** True when this carried item displays the player's discovered Clues. */
  readonly recordsClues?: true;
}

/** A clue, either placed initially or revealed by a step. */
export interface ContentClue extends Clue {
  readonly name: string;
  /** Other safe names accepted after this Clue is discovered. */
  readonly aliases?: readonly string[];
  /** Short inspect summary when this Clue also has document text to read. */
  readonly description?: Prose;
  /** The authored evidence or document text available to read after discovery. */
  readonly text: Prose;
  /** Spoiler-safe explanation for the moment this Clue is found. */
  readonly discoveryText?: Prose;
  /** Visible source name used to attribute the recorded evidence. */
  readonly sourceName?: string;
}

/** Puzzle families describe the player's reasoning, not runtime command syntax. */
export type PuzzleFamily = 'use-item' | 'read-clue' | 'help-character' | 'compare-clues';

/** Show the prompt before completion, and completion text only after its step. */
export interface PuzzleTemplate extends Pick<PuzzleStep, 'id' | 'placeId'> {
  readonly family: PuzzleFamily;
  readonly prompt: Prose;
  readonly completion: Prose;
  /** Concrete comparison result shown when these records are compared. */
  readonly comparison?: Prose;
}

/** Optional actions use the same condition and effect rules as required puzzles. */
export interface OptionalDiscovery extends PuzzleTemplate {
  readonly choice: 'peaceful' | 'non-graphic-force' | 'discovery';
}

/** After the goal, use the last matching ending in the plot's ordered ending IDs. */
export interface ContentEnding {
  readonly id: string;
  readonly text: Prose;
  readonly conditions: Conditions;
}

/** Merge dependencies into local conditions; the goal requires every selected step. */
export interface PlotStructure {
  readonly id: string;
  readonly name: string;
  readonly introduction: Prose;
  readonly dependencies: Readonly<Record<string, readonly string[]>>;
  readonly endingIds: readonly string[];
}

/** Released authored data for one fixed content pack. */
export interface ContentPack {
  readonly genre: 'crime-mystery';
  readonly startPlaceId: string;
  readonly places: readonly ContentPlace[];
  readonly exits: readonly Exit[];
  readonly characters: readonly ContentCharacter[];
  readonly items: readonly ContentItem[];
  readonly clues: readonly ContentClue[];
  readonly puzzles: readonly PuzzleTemplate[];
  readonly optionalDiscoveries: readonly OptionalDiscovery[];
  readonly plots: readonly PlotStructure[];
  readonly endings: readonly ContentEnding[];
  readonly solution: {
    readonly steps: readonly PuzzleStep[];
    readonly goal: Goal;
  };
}
