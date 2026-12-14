# SquadStash — AI Agent Instructions

Read this before starting any work in this repository. It is the
shared source of truth for AI coding agents working on SquadStash —
`CLAUDE.md` is a short pointer to this file, not a separate rule set.

## Read first, in this order

1. `PROJECT_STATUS.md` — what checkpoint is actually in progress right
   now, and the exact next authorized step. Do not assume the next
   unchecked item in `ROADMAP.md` is authorized; it is not, until the
   owner says so.
2. `ROADMAP.md` — milestone scope and sequence. Note its own "Recovery
   status" section before treating any milestone 8–19 description as
   more than a name.
3. `ARCHITECTURE.md` — current implemented architecture, with pointers
   to deeper references (`docs/architecture/TRIP_PERMISSIONS.md`, etc.)
   where they exist. Do not duplicate what's already documented there.
4. `DEVELOPMENT_GUIDELINES.md` — the actual working rules this project
   follows. Follow them.
5. `FEATURE_BACKLOG.md` — before proposing new scope, check whether it's
   already a known, deferred item.

## Non-negotiable boundaries

- **Owner approval is required**, not assumed, before: committing,
  pushing, deploying, any production write/migration/backfill, any
  destructive git operation, installing/upgrading a dependency, or
  activating a previously-inactive Firebase product (e.g. Storage).
  A prior approval for one checkpoint does not carry forward to the
  next.
- **Checkpoint governance**: implement only what the current,
  explicitly-authorized checkpoint asks for. Do not reopen or
  reimplement an already-completed checkpoint without identifying a
  genuine regression. Do not silently expand `ROADMAP.md`'s scope or
  renumber its milestones.
- **Security boundaries**: never weaken a Firestore/Storage Rule to
  make a feature easier to build. Propose the exact change and wait for
  approval instead. Never log, store, or expose a password, credential,
  or raw authentication error object — see `DEVELOPMENT_GUIDELINES.md`'s
  security section for the specific pattern already corrected once in
  this repo (`codeOf(e) || e` → `codeOf(e) || "unknown-error"`).
- **Financial integrity**: never touch a Trip financial write path,
  membership permission check, or activity-history mechanism as a side
  effect of unrelated work (e.g. account/profile/settings changes).
  These are protected by `firestore.rules` and the trusted Cloud
  Functions in `functions/src/callables/` for a reason.
- **Testing discipline**: report actual test counts and exit codes,
  captured directly (never via a pipe that could swallow the real exit
  code). Preserve existing tests; strengthening or extending them is
  fine, deleting or weakening them to make something pass is not.

## After finishing a checkpoint

Update `PROJECT_STATUS.md` with what changed, the actual
test/typecheck/lint/integration results, and the exact next authorized
step. At the end of a full milestone, also add an entry to
`docs/milestones/README.md`.
