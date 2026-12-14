# SquadStash — Architecture Overview

Documents the **currently implemented** architecture, based on
repository evidence (source code, `firestore.rules`, `firebase.json`,
`package.json`) as of commit `a346e1b`. This file indexes and
summarizes; where a dedicated, actively-maintained reference already
exists for a subsystem, this file points to it rather than duplicating
or risking drift from it.

## Stack

- **React Native (Expo SDK 54)**, Expo Router (file-based navigation,
  typed routes enabled).
- **TypeScript** throughout the client and Cloud Functions.
- **Firebase**: Authentication, Firestore, Cloud Functions (trusted
  callables), no Storage activation yet (see "Not yet implemented"
  below).
- **react-native-paper** for UI components.
- **Jest** (`jest-expo` preset) for unit/component tests, plus four
  dedicated Jest configs for real local-emulator integration suites
  (`jest.integration.config.js` and three siblings) and a Firestore
  Rules-only suite (`jest.rules.config.js`).

## Client/server split

- **Firestore Rules** (`firestore.rules`) enforce most read/write
  authorization directly — e.g. a user may only write their own
  `users/{uid}` and `publicUsers/{uid}` documents, with a field
  allowlist on `publicUsers` writes.
- **Trusted Cloud Functions** (`functions/src/callables/`) own every
  write that needs server-side invariants beyond what Rules alone can
  express: `createBucket`, `createTrip`, `createTripInvitation`,
  `acceptTripInvitation`, `declineTripInvitation`, `cancelTripInvitation`,
  `getTripInvitationPreview`, `lookupUserByEmail`, `publishTripTerms`,
  `recordSavingsTransaction`, `recordTripExpense`/`reverseTripExpense`,
  `recordSharedStashExpense`/`reverseSharedStashExpense`,
  `recordTripSettlement`/`reverseTripSettlement`, `leaveTrip`,
  `removeTripMember`.
- Neither Rules nor Functions were modified by Milestone 7 Batches A–C
  (account/profile/settings work) — all of it operates within the
  pre-existing `users`/`publicUsers` write allowlists.

## Public and private profile boundary

- `users/{uid}` — **private**: full read/write restricted to the
  document's own owner (`request.auth.uid == uid`), no field
  allowlist (the owner may write any field). Holds email,
  `createdAt`/`updatedAt`, and (since Checkpoint 7.4)
  `onboardingCompletedAt`.
- `publicUsers/{uid}` — **public**: readable by any signed-in user;
  writable only by its own owner, and only to an explicit field
  allowlist (`uid`, `displayName`, `photoURL`, `updatedAt` — notably
  `email`/`emailLower` and `createdAt` are permanently excluded, per
  `docs/audits/SQUADSTASH_REPOSITORY_AUDIT_2026-08-01.md`'s SEC-003
  finding and its own fix history).
- `src/contexts/AuthContext.tsx` is the single live source every screen
  reads `profile` (the private doc, via `onSnapshot`) and
  `emailVerified`/`user` (Firebase Auth) from — a Firestore write's
  local-cache update reaches every subscribing screen immediately,
  which is why Edit Profile and Settings need no manual "refresh"
  plumbing.
- Avatar personalization (`src/domain/avatar.ts`) uses a fixed 8-color
  preset scheme encoded as an ordinary string in the existing
  `photoURL` field (`preset:N`) — chosen specifically so it fits the
  existing Rules allowlist with zero Rules change, while real photo
  uploads (a genuine URL) remain a separate, deferred, Storage-dependent
  proposal (see `FEATURE_BACKLOG.md`).

## Trip membership, permissions, and activity history

**Authoritative reference:** `docs/architecture/TRIP_PERMISSIONS.md`
(actively maintained, versioned through real checkpoints 6.6→6.8D — not
duplicated here). Summary: Trip membership is determined *only* from
`Trip.ownerId`/`Trip.memberIds`; no other collection is ever consulted
for "is this uid a current member." `isTripOwner`
(`src/domain/tripPermissions.ts`) and `deriveCurrentMemberUids`
(`src/domain/expenseSubmission.ts`) are the two pure, shared helpers
every screen uses — never a duplicated inline formula.

Milestone 7 Checkpoint 7.7 (Trip member profiles) reuses this exact
model for its own authorization: a viewer sees a Trip member's limited
public profile only when both the viewer and the target uid are current
members of that specific Trip, re-derived from the same
`deriveCurrentMemberUids`, never a new membership source.

## Personal savings and Trip financial models

- **Personal Buckets** (`buckets/{bucketId}`): individual savings
  categories, tracked via `savingsTransactions/{transactionId}`,
  written only through the trusted `recordSavingsTransaction` callable.
- **Shared Stash** (Trip-level pooled spending): ownership tracked via
  `tripMemberOwnership/{ownershipId}`, `tripOwnershipAllocations/{allocationId}`,
  with migration/reconciliation state in
  `tripOwnershipMigrationState/{tripId}` and
  `tripOwnershipReconciliationAttempts/{attemptId}` — this ownership
  model has its own migration history (frozen 5C-era checkpoints) and
  is not re-derived from any other collection.
- **Expenses and settlements**: `tripExpenses/{expenseId}` +
  `tripExpenseSplits/{splitDocumentId}` for shared/out-of-pocket expense
  tracking, `tripExpenseBalances/{balanceId}` for the social balance
  aggregate, `tripSettlements/{settlementId}` for recorded settlements —
  every write and reversal goes through its own matching trusted
  callable (`recordTripExpense`/`reverseTripExpense`,
  `recordSharedStashExpense`/`reverseSharedStashExpense`,
  `recordTripSettlement`/`reverseTripSettlement`), never a direct client
  write.
- **Membership activity history**:
  `tripMembershipActivity/{activityId}` (deterministic, append-only
  activity log) and `tripMembershipDepartures/{departureId}` (departure
  audit trail) — both read-only from the client, written only as a side
  effect of the trusted membership callables.
- **Membership acceptance record**: `tripMembershipAcceptances/{acceptanceId}`
  records *how* a member joined; per `TRIP_PERMISSIONS.md`, this is
  never consulted as a *current*-membership source, only as history.

## Financial transaction integrity and idempotency

Every financial write callable accepts a client-generated idempotency
key (e.g. `clientRequestId` on `createTrip`) and is designed to
"exact-replay" safely — a retried request with the same key produces
the same result rather than a duplicate side effect. This pattern
(and its reconciliation/recovery tooling) predates Milestone 7 and is
unchanged by it; see the `docs/audits/MULTI_MEMBER_*PREFLIGHT*.md`
documents for its own verification history, indexed in
`docs/milestones/README.md`.

## Not yet implemented

- **Firebase Storage**: no `storage` block in `firebase.json`, no
  `storage.rules` file, no `firebase/storage` import anywhere in the
  client. Real photo uploads are blocked on this — see
  `FEATURE_BACKLOG.md`.
- **Account deletion** (Checkpoint 7.9): no destructive account
  operation exists in the current implementation. `app/(tabs)/profile/settings.tsx`
  deliberately contains no delete-account control (enforced by its own
  regression test).

## Current tracking-only vs. future real-money infrastructure

Everything described above (Buckets, Shared Stash, settlements) is
**tracking and coordination data** — Firestore documents recording what
members say they contributed/spent/owe, not a connection to any real
bank account, card, or money-movement rail. `docs/product/SQUADSTASH_MASTER_SPEC_V2.md`
describes a *separate*, much larger vision for real embedded-finance
infrastructure (verified financial users, Trip Wallets with actual
custodial/partner-backed funds, card programs, compliance/risk
operations) — none of that exists in the current implementation, and
nothing in this file should be read as claiming otherwise.
