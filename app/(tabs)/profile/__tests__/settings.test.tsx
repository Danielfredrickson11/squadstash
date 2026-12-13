// Checkpoint 7.8 route-level tests for the Account Settings screen.
import React from "react";
import { ScrollView } from "react-native";
import { act, create } from "react-test-renderer";

import Settings from "../settings";
import { useAuth } from "../../../../src/contexts/AuthContext";

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();
jest.mock("expo-router", () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: (...args: unknown[]) => mockBack(...args),
  },
}));

jest.mock("expo-constants", () => ({ expoConfig: { version: "1.0.0" } }));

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

function queryAllByLabel(tree: ReturnType<typeof create>, accessibilityLabel: string): Instance[] {
  const root = (tree as unknown as RootLike).root;
  return root.findAllByProps({ accessibilityLabel });
}

function baseAuth(overrides: Record<string, unknown> = {}) {
  return {
    user: { uid: "u1", displayName: null, email: "ada@example.com" },
    profile: { uid: "u1", displayName: "Ada Lovelace", photoURL: null },
    emailVerified: false,
    logout: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  } as never;
}

beforeEach(() => {
  mockPush.mockReset();
  mockReplace.mockReset();
  mockBack.mockReset();
});

describe("Settings screen", () => {
  it("shows account information from the live profile", async () => {
    mockedUseAuth.mockReturnValue(baseAuth());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    expect(collectText(tree.toJSON() as JsonNode)).toContain("Ada Lovelace");
  });

  it("shows the private email and verification status", async () => {
    mockedUseAuth.mockReturnValue(baseAuth({ emailVerified: true }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("ada@example.com");
    expect(text).toContain("Verified");
  });

  it("shows the app name and authoritative version, with no fabricated support/legal info", async () => {
    mockedUseAuth.mockReturnValue(baseAuth());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("SquadStash");
    expect(text).toContain("1.0.0");
    expect(text.toLowerCase()).not.toContain("support@");
    expect(text.toLowerCase()).not.toContain("privacy policy");
    expect(text.toLowerCase()).not.toContain("terms of service");
  });

  it("Checkpoint 7.8 correction: never mounts a second EmailVerificationBanner - (tabs)/_layout.tsx already renders the one global instance", async () => {
    mockedUseAuth.mockReturnValue(baseAuth({ emailVerified: false }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    // EmailVerificationBanner's own outer View carries exactly this
    // accessibilityLabel - zero matches here proves Settings itself no
    // longer renders a duplicate copy of it.
    expect(queryAllByLabel(tree, "Email verification banner").length).toBe(0);
  });

  it("Checkpoint 7.8 correction: content is scrollable so Password/About/Logout remain reachable on short viewports", async () => {
    mockedUseAuth.mockReturnValue(baseAuth());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    const root = (tree as unknown as { root: { findByType: (t: unknown) => { props: Record<string, unknown> } } }).root;
    const scrollView = root.findByType(ScrollView);
    const contentStyle = scrollView.props.contentContainerStyle as { paddingBottom: number };
    // Must clear the floating BottomNav tab bar (56px) with real margin,
    // not just a token amount.
    expect(contentStyle.paddingBottom).toBeGreaterThanOrEqual(80);
  });

  it("Edit Profile navigates to the edit route", async () => {
    mockedUseAuth.mockReturnValue(baseAuth());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    act(() => {
      (findByLabel(tree, "Edit Profile").props.onPress as () => void)();
    });
    expect(mockPush).toHaveBeenCalledWith("/(tabs)/profile/edit");
  });

  it("Change Password navigates to the change-password route", async () => {
    mockedUseAuth.mockReturnValue(baseAuth());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    act(() => {
      (findByLabel(tree, "Change Password").props.onPress as () => void)();
    });
    expect(mockPush).toHaveBeenCalledWith("/(tabs)/profile/change-password");
  });

  it("Back navigates back", async () => {
    mockedUseAuth.mockReturnValue(baseAuth());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    act(() => {
      (findByLabel(tree, "Back").props.onPress as () => void)();
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("Log Out signs out and navigates to Login", async () => {
    const logout = jest.fn().mockResolvedValue(undefined);
    mockedUseAuth.mockReturnValue(baseAuth({ logout }));
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    await act(async () => {
      await (findByLabel(tree, "Log Out").props.onPress as () => Promise<void>)();
    });
    expect(logout).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/(auth)/login");
  });

  it("never renders a destructive/delete-account control (deferred to Checkpoint 7.9)", async () => {
    mockedUseAuth.mockReturnValue(baseAuth());
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Settings />);
    });
    const text = collectText(tree.toJSON() as JsonNode).toLowerCase();
    expect(text).not.toContain("delete account");
    expect(text).not.toContain("delete my account");
  });
});
