import React from "react";
import { act, create } from "react-test-renderer";

import { AuthProvider, useAuth } from "../AuthContext";
import { getCurrentUser, reloadCurrentUser, subscribeToAuthState } from "../../services/firebase/auth";
import {
  ensurePrivateProfileExists,
  ensurePublicProfileHasDisplayName,
} from "../../services/firebase/users";

jest.mock("../../services/firebase/auth", () => ({
  subscribeToAuthState: jest.fn(),
  signOutUser: jest.fn(),
  reloadCurrentUser: jest.fn(),
  getCurrentUser: jest.fn(),
}));

jest.mock("../../services/firebase/users", () => ({
  ensurePublicProfileHasDisplayName: jest.fn(),
  ensurePrivateProfileExists: jest.fn(),
}));

const mockedSubscribe = subscribeToAuthState as jest.MockedFunction<typeof subscribeToAuthState>;
const mockedReload = reloadCurrentUser as jest.MockedFunction<typeof reloadCurrentUser>;
const mockedEnsureDisplayName = ensurePublicProfileHasDisplayName as jest.MockedFunction<
  typeof ensurePublicProfileHasDisplayName
>;
const mockedEnsurePrivateProfile = ensurePrivateProfileExists as jest.MockedFunction<
  typeof ensurePrivateProfileExists
>;
const mockedGetCurrentUser = getCurrentUser as jest.MockedFunction<typeof getCurrentUser>;

function makeFakeUser(
  emailVerified: boolean,
  opts: { uid?: string; displayName?: string | null; email?: string } = {}
) {
  const { uid = "u1", displayName = "User", email = "user@example.com" } = opts;
  return {
    uid,
    email,
    displayName,
    photoURL: null,
    emailVerified,
    getIdToken: jest.fn().mockResolvedValue("token"),
  } as never;
}

let captured: {
  user: unknown;
  loading: boolean;
  emailVerified: boolean;
  refreshEmailVerification: () => Promise<boolean>;
} | null = null;

function Capture() {
  const ctx = useAuth();
  captured = ctx as never;
  return null;
}

beforeEach(() => {
  captured = null;
  mockedReload.mockReset();
  mockedEnsureDisplayName.mockReset();
  mockedEnsureDisplayName.mockResolvedValue(undefined);
  mockedEnsurePrivateProfile.mockReset();
  mockedEnsurePrivateProfile.mockResolvedValue(undefined);
  mockedGetCurrentUser.mockReset();
});

describe("AuthContext - emailVerified / refreshEmailVerification", () => {
  it("derives emailVerified from the initial auth-state user", async () => {
    const user = makeFakeUser(false);
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(user);
      return () => {};
    });

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    expect(captured?.emailVerified).toBe(false);
  });

  it("refreshEmailVerification reloads the user and returns the fresh value", async () => {
    const user = makeFakeUser(false);
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(user);
      return () => {};
    });
    mockedReload.mockImplementation(async () => {
      // Mirrors the real SDK: reload() mutates the same user object
      // in place.
      (user as { emailVerified: boolean }).emailVerified = true;
    });
    mockedGetCurrentUser.mockReturnValue(user);

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    let result: boolean | undefined;
    await act(async () => {
      result = await captured?.refreshEmailVerification();
    });

    expect(mockedReload).toHaveBeenCalledWith(user);
    expect(result).toBe(true);
    expect(captured?.emailVerified).toBe(true);
  });

  it("refreshEmailVerification is a no-op when there is no signed-in user", async () => {
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(null);
      return () => {};
    });

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    let result: boolean | undefined;
    await act(async () => {
      result = await captured?.refreshEmailVerification();
    });

    expect(mockedReload).not.toHaveBeenCalled();
    expect(result).toBe(false);
  });

  it("always delegates self-heal to the race-safe transactional helper, with the email-derived fallback", async () => {
    // Checkpoint 7.1 completion: AuthContext itself no longer decides
    // WHETHER a write is needed (that used to be a timestamp-equality
    // heuristic) - it unconditionally asks the transactional helper to
    // ensure a name exists, and that helper's own transaction is what
    // actually decides safely (tested in users.test.ts).
    const user = makeFakeUser(false, { displayName: null, email: "ada@example.com" });
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(user);
      return () => {};
    });

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    expect(mockedEnsureDisplayName).toHaveBeenCalledTimes(1);
    expect(mockedEnsureDisplayName).toHaveBeenCalledWith("u1", {
      displayName: "ada",
      photoURL: "",
    });
  });

  it("also self-heals the private profile doc, with the real email and the same fallback name", async () => {
    // Milestone 7 Batch A completion: closes the gap where an
    // interrupted registration left users/{uid} (private) permanently
    // missing - only publicUsers/{uid} was ever repaired before.
    const user = makeFakeUser(false, { displayName: null, email: "ada@example.com" });
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(user);
      return () => {};
    });

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    expect(mockedEnsurePrivateProfile).toHaveBeenCalledTimes(1);
    expect(mockedEnsurePrivateProfile).toHaveBeenCalledWith("u1", {
      displayName: "ada",
      email: "ada@example.com",
      photoURL: "",
    });
  });

  it("does not expose a signed-in session as done loading until the profile self-heal has been attempted", async () => {
    // Milestone 7 Batch A completion: a restored/resumed session must
    // not let profile-dependent screens render before this self-heal
    // has at least settled (previously, loading was cleared BEFORE the
    // self-heal write was even attempted).
    const user = makeFakeUser(false);
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(user);
      return () => {};
    });

    let resolvePublic!: () => void;
    mockedEnsureDisplayName.mockImplementation(
      () => new Promise((resolve) => (resolvePublic = () => resolve(undefined)))
    );

    let tree!: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    // Flush getIdToken() and the start of the self-heal call, WITHOUT
    // resolving the (still-pending) public-profile mock - proves this
    // isn't just the trivial initial-render state.
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(captured?.loading).toBe(true);

    await act(async () => {
      resolvePublic();
      await Promise.resolve();
    });

    expect(captured?.loading).toBe(false);
    act(() => {
      tree.unmount();
    });
  });

  it("a refresh that resolves after logging out and back into the SAME uid never clobbers the new session", async () => {
    // Milestone 7 Batch A completion: a uid-only guard can't tell this
    // apart from "still the same session" (both compare equal) - this
    // is exactly what the session-generation counter is for.
    const user = makeFakeUser(false, { uid: "u1" });

    let resolveReload: (() => void) | undefined;
    mockedReload.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveReload = () => {
            (user as { emailVerified: boolean }).emailVerified = true;
            resolve();
          };
        })
    );

    let onChange!: (u: unknown) => void;
    mockedSubscribe.mockImplementation((cb) => {
      onChange = cb as (u: unknown) => void;
      onChange(user);
      return () => {};
    });

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    let refreshPromise!: Promise<boolean>;
    act(() => {
      refreshPromise = captured!.refreshEmailVerification();
    });

    // Logout, then relogin to the SAME uid, all while the first
    // refresh's reload() call is still in flight.
    await act(async () => {
      onChange(null);
    });
    const relogin = makeFakeUser(false, { uid: "u1" });
    mockedGetCurrentUser.mockReturnValue(relogin);
    await act(async () => {
      onChange(relogin);
    });

    await act(async () => {
      resolveReload?.();
      await refreshPromise;
    });

    // The new session's own (false) emailVerified state must survive -
    // the stale refresh from the OLD session must not overwrite it.
    expect(captured?.emailVerified).toBe(false);
  });

  it("prefers the Auth profile's own displayName over the email-derived fallback when present", async () => {
    const user = makeFakeUser(false, { displayName: "Ada Lovelace" });
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(user);
      return () => {};
    });

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    expect(mockedEnsureDisplayName).toHaveBeenCalledWith(
      "u1",
      expect.objectContaining({ displayName: "Ada Lovelace" })
    );
  });

  it("does not block on, or fail loudly from, a self-heal rejection", async () => {
    const user = makeFakeUser(false);
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(user);
      return () => {};
    });
    mockedEnsureDisplayName.mockRejectedValue(new Error("transient Firestore error"));

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    // loading/user state still resolved correctly despite the rejection.
    expect(captured?.user).toBe(user);
  });

  it("a refresh that resolves after logout never clobbers the now-signed-out state", async () => {
    const user = makeFakeUser(false);
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(user);
      return () => {};
    });

    let resolveReload: (() => void) | undefined;
    mockedReload.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveReload = () => {
            (user as { emailVerified: boolean }).emailVerified = true;
            resolve();
          };
        })
    );

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    let refreshPromise!: Promise<boolean>;
    act(() => {
      refreshPromise = captured!.refreshEmailVerification();
    });

    // Simulate logout happening WHILE the reload is still in flight -
    // getCurrentUser() now reflects "signed out", unlike the uid this
    // call originally captured.
    mockedGetCurrentUser.mockReturnValue(null);

    let result!: boolean;
    await act(async () => {
      resolveReload?.();
      result = await refreshPromise;
    });

    // The awaiting caller still gets the accurate fresh value...
    expect(result).toBe(true);
    // ...but the shared context state was never clobbered, since this
    // session had already moved on by the time it resolved.
    expect(captured?.emailVerified).toBe(false);
  });

  it("a refresh that resolves after switching accounts never clobbers the new account's state", async () => {
    const userA = makeFakeUser(false, { uid: "userA" });
    mockedSubscribe.mockImplementation((onChange) => {
      onChange(userA);
      return () => {};
    });

    let resolveReload: (() => void) | undefined;
    mockedReload.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveReload = () => {
            (userA as { emailVerified: boolean }).emailVerified = true;
            resolve();
          };
        })
    );

    await act(async () => {
      create(
        <AuthProvider>
          <Capture />
        </AuthProvider>
      );
    });

    let refreshPromise!: Promise<boolean>;
    act(() => {
      refreshPromise = captured!.refreshEmailVerification();
    });

    // A different account is now signed in by the time this resolves.
    const userB = makeFakeUser(false, { uid: "userB" });
    mockedGetCurrentUser.mockReturnValue(userB);

    await act(async () => {
      resolveReload?.();
      await refreshPromise;
    });

    expect(captured?.emailVerified).toBe(false);
  });
});
