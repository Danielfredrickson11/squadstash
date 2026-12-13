// Milestone 7 Checkpoint 7.4: pure onboarding-eligibility logic.
//
// users/{uid}.onboardingCompletedAt has three meaningfully different
// states, and getting this wrong in either direction is a real product
// bug:
//   - absent (undefined)   -> a PRE-EXISTING account from before this
//                              field existed at all. Must NOT be shown
//                              onboarding - "existing users are not
//                              unexpectedly forced through onboarding."
//   - present and null     -> a NEW account (register.tsx now writes
//                              this explicitly at creation time), not
//                              yet completed or skipped. Must show
//                              onboarding.
//   - present and a value  -> completed or skipped (both are terminal
//                              - "skip" persists exactly like "complete").
//                              Must NOT be shown onboarding again.
// Distinguishing "absent" from "present and null" (rather than treating
// both as falsy/"needs onboarding") is the entire backward-compatibility
// mechanism - no migration script, no new Firestore Rules field, since
// users/{uid} is already fully owner-writable.
//
// Deliberately takes only the raw field value, exactly as read off a
// loaded profile document - the caller (AuthContext) decides whether a
// profile is loaded/trustworthy enough to ask this at all; a
// still-loading or errored profile must never be passed in as if it
// were an "absent" field, which would read as "existing account" and
// mask onboarding for a genuinely new one, or (if treated as "present
// and null") briefly flash onboarding at an existing user before the
// real document loads.
export function needsOnboarding(onboardingCompletedAt: unknown): boolean {
  return onboardingCompletedAt === null;
}
