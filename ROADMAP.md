# SquadStash — Development Roadmap

**This is the operative 19-milestone practical development roadmap.**
It is a separate document from `docs/product/SQUADSTASH_MASTER_SPEC_V2.md`,
which defines its own, unrelated 13-step long-horizon embedded-finance
milestone ladder (§37, Milestone 0–12: "Repository Audit" → "Scale").
The two must never be confused.

## Recovery status

This roadmap has now been reconstructed from the two original historical
sources, supplied as a combined packet
(`SquadStash_Historical_Roadmap_Sources.md`, read in full on
2026-12-13), containing:

- **Source 1** — `Pasted text(20261026-224334).txt` (older, 2026-10-26).
  Contains two layers: (a) a foundational "SquadStash Roadmap" draft for
  Milestones 1–10 with letter-coded checkpoints (1A, 2A, 3A…), and (b) a
  *later-within-the-same-document* revision expanding Milestone 5C's
  multi-member participation work in detail and proposing a renumbered
  Phase VI onward (an *earlier draft* of Milestones 6–17 that Source 2
  below supersedes — preserved in full under "Superseded earlier draft"
  rather than discarded).
- **Source 2** — `Pasted text(20261107-022746).txt` (newer, 2026-11-07).
  Provides the **final, current** Milestones 6–19 and the parallel
  Jarvis track, matching exactly the milestone names you confirmed as
  the approved operative sequence.

**Reconciliation method:** Milestones 1–5 use Source 1's foundational
draft (its only source) with Milestone 5's expanded 5C sub-structure
overlaid. Milestones 6–19 and the Jarvis track use Source 2 (the newer
document), per your instruction. Source 1's own earlier attempt at
renumbering 6 onward is preserved, unmodified, in its own clearly
labeled section — never silently discarded, never treated as current.
Every checkbox status below reflects **the historical document's own
claim at the time it was written**, with a separate explicit note
wherever current repository evidence shows that status has since
changed (completed since, or — in no case found — regressed).

## The 19 milestones

| # | Milestone | Status |
|---|---|---|
| 1 | Stabilize & Architect the Existing Prototype | **Complete** |
| 2 | Financial Data Architecture | **Complete** |
| 3 | Personal Savings MVP | **Complete** |
| 4 | Group Trip Saving MVP | **Complete** |
| 5 | Shared Expenses & Settlements (incl. expanded 5C multi-member participation) | **Complete** |
| 6 | Member Management & Invitations | **Complete** |
| 7 | Complete Account Experience | **In progress** — 7.1–7.8 complete (7.5/7.8 at reduced scope, see below), 7.9 not started |
| 8 | Finish the Main App Experience | Not started |
| 9 | AI-Assisted Product Design | Not started |
| 10 | App-Wide UI Implementation | Not started |
| 11 | Automatic Transaction Capture | Not started |
| 12 | AI-Assisted Trip Finance | Not started |
| 13 | Financial Platform | Not started |
| 14 | Reliability & Security | Not started |
| 15 | Real-User Validation | Not started |
| 16 | Revenue Model | Not started |
| 17 | Build Demand | Not started |
| 18 | Commercial SquadStash | Not started |
| 19 | Build the Company | Not started |

See `PROJECT_STATUS.md` for live, continuously-updated detail — this
file is scope and sequence, not day-to-day status.

---

## Milestone 1 — Stabilize & Architect the Existing Prototype

*Source: Source 1 foundational draft.* Original framing: repository
stability, Firebase security, dependency health, and architecture
needed to be handled before major financial features.

- **1A — Repository Stabilization** ✅ (source-marked complete): Firestore
  rules hardened, TypeScript added, ESLint added, Jest added, GitHub
  Actions CI added, environment files protected, PR reviewed/merged.
  **Current evidence confirms this is still true**: `.github/workflows/ci.yml`
  exists; `tsconfig.json`, `eslint.config.js`, `jest.config.js` all
  present and in active use.
- **1B — Firebase Security & Privacy** ✅ (source-marked complete/finalized):
  Firestore Emulator testing, bucket/Trip rules testing, `publicUsers`
  privacy rules, unauthorized create/update/delete tests, permission
  boundaries, final emulator validation. Source claimed "117 Firestore
  security-rule tests passing" at the time. **Current evidence: far
  more now** — 514 `it(...)` test cases counted across
  `tests/firestore-rules/*.rules.test.js` today, confirming this
  checkpoint not only held but grew substantially.
- **1C — Runtime & Dependency Hygiene** ✅ (source-marked complete):
  Expo SDK alignment, non-breaking npm updates, GitHub Actions upgrades,
  dependency/Expo/CI validation.
- **1D — Firebase Service Layer** 🚧 at time of writing (registration
  profile writes extracted ✅; login profile writes "underway"; auth
  service, bucket service, public-user lookup service, Trip service,
  Functions service, and full screen cutover all marked not-started).
  **Reconciled against current evidence: complete.** The exact planned
  structure now exists in full at `src/services/firebase/`: `auth.ts`,
  `users.ts`, `buckets.ts`, `trips.ts`, `functions.ts`, plus
  `expenses.ts`, `settlements.ts`, `savingsTransactions.ts`,
  `tripInvitations.ts`, `tripMembershipAcceptances.ts`,
  `tripMembershipActivity.ts`, `tripTerms.ts` — considerably more than
  the five files originally planned.
- **1E — Foundation Validation**: not explicitly checked in the source.
  **Reconciled against current evidence: complete** — typecheck, lint,
  Jest, Rules, and Functions build are all live, passing gates this
  project runs routinely (see `DEVELOPMENT_GUIDELINES.md`).

**Milestone result (as originally stated):** SquadStash has a secure,
testable, maintainable technical foundation. **Current status: this
result holds.**

---

## Milestone 2 — Financial Data Architecture

*Source: Source 1 foundational draft (renamed from "Core Product
Architecture" because its main job is the financial-record model).*
No explicit checkboxes in the source; reconciled entirely against
current evidence.

- **2A — Final Domain Model**: Users, public profiles, Buckets, Trips,
  membership, roles, invitations, contributions, withdrawals, expenses,
  expense splits, settlements, activity records, as TypeScript
  types/interfaces. **Confirmed complete**: `src/types/domain/*.ts`
  covers every one of these.
- **2B — Transaction-Based Savings Ledger**: balances derived from a
  transaction log, not a mutable `balance` field. **Confirmed
  complete**: `savingsTransactions/{transactionId}`, written only via
  the trusted `recordSavingsTransaction` callable.
- **2C — Trusted Backend Operations**: Cloud Functions for
  contribution/withdrawal/invitation/settlement/membership operations
  with duplicate-operation prevention. **Confirmed complete**: the full
  callable set in `functions/src/callables/` (see `ARCHITECTURE.md`),
  each idempotency-keyed.
- **2D — Architecture Testing**: calculation, Function, Rules,
  ownership, membership, and idempotency tests. **Confirmed complete**
  per the same Rules-test evidence cited under Milestone 1B, plus the
  domain-level unit test suites under `src/domain/__tests__/`.

**Result:** reliable financial-record architecture without moving real
money — **holds today**, and is the explicit boundary `ARCHITECTURE.md`
documents between current tracking-only functionality and any future
real-money infrastructure.

---

## Milestone 3 — Personal Savings MVP

*Source: Source 1 foundational draft.* "The first major usable
release." Checkpoints: **3A** Bucket Management, **3B** Savings
Transactions, **3C** Personal Dashboard, **3D** Savings Analytics,
**3E** UX Polish. No explicit checkboxes in the source.

**Reconciled against current evidence: complete.** This is the
project's own branch name (`claude/milestone-3-personal-savings-mvp`),
and repository comments reference a dense, directly-verifiable
checkpoint trail of 233 occurrences spanning 3A, 3B, 3C, 3D, 3E,
3F.2–3F.2C.2, and 3F.3A–3F.3E.1 — considerably more sub-detail than
the source's own five top-level letters, consistent with normal
in-flight checkpoint subdivision during implementation.

**Release Point #1 — Personal Savings Alpha**: reached.

---

## Milestone 4 — Group Trip Saving MVP

*Source: Source 1 foundational draft.* "The feature that really
defines SquadStash." Checkpoints: **4A** Trip Management, **4B**
Invitation System, **4C** Member Contributions, **4D** Trip Dashboard,
**4E** Group Activity.

**Reconciled against current evidence: complete.** The densest
checkpoint trail in the repository — 611 comment occurrences spanning
4A.1 through 4F.5+ (the repository's own in-flight subdivision went well
beyond the source's five letters, through 4B.5C.1, 4C.3D.1, 4D.8,
4E.8, and a 4F series the source doesn't mention by letter at all,
consistent with Milestone 5's Shared-Stash-funded expense work having
been absorbed into this same comment-numbering lineage rather than
cleanly separated).

**Release Point #2 — SquadStash Group Savings MVP**: reached.

---

## Milestone 5 — Shared Expenses & Settlements

*Source: Source 1 foundational draft, base structure.* "Turns
SquadStash from a savings app into a trip finance organizer."
Checkpoints: **5A** Shared Expenses, **5B** Participant Balances, **5C**
Settlement Optimization, **5D** Settlement Recording (external
payment tracking — Venmo/PayPal/Zelle/Cash/Other, never processed by
SquadStash itself), **5E** Trip Financial Summary.

**Reconciled against current evidence: complete** for 5A/5B/5D/5E —
confirmed by `tripExpenses`, `tripExpenseBalances`, `tripSettlements`
collections and their trusted callables (`ARCHITECTURE.md`).

### Expanded 5C — Multi-Member Financial Participation

*Source: Source 1's own later-in-document expansion — preserved in
full, this is the "expanded Milestone 5C structure" you asked to keep
distinct.* Note the source overloads "5C" for two different things:
the base milestone's own "Settlement Optimization" checkpoint, and this
much larger "Multi-Member Financial Participation" program — both are
preserved as the source wrote them, not merged or renumbered.

- [x] 5C.0 — architecture/preflight: PASS / FROZEN
- [x] 5C.1 — Multi-Member Finance Preflight
- [x] 5C.2 — Additional Member Financial Authorization
- [x] 5C.3 — Multi-Member Contributions
- [x] 5C.3A — UX/security preflight
- [x] 5C.3B — backend implemented/tested (source: "awaiting commit/push")
- [x] 5C.3C — client service cutover + review UI
- [x] 5C.3D — local integrated verification
- [x] 5C.3D-A — architecture frozen/review-passed (source: "awaiting commit/push")
- [x] 5C.3D-B — implementation + real emulator run
- [x] 5C.4 — Multi-Member Shared Stash Spending
- [x] 5C.5 — Ownership-Based Withdrawals
- [x] 5C.6 — Reversal / Reconciliation Hardening
- [x] 5C.7 — Full Multi-Member End-to-End Validation
- 5C Production Rollout:
  - [x] Phase A — Deploy `acceptTripInvitation` + `getTripInvitationPreview`
  - [x] Phase B — Verify production Functions
  - [x] Phase C — Resolve production-client distribution state
  - [x] Phase C2 — Client compatibility verification
  - [x] Phase D — Deploy Firestore Rules closure
  - [x] Phase E1 — Verify active production Rules
  - [x] Phase E2 — Rules propagation gate
  - [ ] Phase F — Controlled two-account production verification *(source-marked incomplete)*

**Reconciliation note on Phase F — open historical gap, not resolved:**
the source left this unchecked, and no repository evidence found
confirms it was ever completed under its original name or scope
("controlled two-account production verification" of the Milestone
5C **multi-member Shared Stash spending/withdrawal** rollout). This
status is left exactly as the source states it — **unconfirmed** —
rather than asserted complete.

This is a **distinct** item from Milestone 6's own Checkpoint 6.9B1/6.9B2
(member-departure and owner-removes-member production verification,
confirmed complete below) — the two cover different subject matter
(5C Phase F is about multi-member *financial* participation; 6.9B is
about *membership* departure/removal) and nothing in either source or
in the repository states or implies they are the same checkpoint under
a different name. Earlier drafting in this document speculated they
might be related; that speculation is withdrawn here for lack of direct
evidence — the two are tracked as separate, independent items. Leaving
Phase F's status open **does not reopen Milestone 5's own overall
"Complete" status** above: 5A–5E and 5C.0–5C.7's substantive work are
each independently confirmed (see their own entries), and Milestone 5C
Production Rollout Phases A–E2 are source-confirmed complete; only this
one specific verification sub-step's status is genuinely unknown. See
`docs/milestones/README.md` for the same gap, recorded the same way.

"Next actual development milestone" (source, unchecked): resolved — the
next work became Milestone 6 (Member Management & Invitations), exactly
as Source 2 presents it.

**Release Point #3 — Full SquadStash MVP**, per the source: reached.

---

## Milestone 6 — Member Management & Invitations

*Source: Source 2 (current/authoritative for this milestone).* Marked
"🟡 NEXT" at time of writing (2026-11-07).

- [x] 6.1 — Members section on Trip Detail
- [x] 6.2 — Invite members by email
- [x] 6.3 — Trip Terms creation and management
- [x] 6.4 — Pending / accepted / declined / expired invitation states
- [x] 6.5 — Cancel invitations
- [x] 6.6 — Member roles and permissions
- [ ] 6.7 — Member removal / leave Trip architecture *(source-marked incomplete)*
- [ ] 6.8 — Membership activity history *(source-marked incomplete)*
- [ ] 6.9 — Full security, emulator, and production verification *(source-marked incomplete)*

**Reconciled against current evidence: 6.7, 6.8, and 6.9 are now
complete**, contradicting their source-marked status as of
2026-11-07 — all three have since shipped:
- 6.7 → `docs/architecture/TRIP_PERMISSIONS.md` documents 6.7A (expense-
  balance aggregate), 6.7B1 (trusted membership departure), 6.7C
  (remove member) as implemented, with that document's own
  production-readiness caveats.
- 6.8 → the same reference documents 6.8–6.8D (membership activity
  history) as implemented in-branch.
- 6.9 → this session's own prior-session work performed and reported
  6.9B1 (member departure) and 6.9B2 (owner removes member) production
  smoke verification, both passed.

**Result (source):** Trip owners can manage their group entirely from
the SquadStash UI without developer tools. **Current status: holds.**

---

## Milestone 7 — Complete Account Experience

*Source: Source 2 (current/authoritative).*

- [x] 7.1 — Professional sign-up and login
- [x] 7.2 — Forgot / reset password
- [x] 7.3 — Email verification
- [x] 7.4 — First-time onboarding
- [x] 7.5 — User profile and avatar — **complete for the scope actually
  built**: display name, avatar (fixed preset-color set), email
  verification status. **Deferred, part of the checkpoint's original
  ambition, not yet implemented:** real uploaded profile photos (Firebase
  Storage). See `FEATURE_BACKLOG.md`.
- [x] 7.6 — Edit profile
- [x] 7.7 — Trip member profiles
- [x] 7.8 — Account, notification, privacy, and security settings —
  **complete for the scope actually built in Batch C**: a centralized
  Settings screen, in-app password change with reauthentication, reused
  email verification status/actions and logout. **Deferred, part of the
  checkpoint's original ambition, not yet implemented:** notification
  settings, additional privacy settings, and security settings beyond
  password change (e.g. active-session management, 2FA). See
  `FEATURE_BACKLOG.md` — these must not be reported as implemented.
- [ ] 7.9 — Safe account deletion — **not started; the next planned
  checkpoint, pending explicit implementation approval.**

All of 7.1–7.8 were source-marked `[ ]` (not started) as of 2026-11-07;
7.1–7.8 are now reconciled complete **for the scope each batch actually
delivered** (not necessarily every item the original source envisioned
under that checkpoint's name — see the 7.5/7.8 notes above) per this
session's own direct, independently-documented verification (Batches
A/B/C, commits `df6763c`/`265bad6`/`a346e1b` — see `PROJECT_STATUS.md`,
the authoritative live-status tracker, for the full evidence and for
whatever has changed since this file was last synchronized with it).

**Result (source):** a complete, recoverable, production-quality
account system. **Current status: in progress** — 7.1–7.8 delivered for
the scope each batch actually built (7.5 and 7.8 at reduced scope vs.
the source's original ambition, per the notes above; see
`FEATURE_BACKLOG.md` for every deferred item), 7.9 not started.

---

## Milestone 8 — Finish the Main App Experience

*Source: Source 2.* Not started (source-marked, current evidence
agrees — no repository work exists toward this yet).

- [ ] 8.1 Home Dashboard · 8.2 Trips Dashboard · 8.3 Trip Detail ·
  8.4 Buckets · 8.5 Shared Stash and My Stash · 8.6 Expenses ·
  8.7 Balances and Settlements · 8.8 Activity Feed ·
  8.9 Search and Filtering · 8.10 Personal and Group Analytics ·
  8.11 Dynamic Quick Analysis · 8.12 Trip Countdown and Goal
  Forecasting · 8.13 Notifications Center

**Result (source):** all major workflows functionally complete before
the final redesign.

## Milestone 9 — AI-Assisted Product Design

*Source: Source 2.* Not started.

- [ ] 9.1 Audit every screen/state · 9.2 SquadStash Design Bible ·
  9.3 Final brand/colors/typography/spacing/imagery/financial UI style ·
  9.4 Master AI design brief · 9.5 Explore AI design tools (Figma Make,
  Google Stitch, Magic Patterns, etc.) · 9.6 Generate distinct design
  directions · 9.7 Compare/select strongest direction · 9.8 Build final
  design system in Figma · 9.9 Design all major screens · 9.10
  Accessibility/responsive review

## Milestone 10 — App-Wide UI Implementation

*Source: Source 2.* Not started.

- [ ] 10.1 Implement approved design system · 10.2 Redesign auth/onboarding ·
  10.3 Redesign Home · 10.4 Redesign Trips/Trip Detail · 10.5 Redesign
  Members/Invitations · 10.6 Redesign Buckets · 10.7 Redesign Shared
  Stash/My Stash · 10.8 Redesign Expenses/Settlements · 10.9 Redesign
  Profile/Settings · 10.10 Redesign Analytics · 10.11 Complete
  empty/loading/error/success/offline states · 10.12 Animations/micro-
  interactions · 10.13 Full mobile/tablet/desktop/accessibility/visual QA

## Milestone 11 — Automatic Transaction Capture

*Source: Source 2.* Not started.

- [ ] 11.1 Evaluate Plaid and other providers · 11.2 Secure bank/card
  linking · 11.3 Transaction sync · 11.4 Merchant/category ID ·
  11.5 Match transactions to Trips · 11.6 Suggest Trip expenses ·
  11.7 Confirm payer/participants/split · 11.8 Duplicate detection ·
  11.9 Refund/reversal detection · 11.10 Sync reliability/reconnect

**Target experience (source):** a transaction occurs during a Trip and
SquadStash asks "Was this for your Trip?" — the user reviews rather
than manually enters.

## Milestone 12 — AI-Assisted Trip Finance

*Source: Source 2.* Not started.

- [ ] 12.1 Smart transaction-to-Trip matching · 12.2 Smart categories ·
  12.3 Suggested participants · 12.4 Suggested split method ·
  12.5 Receipt scanning/matching · 12.6 Spending summaries/insights ·
  12.7 Budget warnings · 12.8 Unusual-spending detection · 12.9 End-of-
  Trip reconciliation assistance

## Milestone 13 — Financial Platform

*Source: Source 2.* Not started. **Explicitly optional** per the
source: "part of the long-term vision but not required for SquadStash
to launch successfully."

- [ ] 13.1 Legal/regulatory review · 13.2 Banking/custodial partner ·
  13.3 KYC/AML architecture · 13.4 Real double-entry ledger ·
  13.5 Funding sources · 13.6 Deposits/withdrawals · 13.7 Real Shared
  Trip Wallet · 13.8 Spending/withdrawal permissions · 13.9 SquadStash
  virtual Trip Card · 13.10 Real-time transaction/expense creation

## Milestone 14 — Reliability & Security

*Source: Source 2.* Not started.

- [ ] 14.1 Dev/staging/production separation · 14.2 Crash/error
  monitoring · 14.3 Performance monitoring · 14.4 Security monitoring ·
  14.5 Fraud/abuse controls · 14.6 Backups/disaster recovery ·
  14.7 Firebase/cloud cost controls · 14.8 Rate limiting · 14.9
  Offline/slow-network handling · 14.10 Final security audit

## Milestone 15 — Real-User Validation

*Source: Source 2.* Not started.

- [ ] 15.1 Expo EAS · 15.2 TestFlight · 15.3 Android internal testing ·
  15.4 First 10–25 real users · 15.5 Product analytics/funnel tracking ·
  15.6 User feedback · 15.7 Bug tracking · 15.8 UX improvements ·
  15.9 Financial automation beta · 15.10 Final pre-launch review

**Release Point (source):** Private SquadStash Beta.

## Milestone 16 — Revenue Model

*Source: Source 2.* Not started.

- [ ] 16.1 Free tier · 16.2 SquadStash Plus · 16.3 Premium feature
  packaging · 16.4 Pricing research · 16.5 Subscription architecture ·
  16.6 Apple/Google billing · 16.7 Trial/paywall strategy · 16.8
  Upgrade experience · 16.9 Subscription analytics · 16.10 Retention/
  cancellation flows

Potential future revenue (source): premium memberships, financial-
product partnerships, card interchange through partners, premium trip
planning, premium automation, travel/partner offers.

## Milestone 17 — Build Demand

*Source: Source 2.* Not started.

- [ ] 17.1 Final logo/app icon · 17.2 Brand guidelines · 17.3 App Store
  screenshots · 17.4 Product demo video · 17.5 Landing page/marketing
  website · 17.6 Social accounts/content strategy · 17.7 Launch content ·
  17.8 Paid advertising strategy · 17.9 Creative testing · 17.10
  Referral program · 17.11 Group invite growth loop · 17.12 App Store
  Optimization · 17.13 Travel/creator partnerships

## Milestone 18 — Commercial SquadStash

*Source: Source 2.* Not started.

- [ ] 18.1 Apple App Store · 18.2 Google Play Store · 18.3 Public
  website · 18.4 Terms of Service · 18.5 Privacy Policy · 18.6 Required
  financial disclosures · 18.7 Customer support · 18.8 Monitoring/
  incident response · 18.9 Launch campaign · 18.10 Creator/press
  outreach · 18.11 Public launch

**Release Point (source):** Commercial SquadStash.

## Milestone 19 — Build the Company

*Source: Source 2.* Not started.

- [ ] 19.1 Improve activation · 19.2 Improve retention · 19.3 Improve
  paid conversion · 19.4 Reduce churn · 19.5 Grow recurring revenue ·
  19.6 Improve CAC/LTV · 19.7 Expand referrals · 19.8 Expand financial
  partnerships · 19.9 Expand travel partnerships · 19.10 Automate
  customer support · 19.11 Fraud/risk operations · 19.12 Hire/delegate ·
  19.13 Expand SquadStash into additional use cases

---

## Parallel Jarvis / Owner Intelligence track

Jarvis is a **separate project and repository**
(`github.com/Danielfredrickson11/jarvis`), tracked here only as the
parallel track referenced by both sources. Its own detailed roadmap
lives in that repository (and in
`JARVIS-MASTER-DEVELOPMENT-ROADMAP-v1.1-RECOVERED.md` in the owner's
Downloads folder) — not duplicated here.

**Source 2 (newer, authoritative for this track):**
- [ ] J.1 — SquadStash project awareness
- [ ] J.2 — GitHub / CI awareness
- [ ] J.3 — Firebase / production awareness
- [ ] J.4 — Business metrics and revenue awareness
- [ ] J.5 — Proactive risk / opportunity alerts
- [ ] J.6 — Builder / QA / Product / Growth agents
- [ ] J.7 — Approval-gated actions
- [ ] J.8 — Voice / personal assistant
- [ ] J.9 — Multi-business operating system

**Source 1's earlier, longer list (superseded by the above, preserved
for reference):** J1 Owner Intelligence V1 · J2 SquadStash Project
Awareness · J3 GitHub/CI Awareness · J4 Firebase/Production Awareness ·
J5 Business Metrics Awareness · J6 Revenue/Runway Dashboard · J7
Proactive Risk/Opportunity Alerts · J8 Builder/QA/Product/Growth Agents ·
J9 Approval-Gated Actions · J10 Voice/Personal Assistant · J11 Multi-
Business Operating System.

No SquadStash-repository evidence exists for this track (it belongs to
a different repository); not started from this repository's
perspective.

---

## Superseded earlier draft (Source 1's own renumbering of Milestones 6+)

**Preserved for historical completeness. Not current. Superseded
entirely by the Milestones 6–19 content above.** Source 1 itself
contains an earlier, in-document attempt at renumbering everything
after Milestone 5C into a 17-milestone-plus-Jarvis "Phase VI onward"
structure, before Source 2's revision replaced it with the current
6–19 numbering. Nothing below should be treated as authoritative.

- Milestone 6 — Complete User Account Experience (6A Sign-Up, 6B Login,
  6C Forgot/Reset Password, 6D Email Verification, 6E Onboarding, 6F
  Profile Page, 6G Edit Profile, 6H Avatar, 6I Public/Friend Profile
  View, 6J Trip Member Profile Cards, 6K Account Settings, 6L
  Notification Settings, 6M Privacy Settings, 6N Security Settings, 6O
  Account Deletion, 6P Terms/Privacy Acceptance UX)
- Milestone 7 — Product UX & Feature Completion (7A–7P: Home/Trips/
  Buckets/Shared Stash/My Stash/Expense/Settlement Experience, Member
  Management, Activity Feed, Search/Filtering, Personal/Group
  Analytics, Dynamic Quick Analysis, Trip Countdown, Notifications
  Center)
- Milestone 8 — Professional Design System (8A–8O)
- Milestone 9 — Automatic Transaction Capture, marked "now REQUIRED" at
  the time (9A–9P)
- Milestone 10 — AI-Assisted Trip Finance (10A–10K)
- Milestone 11 — Financial Platform Foundation (11A legal/compliance,
  11B real ledger, 11C funding/withdrawals, 11D real Shared Trip
  Wallet, 11E SquadStash Trip Card)
- Milestone 12 — Production Readiness (12A–12N)
- Milestone 13 — Real-User Validation (13A–13L)
- Milestone 14 — Build the Revenue Engine (14A–14L)
- Milestone 15 — Create Demand (15A–15AB, brand/content/paid-ads/organic)
- Milestone 16 — Commercial SquadStash (16A–16K)
- Milestone 17 — Turn SquadStash Into a Real Company (17A–17M)
- Parallel Jarvis (J1–J11, superseded by Source 2's J.1–J.9 above)

The full-vision one-liner this earlier draft used:
*"✅ Foundation → ✅ Ledger → ✅ Personal Savings → ✅ Trip Finance →
✅ Ownership → 🟡 Multi-Member Finance → ⬜ Accounts & Profiles →
⬜ Finished UX → ⬜ Automatic Transaction Capture → ⬜ AI Expense
Automation → ⬜ Real Money / Wallet → ⬜ Trip Card → ⬜ Production
Hardening → ⬜ Beta → ⬜ Monetization → ⬜ Ads & Marketing →
⬜ Public Launch → ⬜ Scale"*

---

## How this file relates to the others

- **Scope and sequence only.** `PROJECT_STATUS.md` is the authoritative
  live progress tracker — if the two ever disagree about a checkpoint's
  current status, `PROJECT_STATUS.md` governs. This file's own status
  column is kept synchronized with it whenever a checkpoint changes.
- For deferred features and future work, see `FEATURE_BACKLOG.md`.
- For the long-horizon embedded-finance vision (different scope and
  numbering entirely), see `docs/product/SQUADSTASH_MASTER_SPEC_V2.md`.

## Remaining historical gaps (not fabricated, not resolved)

- Whether Milestone 5C's "Production Rollout Phase F" (controlled
  two-account production verification of multi-member financial
  participation) was ever completed is genuinely unconfirmed — no
  repository evidence found either way. It is **not** the same item as
  Milestone 6's 6.9B1/6.9B2 (a different subject, membership
  departure/removal, already confirmed complete); no connection
  between the two is asserted.
- No standalone written record exists yet for the 6.9B1/6.9B2
  production verification itself (see `docs/milestones/README.md`).
- No standalone preflight-style record exists for Milestone 7's own
  Batches A/B/C (same index).
- The Jarvis track's own detailed roadmap was not read as part of this
  reconciliation (out of scope — a different repository).
