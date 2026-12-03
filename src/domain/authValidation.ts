// Pure authentication input validation, shared by login/register/
// forgot-password so each screen stops carrying its own duplicate copy
// of the same email/password rules.

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// Structural-only validation (never a full RFC 5322 parser): exactly one
// "@", a non-empty local part and domain, and at least one "." in the
// domain with a non-empty label on each side. No whitespace anywhere
// (normalizeEmail only trims the ends, so internal whitespace - e.g.
// "first last@example.com" - still fails the \s exclusion below).
// Deliberately permissive about everything the real Firebase Auth
// backend call will itself reject (e.g. invalid TLDs) - this exists to
// catch obviously malformed input before a network round trip, not to
// replace server-side validation.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  const e = normalizeEmail(email);
  return EMAIL_PATTERN.test(e);
}

export const MIN_PASSWORD_LENGTH = 6;

export function isValidPassword(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH;
}

export function passwordsMatch(password: string, confirmPassword: string): boolean {
  return password.length > 0 && password === confirmPassword;
}
