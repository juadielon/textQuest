/*
 * The data model for an adventure's world: places, exits, items, clues,
 * puzzle steps and the goal. IDs are plain strings and must be unique within
 * their own kind.
 */

/** A location the player can visit. */
export interface Place {
  /** Unique place ID. */
  readonly id: string;
}

/** A one-way path from one place to another. Add a second exit for a return path. */
export interface Exit {
  /** Unique exit ID. */
  readonly id: string;
  /** The place the exit leads from. */
  readonly fromPlaceId: string;
  /** The place the exit leads to. */
  readonly toPlaceId: string;
  /** Whether the exit starts locked. An `unlock-exit` effect opens it. */
  readonly locked: boolean;
}

/** Something the player can carry. */
export interface Item {
  /** Unique item ID. */
  readonly id: string;
  /** Where the item starts. Leave it out if only a puzzle step gives it. */
  readonly placeId?: string;
  /** False when the visible object is fixed in the world and cannot be carried. */
  readonly carryable?: false;
  /** Clues made readable by inspecting this item in place or while carrying it. */
  readonly revealClueIds?: readonly string[];
  /** True when this carried item displays the player's discovered Clues. */
  readonly recordsClues?: true;
}

/** A piece of information that helps solve a puzzle. */
export interface Clue {
  /** Unique clue ID. */
  readonly id: string;
  /** Where the clue is found. Leave it out if only a puzzle step reveals it. */
  readonly placeId?: string;
  /** True when a physical record must be explicitly examined or read. */
  readonly requiresExamination?: true;
}

/** What must be true before something can happen. Every listed ID is required. */
export interface Conditions {
  /** Items the player must be carrying. */
  readonly itemsHeld?: readonly string[];
  /** Places the player must have visited. */
  readonly placesVisited?: readonly string[];
  /** Puzzle steps that must be done. */
  readonly stepsDone?: readonly string[];
  /**
   * Groups of interchangeable steps. At least one step in every group must
   * be done.
   */
  readonly oneOfStepsDone?: readonly (readonly string[])[];
  /** Clues the player must have found. */
  readonly cluesRevealed?: readonly string[];
  /** Mutually exclusive choice groups that the player must have answered. */
  readonly choicesMade?: readonly string[];
}

/**
 * A change a puzzle step makes to the world when it's done.
 *
 * @remarks
 * `end-adventure` ends the adventure straight away
 * with one of the world's {@link Ending | endings}.
 */
export type Effect =
  | { readonly kind: 'unlock-exit'; readonly exitId: string }
  | { readonly kind: 'give-item'; readonly itemId: string }
  | { readonly kind: 'reveal-clue'; readonly clueId: string }
  | {
    readonly kind: 'end-adventure';
    readonly endingId: string;
    /** Conditions that select this Ending; otherwise the fallback is used. */
    readonly conditions?: Conditions;
    /** Failure or alternate Ending used when the conditions do not hold. */
    readonly otherwiseEndingId?: string;
  };

/** An action the player can complete once its conditions are met. */
export interface PuzzleStep {
  /** Unique step ID. */
  readonly id: string;
  /** Where the player must be to do the step. */
  readonly placeId: string;
  /** What must be true first. */
  readonly conditions: Conditions;
  /** What happens when the step is done. */
  readonly effects: readonly Effect[];
  /** The one carried item that starts this step. Defaults to every required item. */
  readonly useItemId?: string;
  /** The exact target required when a carried item performs this step. */
  readonly useTarget?: {
    readonly kind: 'place' | 'exit' | 'item' | 'clue' | 'object' | 'person';
    readonly id: string;
  };
  /** The natural player verb a Hint should suggest for this carried-item action. */
  readonly useVerb?: 'compare' | 'use';
  /** True when this Step completes a required Item chain and leads Hint progress. */
  readonly itemChain?: true;
  /** Clear in-world feedback when an earlier Step blocks this action. */
  readonly blockedUseMessage?: string;
  /**
   * Steps that share a choice ID are mutually
   * exclusive: once one is done, the others can never be done. Each choice
   * needs at least two steps.
   */
  readonly choiceId?: string;
  /** True when the choice cannot be undone and needs a recovery point first. */
  readonly irreversible?: true;
  /** True when the choice creates a recovery point but remains undoable. */
  readonly recoveryPoint?: true;
  /** Exact retired command accepted only while replaying an existing save. */
  readonly legacyCommand?: string;
}

/**
 * A way an adventure can end early through an
 * `end-adventure` effect. Reaching the goal is always a win as well.
 *
 * @remarks
 * This is engine data only. It is separate from the authored ending text in
 * content packs, which is chosen after the goal.
 */
export interface Ending {
  /** Unique ending ID. */
  readonly id: string;
  /**
   * A `win` finishes the adventure successfully. A `failure` must be
   * recoverable: the player returns to just before the step that caused it.
   */
  readonly outcome: 'win' | 'failure';
}

/** How the player wins: reach the place once the conditions are met. */
export interface Goal {
  /** The place where the adventure can be won. */
  readonly placeId: string;
  /** What must be true to win there. */
  readonly conditions: Conditions;
}

/**
 * A whole adventure world.
 *
 * @remarks
 * `solution` holds puzzle answers. Keep it separate from anything the player
 * sees, so hints and suggestions never give answers away.
 *
 * Worlds support mutually exclusive choices and early endings.
 * Play accepts a world only when every ending is a win.
 */
export interface AdventureWorld {
  /** Where the player begins. */
  readonly startPlaceId: string;
  /** Every place in the world. */
  readonly places: readonly Place[];
  /** Every exit between places. */
  readonly exits: readonly Exit[];
  /** Every item in the world. */
  readonly items: readonly Item[];
  /** Every clue in the world. */
  readonly clues: readonly Clue[];
  /** The puzzle steps and goal. Don't show this to the player. */
  readonly solution: {
    readonly steps: readonly PuzzleStep[];
    readonly goal: Goal;
    /** Endings that steps can lead to. */
    readonly endings?: readonly Ending[];
  };
}
