# textQuest

textQuest is a browser-based text adventure that gives players a story purpose,
lets them explore a deterministic world and solve its puzzles through authored
characters and discoveries.

## Language

**Adventure**:
A complete playable authored story run with a world, a player objective and an
ending.

**Authored story**:
One complete deterministic story selected from a stable catalogue. Its world,
proof, story and private identity do not change at runtime.

**Private story ID**:
The stable `story-*` identity used inside one authored story and its save
data. It is not a share word, link token or parseable player-facing selection
code.

**Story card metadata**:
The spoiler-safe title, description, genre label and qualitative length shown
when a player selects a story. It does not include minutes or a public story
code.

**Qualitative length**:
One of **Brief**, **Standard** or **Immersive**. It describes a story's intended
scale without exposing a number of minutes or steps.

**Scenario bundle**:
The authored coherence boundary for one complete story. It owns the Story purpose,
Objective, Places, Characters, Clues, required actions, Story facts and Ending.
_Avoid_: Pack of parts

**Story fact**:
An atomic result established by a Clue, a completed step or a player choice.
Several Story facts can support one Objective or Ending.
_Avoid_: Hint, story detail

**Adventure proof**:
The hidden machine-readable links from Story facts to the Story purpose,
Objective and each displayed Ending prose part. The displayed Ending must match
the linked prose and name only supported entities.
_Avoid_: Ending summary

**Outcome condition**:
The Story facts and player state that entitle an Ending.
_Avoid_: Ending flag

**Story purpose**:
The player-facing problem or reason for taking part in an **Adventure**.
_Avoid_: Premise, plot summary

**Objective**:
The main goal derived from the **Story purpose** that remains visible during an
**Adventure**.
_Avoid_: Task, puzzle goal

**Optional discovery**:
A discoverable detail or reward that adds to an **Adventure** without changing
its main **Objective**.
_Avoid_: Side quest, optional puzzle

**Character**:
A named person in an **Adventure** who can be examined or spoken to.
_Avoid_: NPC, persona

**Suspect**:
A **Character** the player can blame for the central crime. A suspect can be
innocent even when one **Clue** seems to point towards them.
_Avoid_: Possible culprit

**Conversation**:
Player interaction with a **Character**, using the person's discovered name or
an authored alias.

**Clue**:
Evidence discovered through an action or a puzzle effect.
_Avoid_: Hint, information

**Item chain**:
A sequence in which items are combined or used with a target to reveal a
**Clue**, open a route or establish a **Story fact**.
_Avoid_: Fetch quest, crafting recipe

**Evidence route**:
One in-game sequence of actions and testimony that supports a Story fact. A
critical Story fact can have more than one **Evidence route** without making
the fact itself optional.
_Avoid_: Alternate solution

**Required proof**:
The complete set of **Story facts** needed for a successful conclusion. Finding
an optional discovery does not count towards this set.
_Avoid_: All evidence

**Accusation**:
The player's final choice of a **Suspect** after reaching the conclusion. It
succeeds only when it selects the responsible **Character** and the player has
the **Required proof**.
_Avoid_: Conclusion, blame

**Hint**:
Optional player-requested progress help based on the player's discovered state.
Its three stages name the next requirement, point to a useful discovered
target, then give one action that works in that state. It must not reveal a
hidden target, the responsible Character or the Ending.

**Parser suggestion**:
A complete deterministic command offered to recover from one refused typed
command. It keeps the attempted action and target kind where possible, uses
only names available in the current state and succeeds when entered unchanged.
It is not general progress help and is not a request to find another action.

**Blocked state**:
An accidental non-Ending state from which no valid sequence can complete the
**Objective**. An authored failure Ending with a recovery point is deliberate
and recoverable, so it is not a **Blocked state**.
