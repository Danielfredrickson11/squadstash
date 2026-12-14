# SquadStash

**SquadStash is a financial system for managing shared savings goals, group expenses, and personal budgeting through structured data models and clear financial logic.**

It is designed to solve two common financial problems:

1. **Coordinating savings toward a shared goal** (e.g., funding a group trip)  
2. **Accurately tracking and settling shared expenses** during and after that goal is achieved  

The system also supports **personal bucket-based budgeting** for everyday financial tracking.

---

## Project Documentation

- [`ROADMAP.md`](ROADMAP.md) — the 19-milestone development roadmap (scope/sequence).
- [`PROJECT_STATUS.md`](PROJECT_STATUS.md) — current checkpoint and live progress (the authoritative "where are we right now").
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — current implemented architecture.
- [`DEVELOPMENT_GUIDELINES.md`](DEVELOPMENT_GUIDELINES.md) — working rules for this project.
- [`FEATURE_BACKLOG.md`](FEATURE_BACKLOG.md) — known deferred features and future improvements.
- [`AGENTS.md`](AGENTS.md) / [`CLAUDE.md`](CLAUDE.md) — instructions for AI coding agents working in this repository.
- [`docs/milestones/README.md`](docs/milestones/README.md) — index of historical architecture/audit/rollout records.
- [`docs/product/SQUADSTASH_MASTER_SPEC_V2.md`](docs/product/SQUADSTASH_MASTER_SPEC_V2.md) — the separate, long-horizon embedded-finance product vision (not this roadmap).

---

## System Design Focus

SquadStash is built as a **data-driven financial application**, not just a UI-based expense tracker.

The core emphasis is on:
- Structured financial data models  
- Clear ownership of contributions and expenses  
- Deterministic settlement logic  
- Separation between personal and group financial flows  

This project demonstrates how real-world financial problems can be translated into **reliable, scalable software systems**.

---

## Financial Problems Addressed

Group finances often break down due to:
- Inconsistent contribution tracking  
- Uneven spending across participants  
- Lack of transparency around balances and settlements  
- Manual, error-prone reconciliation after the fact  

SquadStash replaces ad-hoc spreadsheets and messaging with a **single source of truth** for shared financial activity.

---

## Core Financial Components

### 1. Group Savings System (Goal-Based)
- Define a total goal amount for a group (e.g., $5,000 trip fund)
- Assign members and track individual contributions
- Monitor progress at both the group and individual level
- Maintain contribution history for auditability

### 2. Expense Tracking & Settlement Logic
- Record shared expenses (hotel, gas, activities)
- Record individual expenses with uneven amounts (e.g., meals)
- Associate expenses with specific participants
- Generate a clear breakdown of who owes or is owed based on actual spending

### 3. Personal Budget Buckets
- Create categorized buckets (Rent, Food, Activities, etc.)
- Track deposits, spending, and balances per category
- Keep personal financial activity isolated from group funds

---

## Application Structure

- **Dashboard** — high-level financial overview and recent activity  
- **Buckets** — personal budgeting categories and balances  
- **Trips** — group goals, contributions, expenses, and settlements  
- **Transactions** — unified ledger of deposits and expenses  
- **Profile** — avatar/display-name management, email verification status, and Settings (password change, logout, app info)

Each section maps directly to an underlying financial data model.

---

## Tech Stack

- **React Native (Expo)** — cross-platform application layer  
- **TypeScript** — type safety and predictable data structures  
- **Expo Router** — structured navigation  
- **Firebase**
  - **Authentication** — user identity and access control  
  - **Firestore** — persistent storage for financial records  

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npx expo start
```
### Run on
- iOS / Android via **Expo Go**
- Web via local browser

---

## Current Status

SquadStash is functional end-to-end for personal savings Buckets, group
Trips (saving, expenses, settlements, membership/invitations), and
account management (sign-up/login, password reset, email verification,
onboarding, profile editing, account settings and password change).

Actively in progress: **Milestone 7 — Complete Account Experience**,
with checkpoint 7.9 (safe account deletion) next. See
[`PROJECT_STATUS.md`](PROJECT_STATUS.md) for the live, continuously
updated detail — this section is a snapshot, that file is authoritative.

Known gaps, not yet built: real profile photo uploads (Firebase Storage
is not active), notification/additional privacy settings, email-address
changes, account deletion, and native-device (physical/simulator)
verification. Full list in [`FEATURE_BACKLOG.md`](FEATURE_BACKLOG.md).

---

## Why This Project

This project was inspired by real-world friction experienced during group trips—specifically the difficulty of saving together and settling expenses fairly.

SquadStash exists to demonstrate:
- Financial system thinking
- Data modeling for money movement
- Translating financial rules into software logic
- Building maintainable, real-world financial applications
