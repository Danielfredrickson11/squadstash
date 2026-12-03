// Route-level test for the Login screen (Checkpoint 7.1), mirroring
// app/(tabs)/trips/[tripId]/__tests__/terms.test.tsx's own established
// react-test-renderer + expo-router/service-module-mock convention.
import React from "react";
import { act, create } from "react-test-renderer";

import Login from "../login";
import { signIn } from "../../../src/services/firebase/auth";
import {
  ensurePrivateProfileExists,
  ensurePublicProfileHasDisplayName,
} from "../../../src/services/firebase/users";

const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock("../../../src/services/firebase/auth", () => ({
  signIn: jest.fn(),
}));

jest.mock("../../../src/services/firebase/users", () => ({
  ensurePrivateProfileExists: jest.fn(),
  ensurePublicProfileHasDisplayName: jest.fn(),
}));

const mockedSignIn = signIn as jest.MockedFunction<typeof signIn>;
const mockedEnsurePrivate = ensurePrivateProfileExists as jest.MockedFunction<
  typeof ensurePrivateProfileExists
>;
const mockedEnsurePublic = ensurePublicProfileHasDisplayName as jest.MockedFunction<
  typeof ensurePublicProfileHasDisplayName
>;

type JsonNode = {
  props: Record<string, unknown>;
  children: (JsonNode | string)[] | null;
};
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
  mockedSignIn.mockReset();
  mockedEnsurePrivate.mockReset();
  mockedEnsurePublic.mockReset();
  mockedEnsurePrivate.mockResolvedValue(undefined);
  mockedEnsurePublic.mockResolvedValue(undefined);
});

function typeInto(tree: ReturnType<typeof create>, label: string, text: string) {
  act(() => {
    (findByLabel(tree, label).props.onChangeText as (t: string) => void)(text);
  });
}

async function renderLogin() {
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<Login />);
  });
  return tree;
}

describe("Login screen", () => {
  it("disables Log In until a valid email and a password are entered", async () => {
    const tree = await renderLogin();
    expect(findByLabel(tree, "Log In").props.disabled).toBe(true);

    typeInto(tree, "Email", "user@example.com");
    expect(findByLabel(tree, "Log In").props.disabled).toBe(true);

    typeInto(tree, "Password", "secret");
    expect(findByLabel(tree, "Log In").props.disabled).toBe(false);
  });

  it("shows a validation hint for a malformed email without submitting", async () => {
    const tree = await renderLogin();
    typeInto(tree, "Email", "not-an-email");
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("Enter a valid email address.");
    expect(mockedSignIn).not.toHaveBeenCalled();
  });

  it("signs in, self-heals both profile docs, and navigates to Home on success", async () => {
    mockedSignIn.mockResolvedValue({
      user: { uid: "u1", email: "user@example.com", displayName: null, photoURL: null },
    } as never);

    const tree = await renderLogin();
    typeInto(tree, "Email", "  User@Example.com  ");
    typeInto(tree, "Password", "secret1");

    await act(async () => {
      await (findByLabel(tree, "Log In").props.onPress as () => Promise<void>)();
    });

    expect(mockedSignIn).toHaveBeenCalledWith("user@example.com", "secret1");
    expect(mockedEnsurePrivate).toHaveBeenCalledTimes(1);
    expect(mockedEnsurePublic).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/(tabs)/home");
  });

  it("self-heals through the race-safe transactional helpers, never an unconditional overwrite (Milestone 7 Batch A completion)", async () => {
    // A plain unconditional merge-write here would re-run this exact
    // fallback-name write on EVERY login, silently clobbering a profile
    // customized independently of Firebase Auth's own displayName the
    // very next time that user logs in. Using the same transactional
    // helpers AuthContext uses closes that off - see users.test.ts for
    // proof those helpers themselves never overwrite an established name.
    mockedSignIn.mockResolvedValue({
      user: { uid: "u1", email: "user@example.com", displayName: null, photoURL: null },
    } as never);

    const tree = await renderLogin();
    typeInto(tree, "Email", "user@example.com");
    typeInto(tree, "Password", "secret1");

    await act(async () => {
      await (findByLabel(tree, "Log In").props.onPress as () => Promise<void>)();
    });

    expect(mockedEnsurePrivate).toHaveBeenCalledWith("u1", {
      displayName: "user",
      email: "user@example.com",
      photoURL: "",
    });
    expect(mockedEnsurePublic).toHaveBeenCalledWith("u1", {
      displayName: "user",
      photoURL: "",
    });
  });

  it("shows the identical safe message for wrong-password and unknown-email (enumeration safety)", async () => {
    const wrongPasswordTree = await renderLogin();
    mockedSignIn.mockRejectedValueOnce({ code: "auth/wrong-password" });
    typeInto(wrongPasswordTree, "Email", "user@example.com");
    typeInto(wrongPasswordTree, "Password", "secret1");
    await act(async () => {
      await (findByLabel(wrongPasswordTree, "Log In").props.onPress as () => Promise<void>)();
    });
    const wrongPasswordText = collectText(wrongPasswordTree.toJSON() as JsonNode);

    const unknownEmailTree = await renderLogin();
    mockedSignIn.mockRejectedValueOnce({ code: "auth/user-not-found" });
    typeInto(unknownEmailTree, "Email", "nobody@example.com");
    typeInto(unknownEmailTree, "Password", "secret1");
    await act(async () => {
      await (findByLabel(unknownEmailTree, "Log In").props.onPress as () => Promise<void>)();
    });
    const unknownEmailText = collectText(unknownEmailTree.toJSON() as JsonNode);

    expect(wrongPasswordText).toContain("Invalid email or password.");
    expect(unknownEmailText).toContain("Invalid email or password.");
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("never renders a raw Firebase SDK error string", async () => {
    mockedSignIn.mockRejectedValueOnce({
      code: "auth/internal-error",
      message: "Firebase: Error (auth/internal-error).",
    });
    const tree = await renderLogin();
    typeInto(tree, "Email", "user@example.com");
    typeInto(tree, "Password", "secret1");
    await act(async () => {
      await (findByLabel(tree, "Log In").props.onPress as () => Promise<void>)();
    });
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).not.toContain("Firebase: Error");
  });

  it("prevents a second submission while the first is still in flight", async () => {
    let resolveSignIn: ((v: unknown) => void) | undefined;
    mockedSignIn.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSignIn = resolve;
      }) as never
    );

    const tree = await renderLogin();
    typeInto(tree, "Email", "user@example.com");
    typeInto(tree, "Password", "secret1");

    let firstCallPromise!: Promise<void>;
    act(() => {
      firstCallPromise = (findByLabel(tree, "Log In").props.onPress as () => Promise<void>)();
    });

    expect(findByLabel(tree, "Log In").props.disabled).toBe(true);

    await act(async () => {
      resolveSignIn?.({
        user: { uid: "u1", email: "user@example.com", displayName: null, photoURL: null },
      });
      await firstCallPromise;
    });

    expect(mockedSignIn).toHaveBeenCalledTimes(1);
  });

  it("toggles password visibility", async () => {
    const tree = await renderLogin();
    expect(findByLabel(tree, "Password").props.secureTextEntry).toBe(true);

    act(() => {
      (findByLabel(tree, "Show password").props.onPress as () => void)();
    });

    expect(findByLabel(tree, "Password").props.secureTextEntry).toBe(false);
  });
});
