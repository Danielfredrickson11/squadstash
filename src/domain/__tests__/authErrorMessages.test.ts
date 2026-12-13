import { getAuthErrorMessage } from "../authErrorMessages";

function errorWithCode(code: string) {
  return { code, message: `Firebase: Error (${code}).` };
}

describe("getAuthErrorMessage - login context", () => {
  it("gives wrong-password and user-not-found the identical message (enumeration safety)", () => {
    const a = getAuthErrorMessage(errorWithCode("auth/wrong-password"), "login");
    const b = getAuthErrorMessage(errorWithCode("auth/user-not-found"), "login");
    expect(a).toBe(b);
    expect(a).toBe("Invalid email or password.");
  });

  it("maps auth/invalid-credential to the same generic message", () => {
    expect(getAuthErrorMessage(errorWithCode("auth/invalid-credential"), "login")).toBe(
      "Invalid email or password."
    );
  });

  it("maps a shared code (too-many-requests) the same way across contexts", () => {
    expect(getAuthErrorMessage(errorWithCode("auth/too-many-requests"), "login")).toBe(
      "Too many attempts. Please wait and try again."
    );
  });

  it("never returns the raw SDK message for an unknown code", () => {
    const msg = getAuthErrorMessage(errorWithCode("auth/internal-error"), "login");
    expect(msg).not.toContain("Firebase: Error");
  });
});

describe("getAuthErrorMessage - register context", () => {
  it("maps email-already-in-use", () => {
    expect(getAuthErrorMessage(errorWithCode("auth/email-already-in-use"), "register")).toBe(
      "That email is already in use."
    );
  });

  it("maps weak-password", () => {
    expect(getAuthErrorMessage(errorWithCode("auth/weak-password"), "register")).toBe(
      "Password should be at least 6 characters."
    );
  });

  it("falls back safely for an unrecognized code", () => {
    const msg = getAuthErrorMessage(errorWithCode("auth/some-new-code"), "register");
    expect(msg).toBe("Something went wrong. Please try again.");
  });
});

describe("getAuthErrorMessage - reset context", () => {
  it("maps invalid-email", () => {
    expect(getAuthErrorMessage(errorWithCode("auth/invalid-email"), "reset")).toBe(
      "Enter a valid email address."
    );
  });

  it("falls back generically for every other code, including user-not-found", () => {
    // The screen itself intercepts user-not-found before this function is
    // reached; this function's own fallback is never enumeration-unsafe
    // regardless.
    const msg = getAuthErrorMessage(errorWithCode("auth/user-not-found"), "reset");
    expect(msg).toBe("Something went wrong. Please try again.");
  });
});

describe("getAuthErrorMessage - changePassword context (Checkpoint 7.8)", () => {
  it("gives wrong-password and invalid-credential the identical message", () => {
    const a = getAuthErrorMessage(errorWithCode("auth/wrong-password"), "changePassword");
    const b = getAuthErrorMessage(errorWithCode("auth/invalid-credential"), "changePassword");
    expect(a).toBe(b);
    expect(a).toBe("Current password is incorrect.");
  });

  it("maps weak-password for the NEW password", () => {
    expect(getAuthErrorMessage(errorWithCode("auth/weak-password"), "changePassword")).toBe(
      "New password should be at least 6 characters."
    );
  });

  it("maps requires-recent-login to a re-login instruction, not a raw SDK message", () => {
    const msg = getAuthErrorMessage(errorWithCode("auth/requires-recent-login"), "changePassword");
    expect(msg).toContain("log out and log back in");
  });

  it("falls back safely for an unrecognized code", () => {
    expect(getAuthErrorMessage(errorWithCode("auth/some-new-code"), "changePassword")).toBe(
      "Something went wrong. Please try again."
    );
  });
});

describe("getAuthErrorMessage - malformed/non-Error input", () => {
  it("never throws on a non-object input", () => {
    expect(() => getAuthErrorMessage("plain string", "login")).not.toThrow();
    expect(() => getAuthErrorMessage(null, "register")).not.toThrow();
    expect(() => getAuthErrorMessage(undefined, "reset")).not.toThrow();
  });

  it("falls back safely for a genuine Error with no .code at all", () => {
    const msg = getAuthErrorMessage(new Error("boom"), "login");
    expect(msg).toBe("Something went wrong. Please try again.");
    expect(msg).not.toContain("boom");
  });

  it("falls back safely for an unusual/unrecognized code across every context", () => {
    const contexts: Parameters<typeof getAuthErrorMessage>[1][] = [
      "login",
      "register",
      "reset",
      "verification",
      "changePassword",
    ];
    for (const context of contexts) {
      const msg = getAuthErrorMessage(errorWithCode("auth/some-brand-new-code"), context);
      expect(msg).not.toContain("Firebase: Error");
      expect(msg.length).toBeGreaterThan(0);
    }
  });
});
