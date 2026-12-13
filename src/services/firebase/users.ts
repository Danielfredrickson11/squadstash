// Firestore user-profile writes (users/{uid} and publicUsers/{uid}).
// Extracted from app/(auth)/register.tsx so the same writes can be
// reused by app/(auth)/login.tsx's self-heal writes later.
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import type { DocumentData, Unsubscribe } from "firebase/firestore";
import { db } from "../../../firebase";
import type {
  PublicProfile,
  UpsertPublicProfileInput,
  UpsertUserProfileInput,
  UserProfile,
} from "../../types/domain";

export async function upsertUserProfile(
  input: UpsertUserProfileInput
): Promise<void> {
  const { uid, displayName, email, photoURL, includeCreatedAt } = input;

  const payload: Record<string, unknown> = {
    uid,
    displayName,
    email,
    photoURL,
    updatedAt: serverTimestamp(),
  };

  if (includeCreatedAt) {
    payload.createdAt = serverTimestamp();
    // Milestone 7 Checkpoint 7.4: only a brand-new account (registration,
    // the only caller that ever sets includeCreatedAt) gets this field
    // at all - see src/domain/onboarding.ts for why its ABSENCE on every
    // pre-existing account is exactly what keeps them from being forced
    // through onboarding retroactively.
    payload.onboardingCompletedAt = null;
  }

  await setDoc(doc(db, "users", uid), payload, { merge: true });
}

// Milestone 7 Checkpoint 7.4/7.6: live subscription on the private
// profile doc - the single source AuthContext hydrates both
// `profile` (Edit Profile prefill, "refresh everywhere" on save - a
// Firestore write's local cache update reaches every subscriber
// instantly, before the server even acks) and onboarding-eligibility
// from. onError is REQUIRED, not optional with a console.error
// fallback like some older subscriptions here - a profile load failure
// must be visibly recoverable (Batch A's deferred profile-
// initialization failure recovery), never silently swallowed.
export function subscribeToOwnUserProfile(
  uid: string,
  onChange: (profile: UserProfile | null) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, "users", uid),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(snap.data() as UserProfile);
    },
    onError
  );
}

export async function markOnboardingComplete(uid: string): Promise<void> {
  await setDoc(
    doc(db, "users", uid),
    { onboardingCompletedAt: serverTimestamp() },
    { merge: true }
  );
}

// One-off read for a Trip member's public profile (Checkpoint 7.7) -
// deliberately not a live subscription: this screen shows a single
// member's name/avatar/role, which doesn't need to track every future
// edit in real time the way the Trip Members list's own chunked
// subscription does.
export async function fetchPublicProfile(uid: string): Promise<PublicProfile | null> {
  const snap = await getDoc(doc(db, "publicUsers", uid));
  if (!snap.exists()) return null;
  const d = snap.data() as DocumentData;
  return {
    uid,
    displayName: String(d.displayName ?? ""),
    photoURL: String(d.photoURL ?? ""),
  };
}

export async function upsertPublicProfile(
  input: UpsertPublicProfileInput
): Promise<void> {
  const { uid, displayName, photoURL } = input;

  await setDoc(
    doc(db, "publicUsers", uid),
    {
      uid,
      displayName,
      photoURL,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

// Checkpoint 7.1 completion: the SAFE counterpart to upsertPublicProfile
// for a caller that only has a GUESSED fallback name (AuthContext's
// generic self-heal), never a user-provided one. login.tsx/register.tsx
// keep calling upsertPublicProfile directly and unconditionally - their
// name is authoritative and must always win. This function must never
// win against that: inside one transaction, it reads the current
// document and only writes the fallback when no real displayName is
// present yet, closing the race where a generic self-heal write could
// otherwise land AFTER (and silently clobber) the authoritative write
// from the SAME registration - a Firestore transaction (not a plain
// read-then-write) is required because a plain read-then-write still
// leaves a gap where a concurrent authoritative write could land between
// this function's own read and its write.
export async function ensurePublicProfileHasDisplayName(
  uid: string,
  fallback: { displayName: string; photoURL: string }
): Promise<void> {
  const ref = doc(db, "publicUsers", uid);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const existingName = snap.exists() ? (snap.data() as DocumentData).displayName : undefined;
    const hasRealName = typeof existingName === "string" && existingName.trim().length > 0;
    if (hasRealName) return;

    tx.set(
      ref,
      {
        uid,
        displayName: fallback.displayName,
        photoURL: fallback.photoURL,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  });
}

// Milestone 7 Batch A completion: the PRIVATE-profile counterpart to
// ensurePublicProfileHasDisplayName. Registration writes users/{uid}
// (private) and publicUsers/{uid} (public) as two separate calls
// (register.tsx) - a crash/network loss between them previously left
// the private doc permanently missing, since AuthContext's self-heal
// only ever repaired the public one. A later login now repairs the
// private doc too, with the same two invariants: never overwrite an
// established real displayName, and never touch an existing doc at all
// once it has one (so createdAt/email from the original, interrupted
// write are preserved exactly - this only ever fills in what a crash
// left missing).
export async function ensurePrivateProfileExists(
  uid: string,
  fallback: { displayName: string; email: string; photoURL: string }
): Promise<void> {
  const ref = doc(db, "users", uid);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);

    if (!snap.exists()) {
      tx.set(ref, {
        uid,
        displayName: fallback.displayName,
        email: fallback.email,
        photoURL: fallback.photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const existingName = (snap.data() as DocumentData).displayName;
    const hasRealName = typeof existingName === "string" && existingName.trim().length > 0;
    if (hasRealName) return;

    tx.set(
      ref,
      { displayName: fallback.displayName, updatedAt: serverTimestamp() },
      { merge: true }
    );
  });
}

export function subscribeToPublicUsersByIds(
  uids: string[],
  onChange: (users: PublicProfile[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const qRef = query(
    collection(db, "publicUsers"),
    where("__name__", "in", uids)
  );

  return onSnapshot(
    qRef,
    (snap) => {
      const next: PublicProfile[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as DocumentData;
        next.push({
          uid: docSnap.id,
          displayName: String(d.displayName ?? ""),
          photoURL: String(d.photoURL ?? ""),
        });
      });
      onChange(next);
    },
    onError
  );
}

// Firestore's own `in`-operator cap. subscribeToPublicUsersByIds above has
// no internal chunking - its one existing call site
// (app/(tabs)/buckets/index.tsx) chunks ad hoc itself. This is the same
// chunk size, extracted into one canonical, reusable implementation for
// Expense member resolution (Checkpoint 4D.1B), which can need profiles
// for a Trip's entire membership - uncapped in this codebase - well past
// this limit.
const PUBLIC_USERS_CHUNK_SIZE = 30;

// Pure, exported for direct testing: dedupes uids, then splits into
// chunks of at most `chunkSize`. Never issues a query itself.
export function chunkUids(
  uids: string[],
  chunkSize: number = PUBLIC_USERS_CHUNK_SIZE
): string[][] {
  const deduped = Array.from(new Set(uids));
  const chunks: string[][] = [];
  for (let i = 0; i < deduped.length; i += chunkSize) {
    chunks.push(deduped.slice(i, i + chunkSize));
  }
  return chunks;
}

// Chunked variant of subscribeToPublicUsersByIds, for a uid set that may
// exceed Firestore's 30-item `in`-query cap (Checkpoint 4D.1B). Does NOT
// change subscribeToPublicUsersByIds's own behavior/signature - existing
// callers (Buckets) are untouched.
//
// Behavior, frozen exactly:
// - `uids` is deduplicated before querying; an empty array synchronously
//   emits `[]` via a zero-query, no-op-unsubscribe subscription.
// - Each chunk gets its own `onSnapshot` listener; that chunk's LATEST
//   snapshot wholesale REPLACES its prior result (never appended), so a
//   profile that disappears from a later snapshot is correctly removed
//   from the next merged emission.
// - No merged aggregate is emitted until EVERY chunk has delivered its
//   first successful snapshot - otherwise a member belonging to a
//   not-yet-resolved chunk would incorrectly read as "confirmed absent"
//   rather than "still loading" (this distinction is the caller's own
//   "Loading member…" vs. "Trip member" UI copy, §9 of the UI preflight).
// - A terminal error on ANY chunk fails the WHOLE combined subscription:
//   every remaining chunk listener is torn down immediately, and the
//   error is surfaced through the single combined `onError` - never a
//   partial aggregate mixing successful and failed chunks.
// - The single returned `Unsubscribe` tears down every underlying chunk
//   listener together.
export function subscribeToPublicUsersByIdsChunked(
  uids: string[],
  onChange: (users: PublicProfile[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const chunks = chunkUids(uids);

  if (chunks.length === 0) {
    onChange([]);
    return () => {};
  }

  const chunkResults: (PublicProfile[] | undefined)[] = new Array(
    chunks.length
  ).fill(undefined);
  let failed = false;
  let unsubscribes: Unsubscribe[] = [];

  const unsubscribeAll: Unsubscribe = () => {
    unsubscribes.forEach((unsub) => unsub());
  };

  const emitIfComplete = () => {
    if (failed) return;
    if (chunkResults.some((result) => result === undefined)) return;
    const merged: PublicProfile[] = [];
    for (const result of chunkResults) {
      merged.push(...(result as PublicProfile[]));
    }
    onChange(merged);
  };

  unsubscribes = chunks.map((chunk, index) =>
    onSnapshot(
      query(collection(db, "publicUsers"), where("__name__", "in", chunk)),
      (snap) => {
        if (failed) return;
        const next: PublicProfile[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as DocumentData;
          next.push({
            uid: docSnap.id,
            displayName: String(d.displayName ?? ""),
            photoURL: String(d.photoURL ?? ""),
          });
        });
        chunkResults[index] = next;
        emitIfComplete();
      },
      (error) => {
        if (failed) return;
        failed = true;
        unsubscribeAll();
        if (onError) {
          onError(error);
        } else {
          console.error(
            "subscribeToPublicUsersByIdsChunked: chunk subscription failed",
            error
          );
        }
      }
    )
  );

  return unsubscribeAll;
}
