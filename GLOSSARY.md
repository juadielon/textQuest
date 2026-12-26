# textQuest

textQuest is a browser-based text adventure that gives players a story purpose,
lets them explore a deterministic world and solve its puzzles through authored
characters and discoveries.

## Language

**Adventure**:
A complete playable story run with settings, a world, a length, a player objective
and an ending.

**Fixed Adventure**:
One complete authored **Adventure** selected from a stable catalogue. Its
Scenario, world, proof, story and identity do not change at runtime.

**Private story ID**:
The stable `story-*` identity used inside one authored story and intended for
save data after private-save migration. It is not a share word, link token or
parseable player-facing selection code.

**Story card metadata**:
The spoiler-safe title, description, genre label and qualitative length shown
when a player selects a story. It does not include minutes or a public story
code.

**Qualitative length**:
One of **Brief**, **Standard** or **Immersive**. It describes a story's intended
scale without exposing a number of minutes or steps.

**Share word**:
The readable, lower-case, hyphenated identity for one **Fixed Adventure**, such
as `silverteapot-short`. Input may vary in case, spaces and hyphens, but output
always uses the canonical form.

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

**Conversation**:
Player interaction with a **Character**, using the person's discovered name or
an authored alias.

**Clue**:
Evidence discovered through an action or a puzzle effect.
_Avoid_: Hint, information

**Evidence route**:
One in-game sequence of actions and testimony that supports a Story fact. A
critical Story fact can have more than one **Evidence route** without making
the fact itself optional.
_Avoid_: Alternate solution

**Hint**:
Optional player-requested help based on the player's discovered state. It must
not reveal hidden solutions.

**Random genre selection**:
The available fixed Adventure chosen at random when a player starts a new
Adventure. It currently selects from cosy mysteries because light fantasy and
science fiction are deferred. The selection avoids the immediately previous fixed Adventure when another
run is available.
_Avoid_: Surprise me
