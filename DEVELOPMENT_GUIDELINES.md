# SquadStash — Development Guidelines

The working rules this project has actually followed across Milestones
6–7, written down so they stay consistent as new sessions/agents pick
up the work. See `AGENTS.md` for the short, standing-instruction version
of these rules aimed specifically at AI coding agents.

## Checkpoint-based workflow

- Work proceeds through the numbered milestones/checkpoints in
  `ROADMAP.md`, in sequence. A checkpoint's scope is set by explicit
  owner instruction, not inferred.
- Several related checkpoints may be authorized together as one
  "batch" (e.g. Milestone 7's Batches A/B/C each covered multiple
  checkpoints) when the owner explicitly groups them — prefer a
  coherent implementation batch over many tiny ones once scope is
  clear, to keep development moving.
- `PROJECT_STATUS.md` is updated after every checkpoint closes — not
  left to go stale until the next milestone.
- Roadmap *scope* (`ROADMAP.md`'s milestone list/sequence) changes only
  with explicit owner approval — never silently renumbered, reordered,
  or expanded (e.g. never add a 20th milestone to work around a
  classification question; see `FEATURE_BACKLOG.md`'s own handling of
  backlog items with no clean milestone fit).

## Before changing code

- Inspect the existing implementation first — reuse existing services,
  domain modules, components, and Firestore collections rather than
  duplicating them. (Checkpoint 7.8 reused `EmailVerificationBanner`,
  `requestPasswordReset`, and the existing profile-write functions
  rather than rebuilding any of them.)
- Preserve existing functionality and financial integrity. Changes to
  authentication/profile/account screens must not alter Trip financial
  write paths, membership permissions, or activity history — these are
  explicitly out of scope unless a checkpoint says otherwise.
- Firestore Rules changes are treated as security-sensitive by default:
  propose the exact change and get explicit approval before
  implementing, never widen an allowlist just to make a feature
  convenient.

## Testing and validation

- Run focused/targeted tests for whatever changed first, then the full
  client suite (`npm test`, with `--runInBand` for a true pass/fail
  exit code) as regression validation before considering a checkpoint
  done.
- **Report actual test counts and exit codes** — not "tests pass," but
  e.g. "70/70 suites, 1,600/1,600 tests, exit 0." A prior session in
  this project found that piping Jest's output through another command
  (e.g. `| tail`) silently captures the piped command's exit code, not
  Jest's own — always capture the exit code directly.
- Real Firebase SDK behavior (not just mocks) is checked via the
  dedicated local-emulator integration suites
  (`npm run test:trip-invitation-integration` and its three siblings),
  run whenever a change touches persistence or authorization behavior,
  never against production.
- The three warnings `npm run lint` currently reports
  (`app/(tabs)/buckets/index.tsx`: two missing-`useEffect`-dependency
  warnings, one `Array<T>` style warning) are pre-existing and
  unrelated to Milestone 7 — they are not this project's target of
  zero warnings, just a known, tracked baseline.

## Authorization boundaries

Require **explicit** owner authorization, not inferred from a prior
approval, before any of:
- Committing or pushing code.
- Deploying (Functions, Hosting, or any other target).
- Any production Firestore/Auth write, migration, or backfill.
- Any destructive operation (`git reset --hard`, force-push, deleting a
  branch, etc.).
- Installing or upgrading a dependency.
- Enabling a previously-inactive Firebase product (e.g. Storage).

## Security and privacy

- Never log, store, or expose credentials, passwords, or raw
  authentication error objects — log a fixed diagnostic string or the
  provider's own short error *code*, never the error object itself
  (Checkpoint 7.8's own review correction: `codeOf(e) || e` was replaced
  with `codeOf(e) || "unknown-error"` specifically because the `|| e`
  fallback could have logged a raw object containing a password or
  email).
- Client-side message-disclosure protection (e.g. identical
  wrong-password/unknown-email messages) is distinct from, and never a
  substitute for, Firebase's own server-side Email Enumeration
  Protection setting — never claim the latter is verified without
  actually checking the Firebase Console.
- Keep the private/public profile boundary intact: never add a field to
  `publicUsers`'s write allowlist that exposes email or financial data.

## Reporting milestone completion

- At the end of each milestone (not each checkpoint), record completion
  evidence — commit SHAs, test results, and a link to the relevant
  entries in `docs/milestones/README.md` — so later sessions can verify
  a milestone's claimed status against real evidence rather than taking
  it on faith.
- Distinguish **historically reported** completion (an earlier session's
  or the owner's own record of what was done) from **independently
  documented verification** (this session's own reproducible test/
  typecheck/lint/emulator evidence) — `PROJECT_STATUS.md` keeps these
  visibly separate rather than merging them into one unqualified
  "done."
