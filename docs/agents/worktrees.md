# Multi-session worktree preflight

Use this preflight before multi-session or multi-worktree work, and again when
continuing another session's work. It adds coordination checks; the general
branch, issue and commit rules remain in `CONTRIBUTING.md`.

1. **Identify the repository, branch and intended base.**
   Confirm the remote repository, current branch and base that the pull request
   will target. For dependent work, read the
   [pull request policy](pull-request-policy.md) rather than guessing from the
   branch name. Use a descriptive branch name that identifies the tracking
   issue or intended outcome, such as `fix/issue-220-parser-suggestions` or
   `integration/issues-214-215-216`. Rename an auto-generated name before
   implementation starts.

   **Complete when:** the repository, current branch and intended base are
   recorded in the owner session and all three match the tracking issue and PR
   dependency order.

2. **Verify the worktree state.**
   Run the repository's normal branch and clean-state checks. Stop on
   unexplained local changes instead of moving, hiding or assigning them to
   another session.

   **Complete when:** the current branch is identified as safe for the work and
   the worktree has no unexplained changes.

3. **Associate the pull request with its owner session.**
   Identify one session as the current writer and record the pull request URL
   there. If the pull request does not exist yet, record the tracking issue and
   the branch that the future pull request will own.

   **Complete when:** the owner session shows which branch and pull request, or
   future pull request, it controls, and no other session is presented as the
   current writer.

4. **Update from the current base.**
   Follow the [pull request policy](pull-request-policy.md) for the current
   focused stack step or intentionally designed integration branch. Resolve
   the update in this worktree before parallel work continues.

   **Complete when:** the branch contains the current intended base and the
   update has no unresolved merge or rebase state.

5. **Record a durable handoff before changing sessions or ownership.**
   Record the owner session, repository, branch, base, `HEAD`, pull request
   URL, worktree state, next action and checks run. Point to any uncommitted
   work without describing it as saved in Git.

   **Complete when:** another session can continue from that record without
   asking who owns the work, which base is current or what changed last.
