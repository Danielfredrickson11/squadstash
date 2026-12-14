# SquadStash — Historical Milestone Records Index

An index into the existing, dated architecture/audit/rollout documents
under `docs/audits/`, so they're discoverable without reading all of
them. **These files are preserved exactly as originally written —
nothing in this index edits or reinterprets them.**

Important caveat, true of most entries below: at the time each document
was written, it explicitly states it is architecture/design/preflight
work with **no code, Rules, Functions, or dependency change** made as
part of producing it. That does not mean the described work was never
implemented — later commits typically did implement it — but this
index does not independently re-verify that for each one. Where a
later refresh document exists for the same topic (e.g. the two
"MULTI_MEMBER_PRODUCTION_ROLLOUT_PREFLIGHT" documents below), the
earlier one has already been marked stale by the later one; neither
has been rewritten.

## Milestone 4 (Group Trip Saving MVP) — architecture preflights

| Document | One-line outcome |
|---|---|
| [TRIP_EXPENSES_ARCHITECTURE_AUDIT_2026-09-13.md](../audits/TRIP_EXPENSES_ARCHITECTURE_AUDIT_2026-09-13.md) | Architecture/design audit for Trip expenses & settlements (Checkpoint 4A.1 hardening). Design only. |
| [TRIP_ARCHIVE_DELETE_SAFETY_PREFLIGHT_2026-09-13.md](../audits/TRIP_ARCHIVE_DELETE_SAFETY_PREFLIGHT_2026-09-13.md) | Preflight for making Trip deletion safe (archive-not-delete). Design only (Checkpoint 4B.5A.1). |
| [TRIP_OUT_OF_POCKET_EXPENSE_PERSISTENCE_PREFLIGHT_2026-09-15.md](../audits/TRIP_OUT_OF_POCKET_EXPENSE_PERSISTENCE_PREFLIGHT_2026-09-15.md) | Preflight for persisting out-of-pocket expenses. Design only (Checkpoints 4C.1A/4C.1B). |
| [TRIP_EXPENSE_REVERSAL_CORRECTION_PREFLIGHT_2026-09-17.md](../audits/TRIP_EXPENSE_REVERSAL_CORRECTION_PREFLIGHT_2026-09-17.md) | Preflight for expense reversal/correction. Design only (Checkpoints 4C.3A.1/4C.3A.2). |
| [TRIP_EXPENSE_UI_UX_PREFLIGHT_2026-09-18.md](../audits/TRIP_EXPENSE_UI_UX_PREFLIGHT_2026-09-18.md) | UX preflight for the expense screens. Design only (Checkpoints 4D.0A/4D.0B). |
| [TRIP_BALANCES_SETTLEMENTS_PREFLIGHT_2026-09-28.md](../audits/TRIP_BALANCES_SETTLEMENTS_PREFLIGHT_2026-09-28.md) | Preflight for Trip balances & settlements. Design only (Checkpoint 4E.0/4E.0A). |
| [TRIP_SHARED_STASH_EXPENSE_PREFLIGHT_2026-09-30.md](../audits/TRIP_SHARED_STASH_EXPENSE_PREFLIGHT_2026-09-30.md) | Preflight for Shared-Stash-funded expenses, HEAD-anchored at `c48bd60` (Checkpoint 4F.0). |

## Milestone 4/Trip Wallet — ownership model preflights

| Document | One-line outcome |
|---|---|
| [TRIP_WALLET_MILESTONE_PREFLIGHT_2026-10-06.md](../audits/TRIP_WALLET_MILESTONE_PREFLIGHT_2026-10-06.md) | Gap analysis for the Trip Wallet milestone. Architecture only. |
| [TRIP_WALLET_OWNERSHIP_WITHDRAWAL_PREFLIGHT_2026-10-08.md](../audits/TRIP_WALLET_OWNERSHIP_WITHDRAWAL_PREFLIGHT_2026-10-08.md) | Preflight for ownership-based withdrawal ceilings. Architecture only. |
| [TRIP_WALLET_OWNERSHIP_MIGRATION_PREFLIGHT_2026-10-10.md](../audits/TRIP_WALLET_OWNERSHIP_MIGRATION_PREFLIGHT_2026-10-10.md) | Preflight for the ownership-model migration/backfill. Architecture only — explicitly no production write/migration run. |

## Milestone 5C (Shared Expenses & Settlements — multi-member participation)

| Document | One-line outcome |
|---|---|
| [TRIP_FINANCIAL_MEMBERSHIP_ACCEPTANCE_PREFLIGHT_2026-10-16.md](../audits/TRIP_FINANCIAL_MEMBERSHIP_ACCEPTANCE_PREFLIGHT_2026-10-16.md) | "Milestone 5C.0" — trusted invitation acceptance → financial membership. Architecture freeze only. |
| [TRIP_INVITATION_CLIENT_UX_PREFLIGHT_2026-10-18.md](../audits/TRIP_INVITATION_CLIENT_UX_PREFLIGHT_2026-10-18.md) | "Milestone 5C.3A" — invitation review UX. Design only. |
| [TRIP_INVITATION_INTEGRATION_PREFLIGHT_2026-10-19.md](../audits/TRIP_INVITATION_INTEGRATION_PREFLIGHT_2026-10-19.md) | "Milestone 5C.3D-A" — local emulator integration topology design. No harness built yet at time of writing; the harness this describes is now implemented (`npm run test:trip-invitation-integration`, confirmed passing as recently as Checkpoint 7.8). |
| [MULTI_MEMBER_SPENDING_WITHDRAWAL_PREFLIGHT_2026-10-20.md](../audits/MULTI_MEMBER_SPENDING_WITHDRAWAL_PREFLIGHT_2026-10-20.md) | Multi-member Shared Stash spending + ownership-based withdrawal. Architecture frozen and committed; implementation not started as of this doc. |
| [MULTI_MEMBER_REVERSAL_RECONCILIATION_PREFLIGHT_2026-10-20.md](../audits/MULTI_MEMBER_REVERSAL_RECONCILIATION_PREFLIGHT_2026-10-20.md) | Multi-member reversal/reconciliation hardening. Architecture only. |
| [MULTI_MEMBER_END_TO_END_VALIDATION_PREFLIGHT_2026-10-21.md](../audits/MULTI_MEMBER_END_TO_END_VALIDATION_PREFLIGHT_2026-10-21.md) | Full end-to-end validation architecture for multi-member flows. Not implemented at time of writing. |

## Milestone 6 (Member Management & Invitations) — production rollout

| Document | One-line outcome |
|---|---|
| [MULTI_MEMBER_PRODUCTION_ROLLOUT_PREFLIGHT_2026-10-22.md](../audits/MULTI_MEMBER_PRODUCTION_ROLLOUT_PREFLIGHT_2026-10-22.md) | Original production rollout architecture for multi-member. **Superseded** — see the 2026-10-29 refresh below, which explicitly marks this one stale. |
| [MULTI_MEMBER_PRODUCTION_ROLLOUT_PREFLIGHT_2026-10-29.md](../audits/MULTI_MEMBER_PRODUCTION_ROLLOUT_PREFLIGHT_2026-10-29.md) | Refresh of the above against HEAD `81d34a3`, noting a live backend/Rules deployment had already happened outside any tracked rollout record. **This is the current one; read it, not the 10-22 version.** |

The later Milestone 6 production smoke-test evidence (6.9B1 member
departure, 6.9B2 owner-removes-member, performed read-only against
production) is recorded directly in that session's own report rather
than as a separate file here — not yet extracted into its own document.
**Flagged as incomplete**: no standalone written record of that
verification exists under `docs/` at this time.

**Roadmap reconciliation (2026-12-13):** the recovered historical
roadmap sources (`ROADMAP.md`) show Milestone 6's own checkpoints 6.7
(member removal/leave), 6.8 (membership activity history), and 6.9
(full security/emulator/production verification) still marked
incomplete as of 2026-11-07. Current evidence —
`docs/architecture/TRIP_PERMISSIONS.md`'s 6.7A/6.7B1/6.7C and
6.8–6.8D, plus the 6.9B1/6.9B2 smoke tests referenced above — shows all
three are now complete.

**Separately, and not to be confused with the above:** the recovered
sources also show Milestone 5C's own "Production Rollout Phase F"
(controlled two-account production verification of multi-member
*financial* participation — a different subject from 6.9B1/6.9B2's
membership departure/removal focus) left unchecked, with no repository
evidence found confirming it was ever completed. This remains an open
historical gap in `ROADMAP.md`, not resolved or linked to 6.9B1/6.9B2 —
an earlier draft of this reconciliation speculated a connection between
the two without direct evidence; that speculation has been withdrawn.

## General repository audit

| Document | One-line outcome |
|---|---|
| [SQUADSTASH_REPOSITORY_AUDIT_2026-08-01.md](../audits/SQUADSTASH_REPOSITORY_AUDIT_2026-08-01.md) | One-time audit comparing the repository against `SQUADSTASH_MASTER_SPEC_V2.md` (that spec's own, separate milestone ladder — not this roadmap's). Audit-only, no code changed. |

## Milestone 7 (Complete Account Experience)

No dedicated preflight/audit documents exist for Milestone 7 — its
batches (A/B/C) were each closed with a report returned directly to
the owner rather than committed as a `docs/audits/` file. **Flagged as
incomplete**: those reports are not yet captured as standalone,
indexed documents here. `PROJECT_STATUS.md` carries the authoritative
summary of each batch's commit and verification results in the
meantime.
