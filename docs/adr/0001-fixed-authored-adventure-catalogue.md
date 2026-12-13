# 0001: Select complete fixed authored Adventures

## Status

Accepted

## Context

The prototype Adventure generator independently chose a plot, Places, puzzle
placements and prose from authored parts. A mechanically winning route could
still fail to prove the visible Objective or a claim in the Ending. It also
required seed-derived words, large word lists and compatibility branches that
no released player depended on.

The game is still in development, so old development share words and saves do
not need a compatibility path.

## Decision

New authored content is selected only as one complete Adventure from a fixed
catalogue. The catalogue entry owns its settings, world, prose, plot, proof and
share identity. No seed, runtime placement or substitution changes a selected
entry.

The Silver Teapot run was the first entry. The first release pool now has five
cosy-mystery Scenario bundles: Silver Teapot, Jam-and-Jingles, Marmalade
Spoon, Bramble Bell and Borrowed Honey Ledger. Each bundle has separately
authored short, medium and long runs, for 15 fixed Adventures. Canonical words
such as `bramblebell-long` directly identify their catalogue entry. Input may
vary in case, spaces and hyphens, while emitted words are always lower-case and
hyphenated.

An Adventure proof names the required Story facts and the explicit step that
establishes each one. Every Story fact must be required by every winning route.
The Story purpose, Objective and Ending may claim only those proved facts.
Catalogue validation fails during selection or testing when this causal chain
does not hold. Displayed Ending prose is also linked to its supporting Story
facts, so unsupported plain text cannot pass beside a valid fact list.

There is no generated stream. Light fantasy and science fiction are explicitly
deferred until complete fixed Adventures exist for them. Saves contain the
catalogue ID, genre and length, and reject seed-only development records.
Share words and links store the same canonical catalogue word.

## Consequences

- Story and mechanics can be reviewed as one complete authored Adventure.
- A new entry needs a full proof, winnability check and deterministic share ID.
- Fixed runs have a smaller pool, but each Adventure's evidence and Ending are
  coherent before release.
- The first 15-run pool needs one independent blind playtest per Scenario
  bundle before it is treated as release-complete. Issue #132 stays open with
  that evidence pending; automated proof and play checks do not satisfy it.
- Compatible substitutions and route-changing choices remain separate work.
- Catalogue identities must remain stable after release because they become
  the contract for fixed shares and saves. Existing development words and saves
  do not need a migration. This accepted decision supersedes later release
  checklists that ask generated prototype shares or saves to remain readable.
