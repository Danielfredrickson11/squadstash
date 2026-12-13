// Pure mapping from a raw Firebase Auth error to a safe, user-facing
// message - shared by login/register/forgot-password so none of them
// ever falls through to displaying a raw SDK error string (which can
// read like "Firebase: Error (auth/internal-error)." to a user).
//
// "login" context deliberately gives wrong-password and unknown-email
// the SAME generic message, and "reset" (see forgot-password.tsx)
// gives a genuine send and an unknown email the same success state.
// This is CLIENT-SIDE message-disclosure protection only: it guarantees
// this app's own UI never confirms or denies that a given email has an
// account. It is independent of, and makes no claim about, Firebase
// Auth's own server-side Email Enumeration Protection setting (a
// project-level Firebase Console toggle) - whether that is enabled for
// this project has not been checked here and is not assumed either way.
// Unlike login/reset, "register"'s auth/email-already-in-use
// necessarily confirms an account exists (the user needs that to go
// log in instead); that is an accepted, explicit trade-off, not an
// oversight.

export type AuthErrorContext = "login" | "register" | "reset" | "verification" | "changePassword";

const GENERIC_FALLBACK = "Something went wrong. Please try again.";

export function codeOf(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code: unknown }).code;
    if (typeof code === "string") return code;
  }
  return "";
}

const SHARED_MESSAGES: Record<string, string> = {
  "auth/network-request-failed":
    "Network error. Check your connection and try again.",
  "auth/too-many-requests": "Too many attempts. Please wait and try again.",
  "auth/user-disabled": "This account has been disabled. Contact support.",
};

export function getAuthErrorMessage(
  error: unknown,
  context: AuthErrorContext
): string {
  const code = codeOf(error);
  if (code in SHARED_MESSAGES) {
    return SHARED_MESSAGES[code];
  }

  if (context === "login") {
    switch (code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/missing-password":
        return "Invalid email or password.";
      case "auth/invalid-email":
        return "Enter a valid email address.";
      default:
        return GENERIC_FALLBACK;
    }
  }

  if (context === "register") {
    switch (code) {
      case "auth/email-already-in-use":
        return "That email is already in use.";
      case "auth/weak-password":
        return "Password should be at least 6 characters.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      default:
        return GENERIC_FALLBACK;
    }
  }

  if (context === "reset") {
    switch (code) {
      case "auth/invalid-email":
        return "Enter a valid email address.";
      default:
        // auth/user-not-found is deliberately NOT special-cased here -
        // the forgot-password screen shows its one enumeration-safe
        // success message for that case before this function is even
        // reached (see app/(auth)/forgot-password.tsx), so this branch
        // only handles genuine failures.
        return GENERIC_FALLBACK;
    }
  }

  if (context === "changePassword") {
    switch (code) {
      // reauthenticateCurrentUser rejects with one of these for a wrong
      // current password, depending on SDK/server version - both must
      // read as the same single, unambiguous message.
      case "auth/wrong-password":
      case "auth/invalid-credential":
        return "Current password is incorrect.";
      case "auth/weak-password":
        return "New password should be at least 6 characters.";
      // Reauthentication immediately before updatePassword is meant to
      // prevent this, but a very stale/invalidated session can still
      // surface it - the fix is a fresh login, not a retry here.
      case "auth/requires-recent-login":
        return "For your security, please log out and log back in, then try again.";
      default:
        return GENERIC_FALLBACK;
    }
  }

  // "verification" - auth/too-many-requests (the one code this flow
  // actually triggers under resend abuse) is already handled by
  // SHARED_MESSAGES above; anything else falls back generically.
  return GENERIC_FALLBACK;
}
