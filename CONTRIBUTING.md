# Contributing to textQuest

Thanks for helping with textQuest. Keep changes easy to understand and
straightforward to review.

## Before you start

1. Read the [roadmap](ROADMAP.md) to see what is planned.
2. Search the repository's issues for existing work.
3. Open or update an issue before starting a new task. Explain the problem or
   goal and how we will know it is done.
4. Link work to issues and note any issue it depends on.

Use the repository's bug, feature and task templates. Do not guess at missing
facts. Ask for them when they affect the work.

## Keep changes focused

- Follow the
  [pull request policy](docs/agents/pull-request-policy.md) when choosing
  focused dependent pull requests or an intentionally designed integration
  pull request.
- Make one clear change at a time. Include its related tests and documentation.
- Around 200–400 changed lines of hand-written code is a prompt to consider
  splitting a pull request. It is guidance, not a hard limit. Do not remove
  needed tests or make a broken change just to stay under it.
- Call out large content files and generated lockfiles so reviewers know what
  to focus on.
- Do not mix unrelated changes.

## Keep story identity explicit

The game selects one complete authored Adventure from the private catalogue.
Its stable `story-*` ID identifies the exact entry inside implementation and
save data; it is not a public selection or sharing code. A change at the save
boundary must test deterministic replay against that exact entry. Old
catalogue and development saves need no compatibility.

The private crime mystery has a human acceptance gate. Keep the release
playtest requirement open until an independent blind player records the result.
Automated proof and winnability coverage in `private-crime-mystery.test.ts`,
private save/play boundary coverage in `private-story-boundary.test.ts`, and
replay coverage in `play-screen.test.ts` and `saves.test.ts` do not replace that
evidence.

## Branch workflow

Before editing, check the current branch and verify the worktree is clean. If
the checkout is on `main`, create or switch to a dedicated feature or
integration branch. Make edits, commits and pushes on that branch, never
directly on `main`. If the branch name or worktree state is unclear, stop and
report the conflict.

## Commit messages

Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>[optional scope]: <clear description>
```

Use `feat` for a new feature and `fix` for a bug fix. Other useful types
include `docs`, `build`, `test`, `refactor`, `ci` and `chore`. Keep each commit
about one logical step, and say what changed in its description. Add a short
body when the reason or impact is not clear from the title.

Examples:

```text
docs: explain the planned game and current status
feat(parser): accept natural investigation forms
fix(saves): keep existing progress when an import is invalid
```

Reference related issues in the commit body, for example:

```text
Refs: #12
```

Use `Closes #12` only when the pull request fully completes that issue. Mark a
breaking change with `!` after the type or scope, or describe it in a
`BREAKING CHANGE:` footer.

Every commit must use a readable body with real paragraphs. Do not use `n`,
backslash-newline text or other escaped newline markers in a commit body.
After committing, inspect `git log -1 --format="%s%n%n%b"` and confirm the
title, body and issue reference are readable before pushing. Add a follow-up
commit instead of amending a commit that has already been shared.

Commit each coherent step after its relevant checks. Review what is staged
before committing. Do not amend or rewrite commits that have already been
shared.

## Docker-only development

Run project tools, dependency installation, app servers, builds and tests in
Docker. Do not install Node.js, npm or project dependencies on the host. Use
Docker volumes for downloaded packages and build caches where needed.

Install dependencies and run the checks in containers:

```sh
docker compose run --rm app npm ci
docker compose run --rm app npm run lint
docker compose run --rm app npm test
docker compose run --rm app npm run build
```

Vitest uses four workers by default and parallelises test files, not individual
tests. Keep independent slow checks in separate files so one long file does not
leave the other workers idle. Reuse stable fixtures instead of repeating an
expensive search, and scale mocked limits in the test where the exact
production-size fixture adds runtime without adding coverage.

Use one worker only as an exception when the Docker host is constrained:

```sh
docker compose run --rm app npm test -- --maxWorkers=1
```

ESLint checks all TypeScript in `src/`, including tests. See the README for
the development server and the linter's TypeScript version requirements.
Report the exact commands and results in the pull request.

## Line endings

The repository stores text files with LF line endings. `.gitattributes`
controls what Git stores, and `.editorconfig` gives editors the same rule.
These repository files take priority over a contributor's personal editor or
Git settings.

Optional personal Git settings can prevent a local checkout from writing CRLF
into the Git index:

```sh
# Linux and macOS
git config --global core.autocrlf input

# Windows
git config --global core.autocrlf true
```

Keep the repository rules in place even when the global setting differs. Check
`git diff --check` before committing if an editor or checkout reports line
ending changes.

## Unit tests

Every code change must include a unit test that checks the behaviour it
changes. Add the test in the same change as the code.

For a bug fix, add a regression test that shows the bug before the fix and
passes after it. Update existing tests when behaviour changes. A successful
build, lint check or browser smoke test does not replace a unit test.

Run the unit tests in Docker. Do not mark a code change complete until its
unit tests pass. If you cannot write a unit test for a proposed code change,
stop and explain the problem before continuing.

## Code documentation

Give every new or changed export a short TSDoc comment (`/** ... */`) in
Australian English. Say what it is for, and note any parameters, return
value, errors and rules that must not change. Keep it brief and update it
when behaviour changes.

## Pull requests

Use the pull request template. A good pull request:

- Has one clear purpose and links the issue it works on.
- Explains what changed and why in plain language.
- Lists only checks that were actually run, including the Docker command and
  result.
- Includes the ESLint check: `docker compose run --rm app npm run lint`.
- Includes passing unit tests for every code change, or says `N/A` only when
  the pull request changes no code.
- Notes changes to README, roadmap, saved Adventures and shared Adventure
  compatibility when relevant.
- Includes screenshots for meaningful browser interface changes when useful.
- Says what remains unfinished rather than implying the whole roadmap is
  complete.

Push the branch and open a pull request when each logical step is complete
and its checks pass. This is the agreed project workflow; do not wait until
the whole game is finished. Keep later features in separate branches and
pull requests. Fixes needed for the same review belong in its existing pull
request.

Copilot agents must run the `code-review` skill in
`.github/skills/code-review/SKILL.md` before opening a pull request, and fix
or explain what it finds. It checks the change against these rules and reports
problems without editing anything. Its report helps the reviewer but does not
replace human approval.

For dependency bases, links, retargeting and intentional integration pull
requests, follow the
[pull request policy](docs/agents/pull-request-policy.md). Do not merge pull
requests automatically; leave them for approval.

## Writing

Use simple, natural Australian English in documentation, issues, commits,
pull requests, game text and error messages. Prefer short sentences and
concrete words. Explain technical terms when readers need them. Avoid filler,
robotic phrasing and claims that the game does not yet support.

Keep the README and roadmap in step with the code. Clearly label planned,
in-progress and working features. Never expose a player's personal save or
private details in an issue.
