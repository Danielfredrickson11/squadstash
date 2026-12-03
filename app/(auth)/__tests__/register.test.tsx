import React from "react";
import { act, create } from "react-test-renderer";

import Register from "../register";
import { signUp, updateAuthProfile } from "../../../src/services/firebase/auth";
import { upsertPublicProfile, upsertUserProfile } from "../../../src/services/firebase/users";

const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock("../../../src/services/firebase/auth", () => ({
  signUp: jest.fn(),
  updateAuthProfile: jest.fn(),
}));

jest.mock("../../../src/services/firebase/users", () => ({
  upsertUserProfile: jest.fn(),
  upsertPublicProfile: jest.fn(),
}));

const mockedSignUp = signUp as jest.MockedFunction<typeof signUp>;
const mockedUpdateAuthProfile = updateAuthProfile as jest.MockedFunction<typeof updateAuthProfile>;
const mockedUpsertUser = upsertUserProfile as jest.MockedFunction<typeof upsertUserProfile>;
const mockedUpsertPublic = upsertPublicProfile as jest.MockedFunction<typeof upsertPublicProfile>;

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
  mockedSignUp.mockReset();
  mockedUpdateAuthProfile.mockReset();
  mockedUpsertUser.mockReset();
  mockedUpsertPublic.mockReset();
  mockedUpdateAuthProfile.mockResolvedValue(undefined);
  mockedUpsertUser.mockResolvedValue(undefined);
  mockedUpsertPublic.mockResolvedValue(undefined);
});

function typeInto(tree: ReturnType<typeof create>, label: string, text: string) {
  act(() => {
    (findByLabel(tree, label).props.onChangeText as (t: string) => void)(text);
  });
}

async function renderRegister() {
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<Register />);
  });
  return tree;
}

describe("Register screen", () => {
  it("disables Sign Up until name, valid email, a 6+ char password, and a matching confirmation are entered", async () => {
    const tree = await renderRegister();
    expect(findByLabel(tree, "Sign Up").props.disabled).toBe(true);

    typeInto(tree, "Name", "Ada");
    typeInto(tree, "Email", "ada@example.com");
    typeInto(tree, "Password", "secret1");
    expect(findByLabel(tree, "Sign Up").props.disabled).toBe(true);

    typeInto(tree, "Confirm password", "secret1");
    expect(findByLabel(tree, "Sign Up").props.disabled).toBe(false);
  });

  it("shows a mismatch hint when the confirmation differs, and blocks submission", async () => {
    const tree = await renderRegister();
    typeInto(tree, "Name", "Ada");
    typeInto(tree, "Email", "ada@example.com");
    typeInto(tree, "Password", "secret1");
    typeInto(tree, "Confirm password", "different");

    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("Passwords do not match.");
    expect(findByLabel(tree, "Sign Up").props.disabled).toBe(true);
  });

  it("registers, sets display name, initializes both profile docs, and navigates to Home", async () => {
    mockedSignUp.mockResolvedValue({
      user: { uid: "u1", email: "ada@example.com", photoURL: null },
    } as never);

    const tree = await renderRegister();
    typeInto(tree, "Name", "  Ada Lovelace  ");
    typeInto(tree, "Email", "  Ada@Example.com  ");
    typeInto(tree, "Password", "secret1");
    typeInto(tree, "Confirm password", "secret1");

    await act(async () => {
      await (findByLabel(tree, "Sign Up").props.onPress as () => Promise<void>)();
    });

    expect(mockedSignUp).toHaveBeenCalledWith("ada@example.com", "secret1");
    expect(mockedUpdateAuthProfile).toHaveBeenCalledWith(
      expect.anything(),
      { displayName: "Ada Lovelace" }
    );
    expect(mockedUpsertUser).toHaveBeenCalledTimes(1);
    expect(mockedUpsertPublic).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/(tabs)/home");
  });

  it("maps auth/email-already-in-use to a safe message, never the raw SDK string", async () => {
    mockedSignUp.mockRejectedValueOnce({
      code: "auth/email-already-in-use",
      message: "Firebase: Error (auth/email-already-in-use).",
    });

    const tree = await renderRegister();
    typeInto(tree, "Name", "Ada");
    typeInto(tree, "Email", "ada@example.com");
    typeInto(tree, "Password", "secret1");
    typeInto(tree, "Confirm password", "secret1");

    await act(async () => {
      await (findByLabel(tree, "Sign Up").props.onPress as () => Promise<void>)();
    });

    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("That email is already in use.");
    expect(text).not.toContain("Firebase: Error");
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("toggles password visibility for both password fields together", async () => {
    const tree = await renderRegister();
    expect(findByLabel(tree, "Password").props.secureTextEntry).toBe(true);
    expect(findByLabel(tree, "Confirm password").props.secureTextEntry).toBe(true);

    act(() => {
      (findByLabel(tree, "Show password").props.onPress as () => void)();
    });

    expect(findByLabel(tree, "Password").props.secureTextEntry).toBe(false);
    expect(findByLabel(tree, "Confirm password").props.secureTextEntry).toBe(false);
  });
});
