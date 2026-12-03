import React from "react";
import { act, create } from "react-test-renderer";

import ForgotPassword from "../forgot-password";
import { requestPasswordReset } from "../../../src/services/firebase/auth";

const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));

jest.mock("../../../src/services/firebase/auth", () => ({
  requestPasswordReset: jest.fn(),
}));

const mockedRequestReset = requestPasswordReset as jest.MockedFunction<typeof requestPasswordReset>;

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

beforeEach(() => {
  mockReplace.mockReset();
  mockedRequestReset.mockReset();
});

async function renderScreen() {
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<ForgotPassword />);
  });
  return tree;
}

describe("Forgot Password screen", () => {
  it("shows the generic success message when the email genuinely has an account", async () => {
    mockedRequestReset.mockResolvedValue(undefined);
    const tree = await renderScreen();

    act(() => {
      (findByLabel(tree, "Email").props.onChangeText as (t: string) => void)("real@example.com");
    });
    await act(async () => {
      await (findByLabel(tree, "Send reset link").props.onPress as () => Promise<void>)();
    });

    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("If an account exists for that email");
  });

  it("shows the IDENTICAL generic success message when the email has no account (enumeration safety)", async () => {
    mockedRequestReset.mockRejectedValue({ code: "auth/user-not-found" });
    const tree = await renderScreen();

    act(() => {
      (findByLabel(tree, "Email").props.onChangeText as (t: string) => void)("nobody@example.com");
    });
    await act(async () => {
      await (findByLabel(tree, "Send reset link").props.onPress as () => Promise<void>)();
    });

    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("If an account exists for that email");
  });

  it("shows a distinct error (not the success state) for a genuine failure", async () => {
    mockedRequestReset.mockRejectedValue({ code: "auth/too-many-requests" });
    const tree = await renderScreen();

    act(() => {
      (findByLabel(tree, "Email").props.onChangeText as (t: string) => void)("real@example.com");
    });
    await act(async () => {
      await (findByLabel(tree, "Send reset link").props.onPress as () => Promise<void>)();
    });

    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).not.toContain("If an account exists for that email");
    expect(text).toContain("Too many attempts");
  });

  it("disables submission for an invalid email", async () => {
    const tree = await renderScreen();
    act(() => {
      (findByLabel(tree, "Email").props.onChangeText as (t: string) => void)("not-an-email");
    });
    expect(findByLabel(tree, "Send reset link").props.disabled).toBe(true);
    expect(mockedRequestReset).not.toHaveBeenCalled();
  });

  it("navigates back to Login", async () => {
    const tree = await renderScreen();
    act(() => {
      (findByLabel(tree, "Back to Login").props.onPress as () => void)();
    });
    expect(mockReplace).toHaveBeenCalledWith("/(auth)/login");
  });
});
