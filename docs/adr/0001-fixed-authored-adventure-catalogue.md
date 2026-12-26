# 0001: Keep authored Adventures complete and deterministic

## Status

Accepted

## Context

The prototype Adventure generator independently chose a plot, Places, puzzle
placements and prose from authored parts. A mechanically winning route could
still fail to prove the visible Objective or a claim in the Ending. The later
fixed-catalogue release pool also accumulated length variants and public
identities that the one-story product no longer uses.

The game is still in development, so retired development catalogue records and
saves do not need a compatibility path.

## Decision

New authored content is selected only as one complete Adventure from a private
catalogue. The entry owns its player-facing metadata, stable `story-*` ID,
world, prose, plot and proof. The ID is internal save data, not a public
selection or sharing code. No seed, runtime placement or substitution changes
a selected entry.

An Adventure proof names the required Story facts and the explicit step that
establishes each one. Every Story fact must be required by every winning route.
The Story purpose, Objective and Ending may claim only those proved facts.
Catalogue validation fails during selection or testing when this causal chain
does not hold. Displayed Ending prose is also linked to its supporting Story
facts, so unsupported plain text cannot pass beside a valid fact list.

There is no generated stream, public share word or public story link. The
current release contains one crime mystery labelled Standard. Saves contain its
private story ID and accepted command history, and reject records outside the
current format.

## Consequences

- Story and mechanics can be reviewed as one complete authored Adventure.
- A new entry needs a full proof and winnability check.
- A one-story release has a smaller pool, but its evidence and Ending are
  coherent before release.
- The private story needs one independent blind playtest before it is treated
  as release-complete; automated proof and play checks do not satisfy it.
- Compatible substitutions and route-changing choices remain separate work.
- The private story identity must remain stable after release because it is the
  contract for save replay. Retired catalogue words and saves do not need a
  migration.
