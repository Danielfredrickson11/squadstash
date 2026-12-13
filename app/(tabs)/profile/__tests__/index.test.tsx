// Checkpoint 7.5 route-level tests for the completed Profile screen.
import React from "react";
import { act, create } from "react-test-renderer";

import Profile from "../index";
import { useAuth } from "../../../../src/contexts/AuthContext";

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: (...args: unknown[]) => mockPush(...args), replace: (...args: unknown[]) => mockReplace(...args) }),
}));

jest.mock("../../../../src/contexts/AuthContext", () => ({
  useAuth: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

type JsonNode = { props: Record<string, unknown>; children: (JsonNode | string)[] | null };
type Instance = { props: Record<string, unknown> };
type RootLike = { root: { findAllByProps: (props: Record<string, unknown>) => Instance[] } };

function collectText(node: JsonNode | string | (JsonNode | string)[] | null): string {
  if (node === null || node === undefined) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(collectText).join("");
  return collectText(node.children);
}

function findByLabel(tree: ReturnType<typeof create>, accessibilityLabel: string): Instance {
  const root = (tree as unknown as RootLike).root;
  const matches = root.findAllByProps({ accessibilityLabel });
  if (matches.length === 0) {
    throw new Error(`No instance found with accessibilityLabel "${accessibilityLabel}"`);
  }
  return matches[0];
}

function baseAuth(overrides: Record<string, unknown> = {}) {
  return {
    user: { uid: "u1", displayName: null, email: "ada@example.com" },
    profile: null,
    profileStatus: "loading",
    emailVerified: false,
    logout: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  } as never;
}

beforeEach(() => {
  mockPush.mockReset();
  mockReplace.mockReset();
});

describe("Profile screen", () => {
  it("prefers the live Firestore profile's displayName over Auth's own", async () => {
    mockedUseAuth.mockReturnValue(
      baseAuth({
        user: { uid: "u1", displayName: "Auth Name", email: "ada@example.com" },
        profile: { uid: "u1", displayName: "Firestore Name", photoURL: null },
        profileStatus: "ready",
      })
    );
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Profile />);
    });
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("Firestore Name");
    expect(text).not.toContain("Auth Name");
  });

  it("shows the private email and verification status from Auth", async () => {
    mockedUseAuth.mockReturnValue(baseAuth({ emailVerified: true }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Profile />);
    });
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("ada@example.com");
    expect(text).toContain("Verified");
  });

  it("shows Not verified when emailVerified is false", async () => {
    mockedUseAuth.mockReturnValue(baseAuth({ emailVerified: false }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Profile />);
    });
    expect(collectText(tree.toJSON() as JsonNode)).toContain("Not verified");
  });

  it("shows a non-blocking notice when the profile failed to load, without hiding the rest of the screen", async () => {
    mockedUseAuth.mockReturnValue(baseAuth({ profileStatus: "error" }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Profile />);
    });
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text.toLowerCase()).toContain("couldn");
    // Log Out must still be reachable even when the profile errored.
    expect(() => findByLabel(tree, "Log Out")).not.toThrow();
  });

  it("Edit Profile navigates to the edit route", async () => {
    mockedUseAuth.mockReturnValue(baseAuth({ profileStatus: "ready" }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Profile />);
    });
    act(() => {
      (findByLabel(tree, "Edit Profile").props.onPress as () => void)();
    });
    expect(mockPush).toHaveBeenCalledWith("/(tabs)/profile/edit");
  });

  it("Settings navigates to the settings route (Checkpoint 7.8)", async () => {
    mockedUseAuth.mockReturnValue(baseAuth({ profileStatus: "ready" }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Profile />);
    });
    act(() => {
      (findByLabel(tree, "Settings").props.onPress as () => void)();
    });
    expect(mockPush).toHaveBeenCalledWith("/(tabs)/profile/settings");
  });

  it("Log Out signs out and navigates to Login", async () => {
    const logout = jest.fn().mockResolvedValue(undefined);
    mockedUseAuth.mockReturnValue(baseAuth({ logout }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Profile />);
    });
    await act(async () => {
      await (findByLabel(tree, "Log Out").props.onPress as () => Promise<void>)();
    });
    expect(logout).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/(auth)/login");
  });
});
