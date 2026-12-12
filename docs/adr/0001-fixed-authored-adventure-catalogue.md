# 0001: Select complete fixed authored Adventures

## Status

Accepted

## Context

The prototype Adventure generator independently chooses a plot, Places, puzzle
placements and prose from authored parts. That makes the mechanics repeatable,
but a mechanically winning route can still fail to prove the visible Objective
or a claim in the Ending.

The first release slice also has no publicly shared Adventure. It can establish
a simpler identity format for complete authored runs without claiming that a
prototype seed can describe a new fixed run.

## Decision

New authored content is selected as one complete Adventure from a fixed
catalogue. The catalogue entry owns its settings, world, prose, plot, proof and
share identity. A selected entry is not changed by a seed, placed items or
runtime substitution.

The Silver Teapot run was the first entry. The first release pool now has five
cosy-mystery Scenario bundles: Silver Teapot, Jam-and-Jingles, Marmalade
Spoon, Bramble Bell and Borrowed Honey Ledger. Each bundle has separately
authored short, medium and long runs, for 15 fixed Adventures. Canonical words
such as `bramblebelllong` directly identify their catalogue entry; they are
not interpreted as a seed and length pair.

An Adventure proof names the required Story facts and the explicit step that
establishes each one. Every Story fact must be required by every winning route.
The Story purpose, Objective and Ending may claim only those proved facts.
Catalogue validation fails during selection or testing when this causal chain
does not hold. Displayed Ending prose is also linked to its supporting Story
facts, so unsupported plain text cannot pass beside a valid fact list.

The existing generated stream remains available for other genre and length
choices during this slice. Existing save records without a catalogue ID still
validate and replay through that stream. New fixed saves retain their catalogue
ID, so released saves resume the same complete authored run. Fixed share words
use the new catalogue format; prototype seed words are not used to reinterpret
them.

## Consequences

- Story and mechanics can be reviewed as one complete authored Adventure.
- A new entry needs a full proof, winnability check and deterministic share ID.
- Fixed runs have a smaller pool than generated prototypes, but their evidence
  and Ending are coherent before release.
- The first 15-run pool needs one independent blind playtest per Scenario
  bundle before it is treated as release-complete.
- Compatible substitutions and route-changing choices remain separate work.
- The catalogue identity must remain pinned after release. It is now the
  compatibility contract for fixed shares and saves.
