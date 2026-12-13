// Checkpoint 7.6 route-level tests for Edit Profile.
import React from "react";
import { act, create } from "react-test-renderer";

import EditProfile from "../edit";
import { useAuth } from "../../../../src/contexts/AuthContext";
import { updateAuthProfile } from "../../../../src/services/firebase/auth";
import { upsertPublicProfile, upsertUserProfile } from "../../../../src/services/firebase/users";

const mockBack = jest.fn();
jest.mock("expo-router", () => ({
  router: { back: (...args: unknown[]) => mockBack(...args) },
}));

jest.mock("../../../../src/contexts/AuthContext", () => ({
  useAuth: jest.fn(),
}));

jest.mock("../../../../src/services/firebase/auth", () => ({
  updateAuthProfile: jest.fn(),
}));

jest.mock("../../../../src/services/firebase/users", () => ({
  upsertPublicProfile: jest.fn(),
  upsertUserProfile: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockedUpdateAuthProfile = updateAuthProfile as jest.MockedFunction<typeof updateAuthProfile>;
const mockedUpsertUserProfile = upsertUserProfile as jest.MockedFunction<typeof upsertUserProfile>;
const mockedUpsertPublicProfile = upsertPublicProfile as jest.MockedFunction<typeof upsertPublicProfile>;

type Instance = { props: Record<string, unknown> };
type RootLike = { root: { findAllByProps: (props: Record<string, unknown>) => Instance[] } };

function findByLabel(tree: ReturnType<typeof create>, accessibilityLabel: string): Instance {
  const root = (tree as unknown as RootLike).root;
  const matches = root.findAllByProps({ accessibilityLabel });
  if (matches.length === 0) {
    throw new Error(`No instance found with accessibilityLabel "${accessibilityLabel}"`);
  }
  return matches[0];
}

function queryByLabel(tree: ReturnType<typeof create>, accessibilityLabel: string): Instance | null {
  const root = (tree as unknown as RootLike).root;
  const matches = root.findAllByProps({ accessibilityLabel });
  return matches.length > 0 ? matches[0] : null;
}

const user = { uid: "u1", displayName: null, email: "ada@example.com", photoURL: null };

function authWith(overrides: Record<string, unknown> = {}) {
  return {
    user,
    profile: { uid: "u1", displayName: "Ada Lovelace", photoURL: "preset:2" },
    profileStatus: "ready",
    retryProfile: jest.fn(),
    ...overrides,
  } as never;
}

beforeEach(() => {
  mockBack.mockReset();
  mockedUpdateAuthProfile.mockReset();
  mockedUpdateAuthProfile.mockResolvedValue(undefined);
  mockedUpsertUserProfile.mockReset();
  mockedUpsertUserProfile.mockResolvedValue(undefined);
  mockedUpsertPublicProfile.mockReset();
  mockedUpsertPublicProfile.mockResolvedValue(undefined);
});

describe("Edit Profile screen", () => {
  it("shows a loading state and no form while the profile is still loading", async () => {
    mockedUseAuth.mockReturnValue(authWith({ profileStatus: "loading", profile: null }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<EditProfile />);
    });
    expect(queryByLabel(tree, "Save")).toBeNull();
    expect(queryByLabel(tree, "Display name")).toBeNull();
  });

  it("shows a retryable error state when the profile failed to load, and never renders the form", async () => {
    const retryProfile = jest.fn();
    mockedUseAuth.mockReturnValue(authWith({ profileStatus: "error", profile: null, retryProfile }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<EditProfile />);
    });
    expect(queryByLabel(tree, "Save")).toBeNull();
    act(() => {
      (findByLabel(tree, "Try again").props.onPress as () => void)();
    });
    expect(retryProfile).toHaveBeenCalledTimes(1);
  });

  it("prefills the display name and avatar from the live profile", async () => {
    mockedUseAuth.mockReturnValue(authWith());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<EditProfile />);
    });
    expect(findByLabel(tree, "Display name").props.value).toBe("Ada Lovelace");
    expect(findByLabel(tree, "Avatar color 2, selected")).toBeTruthy();
  });

  it("disables Save for an empty name", async () => {
    mockedUseAuth.mockReturnValue(authWith());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<EditProfile />);
    });
    act(() => {
      (findByLabel(tree, "Display name").props.onChangeText as (t: string) => void)("");
    });
    expect(findByLabel(tree, "Save").props.disabled).toBe(true);
  });

  it("saves to the private doc, public doc, and Firebase Auth, in that order, then goes back", async () => {
    mockedUseAuth.mockReturnValue(authWith());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<EditProfile />);
    });

    act(() => {
      (findByLabel(tree, "Display name").props.onChangeText as (t: string) => void)("New Name");
    });
    act(() => {
      (findByLabel(tree, "Avatar color 4").props.onPress as () => void)();
    });

    await act(async () => {
      await (findByLabel(tree, "Save").props.onPress as () => Promise<void>)();
    });

    expect(mockedUpsertUserProfile).toHaveBeenCalledWith({
      uid: "u1",
      displayName: "New Name",
      email: "ada@example.com",
      photoURL: "preset:4",
    });
    expect(mockedUpsertPublicProfile).toHaveBeenCalledWith({
      uid: "u1",
      displayName: "New Name",
      photoURL: "preset:4",
    });
    expect(mockedUpdateAuthProfile).toHaveBeenCalledWith(user, { displayName: "New Name" });
    expect(mockBack).toHaveBeenCalledTimes(1);

    // Private write happened before the public write, which happened
    // before the Auth sync - the "least invasive first" order the
    // screen's own comment documents.
    const privateOrder = mockedUpsertUserProfile.mock.invocationCallOrder[0];
    const publicOrder = mockedUpsertPublicProfile.mock.invocationCallOrder[0];
    const authOrder = mockedUpdateAuthProfile.mock.invocationCallOrder[0];
    expect(privateOrder).toBeLessThan(publicOrder);
    expect(publicOrder).toBeLessThan(authOrder);
  });

  it("selecting the initials option clears the preset avatar and saves photoURL as null", async () => {
    mockedUseAuth.mockReturnValue(authWith());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<EditProfile />);
    });

    act(() => {
      (findByLabel(tree, "Use initials (no avatar color)").props.onPress as () => void)();
    });

    await act(async () => {
      await (findByLabel(tree, "Save").props.onPress as () => Promise<void>)();
    });

    expect(mockedUpsertUserProfile).toHaveBeenCalledWith(
      expect.objectContaining({ photoURL: null })
    );
    expect(mockedUpsertPublicProfile).toHaveBeenCalledWith(
      expect.objectContaining({ photoURL: "" })
    );
  });

  it("shows a retryable error and does not navigate back on save failure, preserving the entered values", async () => {
    mockedUpsertUserProfile.mockRejectedValueOnce(new Error("offline"));
    mockedUseAuth.mockReturnValue(authWith());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<EditProfile />);
    });

    act(() => {
      (findByLabel(tree, "Display name").props.onChangeText as (t: string) => void)("New Name");
    });

    await act(async () => {
      await (findByLabel(tree, "Save").props.onPress as () => Promise<void>)();
    });

    expect(mockBack).not.toHaveBeenCalled();
    expect(findByLabel(tree, "Display name").props.value).toBe("New Name");
  });

  it("prevents a second submission while the first is still in flight", async () => {
    let resolveSave: (() => void) | undefined;
    mockedUpsertUserProfile.mockReturnValueOnce(
      new Promise((resolve) => (resolveSave = () => resolve(undefined)))
    );
    mockedUseAuth.mockReturnValue(authWith());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<EditProfile />);
    });

    let firstCallPromise!: Promise<void>;
    act(() => {
      firstCallPromise = (findByLabel(tree, "Save").props.onPress as () => Promise<void>)();
    });
    expect(findByLabel(tree, "Save").props.disabled).toBe(true);

    await act(async () => {
      resolveSave?.();
      await firstCallPromise;
    });

    expect(mockedUpsertUserProfile).toHaveBeenCalledTimes(1);
  });

  it("Cancel navigates back without saving", async () => {
    mockedUseAuth.mockReturnValue(authWith());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<EditProfile />);
    });
    act(() => {
      (findByLabel(tree, "Cancel").props.onPress as () => void)();
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockedUpsertUserProfile).not.toHaveBeenCalled();
  });
});
