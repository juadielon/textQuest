# Pull request policy

This is the authoritative policy for deciding how humans and coding agents
split work into pull requests. It applies from issue planning through review
and merge. Agent work does not get a different standard.

## Default to a focused PR stack

Split dependent outcomes into separate pull requests. Each pull request should
have one clear purpose, its own complete tests and documentation, and a direct
link to the issue or issues it implements.

For each stack:

1. Make the order and dependency links explicit in the tracking issue and each
   pull request.
2. Target the repository base branch with the first pull request.
3. Branch each dependent pull request from its predecessor. Target that
   predecessor's branch until the predecessor merges.
4. After the predecessor merges, retarget the next pull request to the
   resulting base branch and keep the dependency links current.

An issue may cover more than one logical step, but that does not make one
large pull request the default. Split by the independently reviewable outcome,
not by file count alone.

## When one integration PR is allowed

Use one integration pull request only when the tracking issue designs one
combined outcome across related layers before implementation starts. The issue
must state:

- the combined outcome and why the layers must land together;
- which layers and issues belong in the integration;
- the acceptance seam that proves those layers work as one outcome; and
- the release boundary, including what must be in the same release and what
  stays outside it.

The acceptance seam should name the observable contract, test or user flow
that joins the layers. The release boundary should prevent the integration
pull request from becoming a home for convenient but unrelated work.

A concern discovered after work starts is not enough to combine existing
pull requests. If the tracking issue did not establish the combined outcome,
acceptance seam and release boundary in advance, use a focused PR stack.

For example, an issue may deliberately combine parser, play-state and authored
content changes when the player-facing command flow is the acceptance seam and
save, deployment and visual redesign are outside the release boundary.

## Keep follow-up work separate

Put unrelated features, cleanup, refactors and follow-up bugs into another
issue and pull request. A review finding or newly found bug belongs in the
current pull request only when it is needed to meet that pull request's
predefined outcome or acceptance seam.

For an integration pull request, do not add work merely because it touches the
same files or seems easier to land together. Open or update a tracking issue,
define the new outcome and either add a later stack step or create a separate
follow-up branch and pull request. If a discovery changes the intended
integration boundary, stop and update the tracking issue before expanding the
implementation.

## Apply the same policy in planning and review

Issue authors, implementers and reviewers use these rules in the same way.
Humans and agents should not infer a preferred PR shape from branch name, work
size or convenience. They should point to the tracking issue and the explicit
policy decision.

During review, flag an integration pull request that lacks its agreed
up-front design. Reviewers may ask for a stack or require unrelated work to
leave the pull request. They should not split an intentionally designed
integration only because it crosses layers when the issue's acceptance seam
and release boundary remain valid.
