import React from "react";
import { act, create } from "react-test-renderer";

import { EmailVerificationBanner } from "../EmailVerificationBanner";
import { useAuth } from "../../../src/contexts/AuthContext";
import { sendVerificationEmail } from "../../../src/services/firebase/auth";

jest.mock("../../../src/contexts/AuthContext", () => ({
  useAuth: jest.fn(),
}));

jest.mock("../../../src/services/firebase/auth", () => ({
  sendVerificationEmail: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockedSendVerification = sendVerificationEmail as jest.MockedFunction<
  typeof sendVerificationEmail
>;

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

function findAllByLabel(tree: ReturnType<typeof create>, accessibilityLabel: string): Instance[] {
  const root = (tree as unknown as RootLike).root;
  return root.findAllByProps({ accessibilityLabel });
}

const mockRefresh = jest.fn();

beforeEach(() => {
  jest.useFakeTimers();
  mockedSendVerification.mockReset();
  mockRefresh.mockReset();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("EmailVerificationBanner", () => {
  it("renders nothing when there is no user", () => {
    mockedUseAuth.mockReturnValue({
      user: null,
      loading: false,
      logout: jest.fn(),
      emailVerified: false,
      refreshEmailVerification: mockRefresh,
    } as never);

    let tree!: ReturnType<typeof create>;
    act(() => {
      tree = create(<EmailVerificationBanner />);
    });
    expect(findAllByLabel(tree, "Email verification banner")).toHaveLength(0);
  });

  it("renders nothing once the email is verified", () => {
    mockedUseAuth.mockReturnValue({
      user: { uid: "u1" },
      loading: false,
      logout: jest.fn(),
      emailVerified: true,
      refreshEmailVerification: mockRefresh,
    } as never);

    let tree!: ReturnType<typeof create>;
    act(() => {
      tree = create(<EmailVerificationBanner />);
    });
    expect(findAllByLabel(tree, "Email verification banner")).toHaveLength(0);
  });

  it("shows the banner and resends, then enforces a cooldown", async () => {
    mockedUseAuth.mockReturnValue({
      user: { uid: "u1" },
      loading: false,
      logout: jest.fn(),
      emailVerified: false,
      refreshEmailVerification: mockRefresh,
    } as never);
    mockedSendVerification.mockResolvedValue(undefined);

    let tree!: ReturnType<typeof create>;
    act(() => {
      tree = create(<EmailVerificationBanner />);
    });

    expect(findAllByLabel(tree, "Email verification banner").length).toBeGreaterThan(0);

    await act(async () => {
      await (findByLabel(tree, "Resend verification email").props.onPress as () => Promise<void>)();
    });

    expect(mockedSendVerification).toHaveBeenCalledTimes(1);
    expect(findByLabel(tree, "Resend verification email").props.disabled).toBe(true);

    await act(async () => {
      await (findByLabel(tree, "Resend verification email").props.onPress as () => Promise<void>)();
    });
    expect(mockedSendVerification).toHaveBeenCalledTimes(1);
  });

  it("calls refreshEmailVerification when 'I've verified' is pressed", async () => {
    mockedUseAuth.mockReturnValue({
      user: { uid: "u1" },
      loading: false,
      logout: jest.fn(),
      emailVerified: false,
      refreshEmailVerification: mockRefresh,
    } as never);
    mockRefresh.mockResolvedValue(true);

    let tree!: ReturnType<typeof create>;
    act(() => {
      tree = create(<EmailVerificationBanner />);
    });

    await act(async () => {
      await (findByLabel(tree, "Refresh verification status").props.onPress as () => Promise<void>)();
    });

    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("shows a safe error if resending fails, without crashing", async () => {
    mockedUseAuth.mockReturnValue({
      user: { uid: "u1" },
      loading: false,
      logout: jest.fn(),
      emailVerified: false,
      refreshEmailVerification: mockRefresh,
    } as never);
    mockedSendVerification.mockRejectedValue({
      code: "auth/too-many-requests",
      message: "Firebase: Error (auth/too-many-requests).",
    });

    let tree!: ReturnType<typeof create>;
    act(() => {
      tree = create(<EmailVerificationBanner />);
    });

    await act(async () => {
      await (findByLabel(tree, "Resend verification email").props.onPress as () => Promise<void>)();
    });

    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).not.toContain("Firebase: Error");
  });
});
