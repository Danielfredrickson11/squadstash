# SquadStash — Project Status

**This is the authoritative live progress tracker** — if this file and
`ROADMAP.md` ever disagree about current checkpoint status, this file
governs. Update it after every checkpoint, and keep `ROADMAP.md`'s own
per-milestone status lines synchronized with it whenever a checkpoint's
status changes (a short edit there, not a full rewrite). For milestone
scope/sequence (which does not change often), see `ROADMAP.md`; this
file is for "where are we right now."

Last updated: 2026-12-13 (roadmap reconciliation following Checkpoint
7.8 closure).

## Current milestone and checkpoint

**Milestone 7 — Complete Account Experience**, checkpoint **7.8
(Account Settings and Password Management) — complete and verified.**

**Next authorized development step: Checkpoint 7.9 — Safe Account
Deletion.** Not started. No work on it is authorized until explicitly
requested.

## Branch and most recent verified commit

- Branch: `claude/milestone-3-personal-savings-mvp`
- Most recent verified commit: `a346e1b26f7938aef8c01a3770a271bec9bbbfa6`
  ("Add secure account settings and password management")
- Pushed to `origin`, local/remote HEAD parity confirmed at that commit.

## Completed checkpoints (Milestone 7)

| Checkpoint | Scope | Commit |
|---|---|---|
| 7.1 | Sign-up / login | `df6763c` (Batch A) |
| 7.2 | Forgot / reset password | `df6763c` (Batch A) |
| 7.3 | Email verification | `df6763c` (Batch A) |
| 7.4 | First-time onboarding | `265bad6` (Batch B) |
| 7.5 | User profile and avatar — **complete for preset-color avatars and display name; real profile photo uploads deferred** (see `FEATURE_BACKLOG.md`) | `265bad6` (Batch B) |
| 7.6 | Edit profile | `265bad6` (Batch B) |
| 7.7 | Limited Trip member profiles | `265bad6` (Batch B) |
| 7.8 | Account settings screen, in-app password change with reauthentication, reused email verification/logout, security-corrected error logging, scrolling/keyboard fixes — **complete for this scope; notification settings, additional privacy settings, and security settings beyond password change deferred** (see `FEATURE_BACKLOG.md`) | `a346e1b` (Batch C) |

Milestones 1–6: **complete, now reconciled against both the recovered
historical roadmap sources and current repository evidence** (see
`ROADMAP.md` for the full per-milestone detail). Notably, Milestone 6's
checkpoints 6.7–6.9 and Milestone 5's "5C Production Rollout Phase F"
were still marked incomplete in the historical sources themselves
(dated 2026-10-26/11-07) but are confirmed complete by current
repository evidence (`docs/architecture/TRIP_PERMISSIONS.md`'s
6.7A/6.7B1/6.7C/6.8–6.8D, and this session's own prior 6.9B1/6.9B2
production verification) — the roadmap now reflects that reconciled
status, not the stale historical checkbox.

## In-progress checkpoints

None. 7.8 is closed; 7.9 has not been started.

## Dependencies and blockers

- **7.9 (Safe Account Deletion)** will need its own authorization and
  scope definition before any implementation begins — not yet requested.
- **Real profile photo uploads** (Checkpoint 7.5's original ambition)
  remain blocked on a scoped Firebase Storage proposal (new dependency +
  Storage activation + new Storage Rules) that has not been approved —
  see `FEATURE_BACKLOG.md`.
- **Resolved:** the two historical roadmap source files were located
  (combined into `SquadStash_Historical_Roadmap_Sources.md`) and read
  in full on 2026-12-13. `ROADMAP.md` now carries the full recovered
  checkpoint detail for Milestones 1–19 and the parallel Jarvis track.
  Remaining gaps are listed in that file's own "Remaining historical
  gaps" section — narrower than before, but not zero (e.g., no written
  record yet connects "5C Production Rollout Phase F" to "6.9B1/6.9B2"
  beyond a reasonable inference).

## Deferred functionality (not implemented — do not report as complete)

- Notification settings
- Additional privacy settings
- Secure email address changes
- Real profile photo uploads (Firebase Storage)
- Account deletion (Checkpoint 7.9)
- Final visual/UI redesign of account and onboarding screens
- Native-device (physical/simulator) smoke verification — Expo Go SDK
  mismatch with the project's installed SDK 54 has blocked this since
  Batch A; web-based manual verification has substituted for it so far.

Full detail and milestone association: `FEATURE_BACKLOG.md`.

## Recent verification results

**Automated (Checkpoint 7.8, Batch C, commit `a346e1b`):**
- Full client test suite, `--runInBand`: **70/70 suites, 1,600/1,600
  tests, exit 0.**
- Settings screen suite: 10/10, exit 0.
- Change Password screen suite: 20/20, exit 0.
- Typecheck: exit 0.
- Lint: exit 0 (3 pre-existing, unrelated warnings — see
  `DEVELOPMENT_GUIDELINES.md` for what they are).
- `git diff --check`: exit 0.
- Local Firebase emulator integration (Trip invitations, real
  Auth/Firestore/Functions emulators, prior to the 7.8 commit and not
  re-run since — no persistence/authorization-affecting change
  occurred after it): 21/21, exit 0.

**Manual (web, Checkpoint 7.8 authorized scope only — owner-performed,
reported, not independently re-verified by this process):**
- Settings navigation and scrolling; all lower controls reachable.
- Duplicate email verification banner removed.
- Account information and authoritative app version displayed.
- Incorrect current password rejected; short/mismatched new passwords
  rejected.
- Successful password change; logout and login with the new password.
- Actual Firebase password-reset email delivery.

**Production:** No production mutations have been performed as part of
Batch A/B/C. Earlier Milestone 6 production smoke tests (member
departure, owner-removes-member) were performed and verified read-only
against production in an earlier session — see the relevant
`docs/audits/MULTI_MEMBER_PRODUCTION_ROLLOUT_PREFLIGHT_*.md` documents.

**Important distinction:** "historically reported as complete"
(Milestones 1–6's original checkpoint-level claims, as written in the
two recovered historical source documents) is a prior record, not this
session's own test-by-test re-verification of every individual
checkpoint from 2026-08 through 2026-10. Where current repository
evidence was checked directly against a specific claim (file structure,
test counts, `TRIP_PERMISSIONS.md`'s own frozen status, this session's
own 6.9B1/6.9B2 work), that reconciliation is recorded in `ROADMAP.md`
per-milestone. "Independently documented verification" (the automated
results below) is this session's own direct, reproducible evidence for
Milestone 7's own batches, captured at the time each was built.

## Exact next authorized step

Await explicit authorization to begin **Checkpoint 7.9 — Safe Account
Deletion**, or any other owner-directed work. No implementation,
commits, pushes, deployments, or production writes are authorized
without that explicit instruction.
