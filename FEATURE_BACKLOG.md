# SquadStash — Feature Backlog

Known deferred features and future improvements, each associated with
the closest-fitting existing milestone from `ROADMAP.md` where the fit
is reasonably clear from that milestone's name and current scope. This
file does not add a 20th milestone and does not alter the approved
19-milestone sequence or numbering. Where no existing milestone is a
clear fit, that is stated explicitly rather than guessed.

## Simplified, automatically populated, customizable Trip Terms
**Milestone:** 6 (Member Management & Invitations), extending Checkpoint
6.3 ("Trip Terms creation and management" — already shipped, per
`ROADMAP.md`). Trip Terms already exists as a manual, owner-published
feature (`publishTripTerms`, `tripTerms`/`tripTermsCurrent`
collections); this item is about reducing manual entry and adding
customization, a refinement of that already-shipped checkpoint, not new
milestone scope.

## Shared savings Buckets between users
**Milestone:** 8 (Finish the Main App Experience), Checkpoint 8.4
("Buckets" — per `ROADMAP.md`'s now-recovered Source 2 content).
Personal Buckets (Milestone 3) and Trip-scoped shared finance
(Milestones 4–6) both exist; a Bucket shared between specific users
outside a Trip context is new scope within that same checkpoint.
**Flagged by the owner as required before private beta** — see
`PROJECT_STATUS.md`'s blockers if/when a beta date is set.

## Reinviting former Trip members and safe rejoining
**Milestone:** 6 (Member Management & Invitations), extending Checkpoint
6.7 ("Member removal / leave Trip architecture" — already shipped, per
`ROADMAP.md`/`docs/architecture/TRIP_PERMISSIONS.md`'s 6.7A/6.7B1/6.7C).
Current membership departure and invitation (6.1/6.2) mechanics exist;
this is a clear extension of that same checkpoint family, not new
milestone scope.

## Real profile photo uploads with secure Firebase Storage
**Milestone:** 7 (Complete Account Experience), Checkpoint 7.5's
original ambition. **Scoped proposal already on record** (Batch B
report): requires `expo-image-picker` (new dependency), Firebase
Storage console activation, a new `storage.rules` file, and extending
`photoURL` handling to accept real Storage URLs alongside the existing
preset-color scheme (`src/domain/avatar.ts`). Not implemented. Not
activated. Needs explicit owner approval before any of those four
sub-steps.

## Notification settings
**Milestone:** 7 (Complete Account Experience), Checkpoint 7.8
("Account, notification, privacy, and security settings" — per
`ROADMAP.md`'s now-recovered Source 2 content, this was always part of
7.8's intended scope, not a separate milestone). Not implemented in
this batch: no notification infrastructure (push, email digest, or
in-app) exists anywhere in the current implementation yet to attach a
settings surface to — Milestone 8.13 ("Notifications Center") is where
that infrastructure itself is expected to be built; this backlog item
is the *settings* for it, deferred until that infrastructure exists.

## Additional privacy settings
**Milestone:** 7 (Complete Account Experience), Checkpoint 7.8, same
reasoning as notification settings above — explicitly part of 7.8's
original scope per the recovered source, not yet implemented beyond
the existing public/private profile boundary (`users/{uid}` private,
`publicUsers/{uid}` public, enforced by `firestore.rules`). Needs scope
definition (what additional privacy controls, beyond the existing
boundary, are actually wanted) before implementation.

## Secure email address changes
**Milestone:** 7 (Complete Account Experience). Explicitly deferred
from Checkpoint 7.8 ("Do not introduce email-changing functionality
without a separately reviewed verification and identity-consistency
approach") — the reauthentication pattern built for 7.8's password
change (`reauthenticateCurrentUser`) is directly reusable, but the
identity-consistency question (syncing Firebase Auth email with the
private `users/{uid}.email` field, and handling the verification-reset
that an email change triggers) needs its own dedicated review.

## Account and onboarding visual refinement
**Milestone:** 7 (Complete Account Experience), checkpoints 7.4–7.8 —
all currently functional but minimally styled (plain `react-native-paper`
Card/Button layouts). Deferred since Batch B's report; still deferred
as of 7.8.

## Native-device smoke verification
**Milestone:** 7 (Complete Account Experience), carried since Batch A.
Blocked by an Expo Go SDK mismatch (installed project SDK 54 vs. the
Expo Go client's SDK 58), not by any code issue. Needs either a
development build or an SDK-compatible Expo Go version to unblock —
owner decision.

## Interest-earning and investment-enabled Buckets
**Milestone:** 13 (Financial Platform) — now confirmed, not a guess:
`ROADMAP.md`'s recovered checkpoint list for Milestone 13 explicitly
covers a real double-entry ledger, banking/custodial partner, and a
real Shared Trip Wallet (13.2/13.4/13.7), the same real-money
infrastructure an interest-earning or investment-enabled Bucket would
require. Milestone 13 is itself explicitly marked optional/non-blocking
for SquadStash's launch in the recovered source. **Explicitly subject to
financial, regulatory, security, technical, and partner feasibility**
before any
implementation is even scoped — this is a product/legal decision, not
an engineering one, and is the same category of open question
`docs/audits/SQUADSTASH_REPOSITORY_AUDIT_2026-08-01.md` already raised
against the separate, long-horizon master spec (financial partner
selection, legal entity, user-funds ownership model) — those master-spec
open questions are NOT re-litigated here; this entry exists only to keep
the plain feature idea tracked in this roadmap's own backlog.
