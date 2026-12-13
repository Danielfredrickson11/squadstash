// src/contexts/AuthContext.tsx
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getCurrentUser,
  reloadCurrentUser,
  signOutUser,
  subscribeToAuthState,
} from "../services/firebase/auth";
import type { User } from "../services/firebase/auth";
import {
  ensurePrivateProfileExists,
  ensurePublicProfileHasDisplayName,
  markOnboardingComplete,
  subscribeToOwnUserProfile,
} from "../services/firebase/users";
import { needsOnboarding as needsOnboardingPure } from "../domain/onboarding";
import type { PersistedTimestamp, UserProfile } from "../types/domain";

type ProfileStatus = "idle" | "loading" | "ready" | "error";

type AuthContextType = {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  // Checkpoint 7.3: decoupled from `user.emailVerified` directly, since
  // reload() mutates the SDK's cached User object in place - reading
  // that field straight off the same `user` reference would never
  // notice a change without a forced re-render. Refreshing re-reads it
  // immediately after reload() resolves and returns the fresh value so
  // a caller doesn't have to wait for a second render to react to it.
  emailVerified: boolean;
  refreshEmailVerification: () => Promise<boolean>;
  // Milestone 7 Batch B: the live private profile doc (users/{uid}) -
  // the single source every screen reads displayName/photoURL/
  // onboarding status from, so a Firestore write's local-cache update
  // reaches every screen immediately, without any manual "refresh"
  // plumbing. profileStatus lets a caller distinguish "still loading"
  // from "confirmed there is no usable profile right now" (Batch A's
  // deferred profile-initialization failure recovery) - profile-
  // dependent screens should treat "error" as a real, visible, retryable
  // state, never silently proceed as if profile were simply empty.
  profile: UserProfile | null;
  profileStatus: ProfileStatus;
  // Re-establishes the profile listener for the CURRENT user (a no-op
  // when signed out). onSnapshot already retries transient network
  // errors on its own without ever reaching profileStatus "error" - this
  // exists for the rarer permanent failure (e.g. a transient
  // permission-denied), where the existing listener is done for good
  // and only a fresh subscription can recover.
  retryProfile: () => void;
  needsOnboarding: boolean;
  completeOnboarding: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider />");
  return ctx;
}

// Checkpoint 7.1 completion: this self-heal only ever GUESSES a
// fallback name (from email) - it must never be the mechanism that
// decides whether a write is needed based on timing (an earlier
// revision keyed that off creationTime === lastSignInTime, which the
// review correctly flagged as relying on timestamp equality as the
// sole authority - fragile if two independently-stamped timestamps
// ever aren't byte-identical for a genuinely fresh account, and still
// not RACE-SAFE even when it was accurate). The actual authority is
// ensurePublicProfileHasDisplayName's own transactional read: it skips
// whenever a real name is already present, and - unlike a plain
// read-then-write - can't lose a race against register.tsx's
// authoritative write landing concurrently, because the read and the
// write happen inside the same Firestore transaction.
function fallbackDisplayName(u: User): string {
  return (
    (u.displayName && u.displayName.trim()) ||
    (u.email ? u.email.split("@")[0] : "User")
  );
}

async function upsertPublicUser(u: User) {
  await ensurePublicProfileHasDisplayName(u.uid, {
    displayName: fallbackDisplayName(u),
    photoURL: u.photoURL ?? "",
  });
}

// Milestone 7 Batch A completion: the private-profile counterpart to
// upsertPublicUser above, closing the gap where an interrupted
// registration (crashed/lost network between the Auth account being
// created and register.tsx's own users/{uid} write) left the private
// profile permanently missing - only the public one was ever repaired.
// Same transactional, never-overwrite-what's-already-there guarantee.
async function upsertPrivateUser(u: User) {
  await ensurePrivateProfileExists(u.uid, {
    displayName: fallbackDisplayName(u),
    email: (u.email ?? "").toLowerCase(),
    photoURL: u.photoURL ?? "",
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>("idle");

  // Milestone 7 Batch A completion: a plain uid comparison can't tell
  // "still the same session" apart from "logged out and back into the
  // very same account" - both leave uidAtCallTime === the current uid.
  // This counter increments on EVERY auth-state transition (any call of
  // the subscription callback below, login/logout/account switch/
  // relogin alike), so refreshEmailVerification can require its OWN
  // call's generation to still be current, not just its uid.
  const sessionGenerationRef = useRef(0);

  // Milestone 7 Batch B: the live profile-doc listener's own unsubscribe,
  // torn down and re-established on EVERY auth transition (not just
  // logout) - without this, switching accounts could briefly render the
  // PREVIOUS account's profile (wrong displayName/onboarding status)
  // until the new listener's first snapshot arrives, an "account-
  // switching state leak" the onboarding checkpoint explicitly calls out.
  const profileUnsubRef = useRef<(() => void) | null>(null);

  const subscribeProfile = useCallback((uid: string) => {
    profileUnsubRef.current?.();
    setProfileStatus("loading");
    profileUnsubRef.current = subscribeToOwnUserProfile(
      uid,
      (p) => {
        setProfile(p);
        setProfileStatus("ready");
      },
      (e) => {
        console.warn("Failed to load user profile:", e);
        setProfileStatus("error");
      }
    );
  }, []);

  const retryProfile = useCallback(() => {
    if (user) subscribeProfile(user.uid);
  }, [user, subscribeProfile]);

  useEffect(() => {
    const unsub = subscribeToAuthState(async (u) => {
      sessionGenerationRef.current += 1;

      profileUnsubRef.current?.();
      profileUnsubRef.current = null;

      try {
        // ✅ IMPORTANT: ensure token is ready before we mark loading=false
        if (u) {
          await u.getIdToken(); // forces token fetch/refresh
        }

        setUser(u);
        setEmailVerified(u?.emailVerified ?? false);

        if (u) {
          subscribeProfile(u.uid);
        } else {
          setProfile(null);
          setProfileStatus("idle");
        }

        // Milestone 7 Batch A completion: a restored/resumed session
        // (app relaunch while already logged in) must not expose
        // profile-dependent screens before this self-heal has at least
        // been attempted - loading only clears once both profile docs
        // are confirmed to exist (or the attempt has failed and been
        // recorded), never before.
        if (u) {
          try {
            await Promise.all([upsertPrivateUser(u), upsertPublicUser(u)]);
          } catch (e) {
            console.warn("Failed to self-heal user profile:", e);
          }
        }

        setLoading(false);
      } catch (e) {
        console.warn("Auth init error:", e);
        setUser(u ?? null);
        setEmailVerified(u?.emailVerified ?? false);
        setLoading(false);
      }
    });

    return () => {
      unsub();
      profileUnsubRef.current?.();
      profileUnsubRef.current = null;
    };
    // subscribeProfile is a stable useCallback (deps: []) - this effect
    // itself must still only ever run once, exactly like before.
  }, [subscribeProfile]);

  const logout = async () => {
    await signOutUser();
  };

  const completeOnboarding = useCallback(async (): Promise<void> => {
    if (!user) return;
    await markOnboardingComplete(user.uid);
    // Optimistic local update - this never leaves the client and is
    // never re-read as a real timestamp, so an opaque, non-null
    // placeholder is enough: needsOnboarding only ever checks
    // "=== null" (see src/domain/onboarding.ts). Deliberately NOT a
    // real firebase/firestore Timestamp.now() - this file must stay
    // free of any runtime (non-type-only) import of "firebase/firestore"
    // itself, since Jest's default preset here does not transform that
    // package's real ESM build (every other module in this project that
    // needs the type, never the value, uses `import type` for exactly
    // this reason).
    const optimisticTimestamp = {} as PersistedTimestamp;
    setProfile((prev) =>
      prev
        ? { ...prev, onboardingCompletedAt: optimisticTimestamp }
        : {
            uid: user.uid,
            displayName: fallbackDisplayName(user),
            email: (user.email ?? "").toLowerCase(),
            photoURL: user.photoURL ?? null,
            updatedAt: optimisticTimestamp,
            onboardingCompletedAt: optimisticTimestamp,
          }
    );
  }, [user]);

  const needsOnboarding =
    profileStatus === "ready" && needsOnboardingPure(profile?.onboardingCompletedAt);

  const refreshEmailVerification = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    const uidAtCallTime = user.uid;
    const generationAtCallTime = sessionGenerationRef.current;
    await reloadCurrentUser(user);
    const next = user.emailVerified;
    // Checkpoint 7.1 hardening, extended for Batch A completion: this
    // call may resolve after the caller has logged out, switched to a
    // different account, OR logged out and back into this SAME uid -
    // the generation check catches that last case, which a uid-only
    // comparison can't. Never let a stale result clobber a DIFFERENT
    // session's emailVerified state. The return value below is still
    // accurate for whoever awaited THIS call; only the shared context
    // state is guarded.
    if (
      sessionGenerationRef.current === generationAtCallTime &&
      getCurrentUser()?.uid === uidAtCallTime
    ) {
      setEmailVerified(next);
    }
    return next;
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      loading,
      logout,
      emailVerified,
      refreshEmailVerification,
      profile,
      profileStatus,
      retryProfile,
      needsOnboarding,
      completeOnboarding,
    }),
    [
      user,
      loading,
      emailVerified,
      refreshEmailVerification,
      profile,
      profileStatus,
      retryProfile,
      needsOnboarding,
      completeOnboarding,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
