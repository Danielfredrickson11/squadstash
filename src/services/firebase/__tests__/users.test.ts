// Tests for the profile-chunking additions to src/services/firebase/
// users.ts (Checkpoint 4D.1B): chunkUids (pure) and
// subscribeToPublicUsersByIdsChunked (Firestore-SDK-dependent wiring).
//
// "firebase/firestore" is mocked so Jest never attempts to parse the real
// "firebase" package's ESM build (see the identical, more-detailed comment
// in expenses.test.ts for why) - the imports here follow the same
// import-first-then-jest.mock ordering for the same import/first-lint
// reason; jest.mock() calls are hoisted above every import in this file
// regardless of their own textual position.
import {
  chunkUids,
  ensurePrivateProfileExists,
  ensurePublicProfileHasDisplayName,
  fetchPublicProfile,
  markOnboardingComplete,
  subscribeToOwnUserProfile,
  subscribeToPublicUsersByIdsChunked,
  upsertUserProfile,
} from "../users";
import {
  collection as mockCollection,
  getDoc as mockGetDoc,
  onSnapshot as mockOnSnapshot,
  runTransaction as mockRunTransaction,
  setDoc as mockSetDoc,
  where as mockWhere,
} from "firebase/firestore";
import type { PublicProfile } from "../../../types/domain";

jest.mock("firebase/firestore", () => ({
  collection: jest.fn((..._args: unknown[]) => ({__type: "collection"})),
  doc: jest.fn((..._args: unknown[]) => ({__type: "docRef"})),
  getDoc: jest.fn(),
  onSnapshot: jest.fn(),
  query: jest.fn((...args: unknown[]) => ({__type: "query", args})),
  runTransaction: jest.fn(),
  serverTimestamp: jest.fn(() => ({__type: "serverTimestamp"})),
  setDoc: jest.fn(),
  where: jest.fn((...args: unknown[]) => ({__type: "where", args})),
}));

jest.mock("../../../../firebase", () => ({
  db: {__type: "db"},
}));

const mockCollectionFn = mockCollection as unknown as jest.Mock;
const mockOnSnapshotFn = mockOnSnapshot as unknown as jest.Mock;
const mockWhereFn = mockWhere as unknown as jest.Mock;
const mockGetDocFn = mockGetDoc as unknown as jest.Mock;
const mockSetDocFn = mockSetDoc as unknown as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

function profile(uid: string): PublicProfile {
  return {uid, displayName: `User ${uid}`, photoURL: ""};
}

function fakeSnap(profiles: PublicProfile[]) {
  return {
    forEach: (cb: (docSnap: {id: string; data: () => Record<string, unknown>}) => void) => {
      profiles.forEach((p) =>
        cb({id: p.uid, data: () => ({displayName: p.displayName, photoURL: p.photoURL})})
      );
    },
  };
}

describe("chunkUids", () => {
  it("dedupes uids before chunking", () => {
    expect(chunkUids(["a", "b", "a", "c", "b"])).toEqual([["a", "b", "c"]]);
  });

  it("returns exactly one chunk for exactly 30 ids", () => {
    const uids = Array.from({length: 30}, (_, i) => `uid-${i}`);
    const chunks = chunkUids(uids);
    expect(chunks.length).toBe(1);
    expect(chunks[0].length).toBe(30);
  });

  it("returns two chunks for 31 ids", () => {
    const uids = Array.from({length: 31}, (_, i) => `uid-${i}`);
    const chunks = chunkUids(uids);
    expect(chunks.length).toBe(2);
    expect(chunks[0].length).toBe(30);
    expect(chunks[1].length).toBe(1);
  });

  it("returns an empty array of chunks for an empty input", () => {
    expect(chunkUids([])).toEqual([]);
  });
});

describe("subscribeToPublicUsersByIdsChunked", () => {
  it("emits [] synchronously with zero Firestore queries/listeners for an empty uid list", () => {
    const onChange = jest.fn();
    const unsubscribe = subscribeToPublicUsersByIdsChunked([], onChange);
    expect(onChange).toHaveBeenCalledWith([]);
    expect(mockCollectionFn).not.toHaveBeenCalled();
    expect(mockOnSnapshotFn).not.toHaveBeenCalled();
    expect(() => unsubscribe()).not.toThrow();
  });

  it("issues exactly one chunk query for 31 uids split 30/1", () => {
    const onChange = jest.fn();
    mockOnSnapshotFn.mockImplementation((_q, onNext) => {
      onNext(fakeSnap([]));
      return () => {};
    });
    const uids = Array.from({length: 31}, (_, i) => `uid-${i}`);
    subscribeToPublicUsersByIdsChunked(uids, onChange);
    expect(mockOnSnapshotFn).toHaveBeenCalledTimes(2);
    const chunkSizes = mockWhereFn.mock.calls.map(
      (call: unknown[]) => (call[2] as string[]).length
    );
    expect(chunkSizes.sort((a, b) => a - b)).toEqual([1, 30]);
  });

  it("does not emit a merged result until EVERY chunk has delivered its first snapshot", () => {
    const onChange = jest.fn();
    const listeners: ((snap: ReturnType<typeof fakeSnap>) => void)[] = [];
    mockOnSnapshotFn.mockImplementation((_q, onNext) => {
      listeners.push(onNext);
      return () => {};
    });
    const uids = Array.from({length: 31}, (_, i) => `uid-${i}`);
    subscribeToPublicUsersByIdsChunked(uids, onChange);

    expect(listeners.length).toBe(2);
    listeners[0](fakeSnap([profile("uid-0")]));
    expect(onChange).not.toHaveBeenCalled(); // chunk 2 hasn't delivered yet

    listeners[1](fakeSnap([profile("uid-30")]));
    expect(onChange).toHaveBeenCalledTimes(1);
    const merged = onChange.mock.calls[0][0] as PublicProfile[];
    expect(merged.map((p) => p.uid).sort()).toEqual(["uid-0", "uid-30"]);
  });

  it("a later snapshot on one chunk REPLACES that chunk's prior result, not appends to it", () => {
    const onChange = jest.fn();
    const listeners: ((snap: ReturnType<typeof fakeSnap>) => void)[] = [];
    mockOnSnapshotFn.mockImplementation((_q, onNext) => {
      listeners.push(onNext);
      return () => {};
    });
    subscribeToPublicUsersByIdsChunked(["a", "b"], onChange);

    listeners[0](fakeSnap([profile("a"), profile("b")]));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect((onChange.mock.calls[0][0] as PublicProfile[]).map((p) => p.uid).sort()).toEqual(["a", "b"]);

    // "b" disappears in a later snapshot of the SAME chunk listener.
    listeners[0](fakeSnap([profile("a")]));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect((onChange.mock.calls[1][0] as PublicProfile[]).map((p) => p.uid)).toEqual(["a"]);
  });

  it("a terminal error on one chunk fails the whole subscription and tears down every chunk listener", () => {
    const onChange = jest.fn();
    const onError = jest.fn();
    const unsubscribeChunk0 = jest.fn();
    const unsubscribeChunk1 = jest.fn();
    let call = 0;
    let errorCb: ((error: unknown) => void) | undefined;
    mockOnSnapshotFn.mockImplementation((_q, _onNext, onErr) => {
      call++;
      if (call === 1) {
        errorCb = onErr;
        return unsubscribeChunk0;
      }
      return unsubscribeChunk1;
    });
    const uids = Array.from({length: 31}, (_, i) => `uid-${i}`);
    subscribeToPublicUsersByIdsChunked(uids, onChange, onError);

    const boom = new Error("permission-denied");
    errorCb?.(boom);

    expect(onError).toHaveBeenCalledWith(boom);
    expect(onChange).not.toHaveBeenCalled();
    expect(unsubscribeChunk0).toHaveBeenCalledTimes(1);
    expect(unsubscribeChunk1).toHaveBeenCalledTimes(1);
  });

  it("never emits a partial aggregate mixing a successful chunk with a failed one", () => {
    const onChange = jest.fn();
    const onError = jest.fn();
    const listeners: ((snap: ReturnType<typeof fakeSnap>) => void)[] = [];
    const errorCbs: ((error: unknown) => void)[] = [];
    mockOnSnapshotFn.mockImplementation((_q, onNext, onErr) => {
      listeners.push(onNext);
      errorCbs.push(onErr);
      return () => {};
    });
    const uids = Array.from({length: 31}, (_, i) => `uid-${i}`);
    subscribeToPublicUsersByIdsChunked(uids, onChange, onError);

    listeners[0](fakeSnap([profile("uid-0")])); // chunk 0 succeeds
    errorCbs[1](new Error("boom")); // chunk 1 fails

    expect(onChange).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("the combined unsubscribe tears down every underlying chunk listener", () => {
    const unsubscribeChunk0 = jest.fn();
    const unsubscribeChunk1 = jest.fn();
    let call = 0;
    mockOnSnapshotFn.mockImplementation(() => {
      call++;
      return call === 1 ? unsubscribeChunk0 : unsubscribeChunk1;
    });
    const uids = Array.from({length: 31}, (_, i) => `uid-${i}`);
    const unsubscribe = subscribeToPublicUsersByIdsChunked(uids, jest.fn());
    unsubscribe();
    expect(unsubscribeChunk0).toHaveBeenCalledTimes(1);
    expect(unsubscribeChunk1).toHaveBeenCalledTimes(1);
  });

  it("falls back to console.error when no onError is supplied on a chunk failure", () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    let errorCb: ((error: unknown) => void) | undefined;
    mockOnSnapshotFn.mockImplementation((_q, _onNext, onErr) => {
      errorCb = onErr;
      return () => {};
    });
    subscribeToPublicUsersByIdsChunked(["a"], jest.fn());
    errorCb?.(new Error("boom"));
    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});

describe("ensurePublicProfileHasDisplayName", () => {
  const mockRunTransactionFn = mockRunTransaction as unknown as jest.Mock;

  function fakeTx(existingData: Record<string, unknown> | undefined) {
    return {
      get: jest.fn().mockResolvedValue({
        exists: () => existingData !== undefined,
        data: () => existingData,
      }),
      set: jest.fn(),
    };
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("writes the fallback when no document exists yet", async () => {
    const tx = fakeTx(undefined);
    mockRunTransactionFn.mockImplementation(async (_db, callback) => callback(tx));

    await ensurePublicProfileHasDisplayName("u1", {
      displayName: "ada",
      photoURL: "",
    });

    expect(tx.set).toHaveBeenCalledTimes(1);
    const [, data] = tx.set.mock.calls[0];
    expect(data.displayName).toBe("ada");
    expect(data.uid).toBe("u1");
  });

  it("writes the fallback when the document exists but has no real name", async () => {
    const tx = fakeTx({ uid: "u1", displayName: "" });
    mockRunTransactionFn.mockImplementation(async (_db, callback) => callback(tx));

    await ensurePublicProfileHasDisplayName("u1", {
      displayName: "ada",
      photoURL: "",
    });

    expect(tx.set).toHaveBeenCalledTimes(1);
  });

  it("never overwrites an already-present real display name", async () => {
    const tx = fakeTx({ uid: "u1", displayName: "Ada Lovelace" });
    mockRunTransactionFn.mockImplementation(async (_db, callback) => callback(tx));

    await ensurePublicProfileHasDisplayName("u1", {
      displayName: "ada",
      photoURL: "",
    });

    expect(tx.set).not.toHaveBeenCalled();
  });

  it("reads and decides inside the SAME transaction (race-safety: no separate read-then-write)", async () => {
    // The whole point of using runTransaction instead of a plain
    // getDoc()-then-setDoc() is that the decision and the write are
    // atomic against a concurrent write - this test just confirms the
    // read happens via the transaction handle, not a standalone call.
    const tx = fakeTx(undefined);
    mockRunTransactionFn.mockImplementation(async (_db, callback) => callback(tx));

    await ensurePublicProfileHasDisplayName("u1", {
      displayName: "ada",
      photoURL: "",
    });

    expect(tx.get).toHaveBeenCalledTimes(1);
    expect(mockRunTransactionFn).toHaveBeenCalledTimes(1);
  });
});

describe("ensurePrivateProfileExists", () => {
  const mockRunTransactionFn = mockRunTransaction as unknown as jest.Mock;

  function fakeTx(existingData: Record<string, unknown> | undefined) {
    return {
      get: jest.fn().mockResolvedValue({
        exists: () => existingData !== undefined,
        data: () => existingData,
      }),
      set: jest.fn(),
    };
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("creates the full doc (including email and createdAt) when none exists yet - recovers an interrupted registration", async () => {
    const tx = fakeTx(undefined);
    mockRunTransactionFn.mockImplementation(async (_db, callback) => callback(tx));

    await ensurePrivateProfileExists("u1", {
      displayName: "ada",
      email: "ada@example.com",
      photoURL: "",
    });

    expect(tx.set).toHaveBeenCalledTimes(1);
    const [, data, options] = tx.set.mock.calls[0];
    expect(data.uid).toBe("u1");
    expect(data.displayName).toBe("ada");
    expect(data.email).toBe("ada@example.com");
    expect(data.createdAt).toEqual({ __type: "serverTimestamp" });
    // A brand-new doc is a plain set, never a merge - there is nothing
    // pre-existing it could need to preserve.
    expect(options).toBeUndefined();
  });

  it("merges in only the fallback name when the doc exists but has no real name - never touches email/createdAt", async () => {
    const tx = fakeTx({ uid: "u1", email: "original@example.com", displayName: "" });
    mockRunTransactionFn.mockImplementation(async (_db, callback) => callback(tx));

    await ensurePrivateProfileExists("u1", {
      displayName: "ada",
      email: "ada@example.com",
      photoURL: "",
    });

    expect(tx.set).toHaveBeenCalledTimes(1);
    const [, data, options] = tx.set.mock.calls[0];
    expect(data.displayName).toBe("ada");
    expect(data.email).toBeUndefined();
    expect(data.createdAt).toBeUndefined();
    expect(options).toEqual({ merge: true });
  });

  it("never overwrites an already-present real display name, or anything else, once the doc has one", async () => {
    const tx = fakeTx({ uid: "u1", email: "original@example.com", displayName: "Ada Lovelace" });
    mockRunTransactionFn.mockImplementation(async (_db, callback) => callback(tx));

    await ensurePrivateProfileExists("u1", {
      displayName: "ada",
      email: "ada@example.com",
      photoURL: "",
    });

    expect(tx.set).not.toHaveBeenCalled();
  });

  it("reads and decides inside the SAME transaction (race-safety: no separate read-then-write)", async () => {
    const tx = fakeTx(undefined);
    mockRunTransactionFn.mockImplementation(async (_db, callback) => callback(tx));

    await ensurePrivateProfileExists("u1", {
      displayName: "ada",
      email: "ada@example.com",
      photoURL: "",
    });

    expect(tx.get).toHaveBeenCalledTimes(1);
    expect(mockRunTransactionFn).toHaveBeenCalledTimes(1);
  });
});

describe("upsertUserProfile - onboarding field (Milestone 7 Checkpoint 7.4)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("explicitly writes onboardingCompletedAt: null ONLY when includeCreatedAt is true (registration)", async () => {
    await upsertUserProfile({
      uid: "u1",
      displayName: "Ada",
      email: "ada@example.com",
      photoURL: null,
      includeCreatedAt: true,
    });

    const [, payload] = mockSetDocFn.mock.calls[0];
    expect(payload.onboardingCompletedAt).toBeNull();
    expect(payload.createdAt).toEqual({ __type: "serverTimestamp" });
  });

  it("never touches onboardingCompletedAt on a self-heal/edit write (includeCreatedAt false/absent)", async () => {
    await upsertUserProfile({
      uid: "u1",
      displayName: "Ada",
      email: "ada@example.com",
      photoURL: null,
    });

    const [, payload] = mockSetDocFn.mock.calls[0];
    expect("onboardingCompletedAt" in payload).toBe(false);
    expect("createdAt" in payload).toBe(false);
  });
});

describe("markOnboardingComplete", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("merge-writes a server timestamp onto onboardingCompletedAt only", async () => {
    await markOnboardingComplete("u1");
    expect(mockSetDocFn).toHaveBeenCalledWith(
      expect.anything(),
      { onboardingCompletedAt: { __type: "serverTimestamp" } },
      { merge: true }
    );
  });
});

describe("subscribeToOwnUserProfile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("maps an existing document's data through to onChange", () => {
    const onChange = jest.fn();
    const onError = jest.fn();
    mockOnSnapshotFn.mockImplementation((_ref, onNext) => {
      onNext({ exists: () => true, data: () => ({ uid: "u1", displayName: "Ada" }) });
      return () => {};
    });

    subscribeToOwnUserProfile("u1", onChange, onError);

    expect(onChange).toHaveBeenCalledWith({ uid: "u1", displayName: "Ada" });
    expect(onError).not.toHaveBeenCalled();
  });

  it("calls onChange with null when the document doesn't exist", () => {
    const onChange = jest.fn();
    mockOnSnapshotFn.mockImplementation((_ref, onNext) => {
      onNext({ exists: () => false, data: () => undefined });
      return () => {};
    });

    subscribeToOwnUserProfile("u1", onChange, jest.fn());

    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("forwards a listener error to onError, never to onChange", () => {
    const onChange = jest.fn();
    const onError = jest.fn();
    const boom = new Error("permission-denied");
    mockOnSnapshotFn.mockImplementation((_ref, _onNext, onErr) => {
      onErr(boom);
      return () => {};
    });

    subscribeToOwnUserProfile("u1", onChange, onError);

    expect(onError).toHaveBeenCalledWith(boom);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("fetchPublicProfile (Checkpoint 7.7)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns a mapped profile, defaulting missing fields safely", async () => {
    mockGetDocFn.mockResolvedValue({
      exists: () => true,
      data: () => ({ displayName: "Ada" }),
    });

    const result = await fetchPublicProfile("u1");
    expect(result).toEqual({ uid: "u1", displayName: "Ada", photoURL: "" });
  });

  it("returns null when the document doesn't exist - never throws", async () => {
    mockGetDocFn.mockResolvedValue({ exists: () => false });
    const result = await fetchPublicProfile("ghost");
    expect(result).toBeNull();
  });
});
