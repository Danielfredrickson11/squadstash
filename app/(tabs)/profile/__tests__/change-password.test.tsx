// Checkpoint 7.8 route-level tests for in-app password change.
import React from "react";
import { KeyboardAvoidingView, ScrollView } from "react-native";
import { act, create } from "react-test-renderer";

import ChangePassword from "../change-password";
import { useAuth } from "../../../../src/contexts/AuthContext";
import {
  changeUserPassword,
  reauthenticateCurrentUser,
  requestPasswordReset,
} from "../../../../src/services/firebase/auth";

const mockBack = jest.fn();
jest.mock("expo-router", () => ({
  router: { back: (...args: unknown[]) => mockBack(...args) },
}));

jest.mock("../../../../src/contexts/AuthContext", () => ({
  useAuth: jest.fn(),
}));

jest.mock("../../../../src/services/firebase/auth", () => ({
  reauthenticateCurrentUser: jest.fn(),
  changeUserPassword: jest.fn(),
  requestPasswordReset: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockedReauthenticate = reauthenticateCurrentUser as jest.MockedFunction<
  typeof reauthenticateCurrentUser
>;
const mockedChangePassword = changeUserPassword as jest.MockedFunction<typeof changeUserPassword>;
const mockedRequestReset = requestPasswordReset as jest.MockedFunction<typeof requestPasswordReset>;

type Instance = { props: Record<string, unknown> };
type RootLike = { root: { findAllByProps: (props: Record<string, unknown>) => Instance[] } };
type JsonNode = { props: Record<string, unknown>; children: (JsonNode | string)[] | null };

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

function queryByLabel(tree: ReturnType<typeof create>, accessibilityLabel: string): Instance | null {
  const root = (tree as unknown as RootLike).root;
  const matches = root.findAllByProps({ accessibilityLabel });
  return matches.length > 0 ? matches[0] : null;
}

const user = { uid: "u1", email: "ada@example.com" };

function typeInto(tree: ReturnType<typeof create>, label: string, text: string) {
  act(() => {
    (findByLabel(tree, label).props.onChangeText as (t: string) => void)(text);
  });
}

async function renderScreen() {
  mockedUseAuth.mockReturnValue({ user } as never);
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<ChangePassword />);
  });
  return tree;
}

beforeEach(() => {
  mockBack.mockReset();
  mockedReauthenticate.mockReset();
  mockedReauthenticate.mockResolvedValue(undefined as never);
  mockedChangePassword.mockReset();
  mockedChangePassword.mockResolvedValue(undefined);
  mockedRequestReset.mockReset();
  mockedRequestReset.mockResolvedValue(undefined);
});

describe("Change Password screen", () => {
  it("disables Save until current password is present and the new password is valid and confirmed", async () => {
    const tree = await renderScreen();
    expect(findByLabel(tree, "Save new password").props.disabled).toBe(true);

    typeInto(tree, "Current password", "oldpass1");
    typeInto(tree, "New password", "newpass1");
    expect(findByLabel(tree, "Save new password").props.disabled).toBe(true);

    typeInto(tree, "Confirm new password", "newpass1");
    expect(findByLabel(tree, "Save new password").props.disabled).toBe(false);
  });

  it("shows a validation hint for a too-short new password, without submitting", async () => {
    const tree = await renderScreen();
    typeInto(tree, "New password", "abc");
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("Password must be at least 6 characters.");
  });

  it("shows a validation hint when confirmation doesn't match", async () => {
    const tree = await renderScreen();
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "different");
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("Passwords do not match.");
  });

  it("reauthenticates with the current password, then changes the password, then shows success", async () => {
    const tree = await renderScreen();
    typeInto(tree, "Current password", "oldpass1");
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "newpass1");

    await act(async () => {
      await (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });

    expect(mockedReauthenticate).toHaveBeenCalledWith(user, "oldpass1");
    expect(mockedChangePassword).toHaveBeenCalledWith(user, "newpass1");
    expect(collectText(tree.toJSON() as JsonNode)).toContain("Password updated");
  });

  it("never calls changeUserPassword if reauthentication fails (wrong current password)", async () => {
    mockedReauthenticate.mockRejectedValueOnce({ code: "auth/wrong-password" });
    const tree = await renderScreen();
    typeInto(tree, "Current password", "wrongpass");
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "newpass1");

    await act(async () => {
      await (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });

    expect(mockedChangePassword).not.toHaveBeenCalled();
    expect(collectText(tree.toJSON() as JsonNode)).toContain("Current password is incorrect.");
  });

  it("maps auth/requires-recent-login to a clear re-login instruction", async () => {
    mockedChangePassword.mockRejectedValueOnce({ code: "auth/requires-recent-login" });
    const tree = await renderScreen();
    typeInto(tree, "Current password", "oldpass1");
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "newpass1");

    await act(async () => {
      await (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });

    expect(collectText(tree.toJSON() as JsonNode)).toContain("log out and log back in");
  });

  it("never renders a raw Firebase SDK error string", async () => {
    mockedReauthenticate.mockRejectedValueOnce({
      code: "auth/internal-error",
      message: "Firebase: Error (auth/internal-error).",
    });
    const tree = await renderScreen();
    typeInto(tree, "Current password", "oldpass1");
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "newpass1");

    await act(async () => {
      await (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });

    expect(collectText(tree.toJSON() as JsonNode)).not.toContain("Firebase: Error");
  });

  it("prevents a second submission while the first is still in flight", async () => {
    let resolveReauth: (() => void) | undefined;
    mockedReauthenticate.mockReturnValueOnce(
      new Promise((resolve) => (resolveReauth = () => resolve(undefined as never)))
    );
    const tree = await renderScreen();
    typeInto(tree, "Current password", "oldpass1");
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "newpass1");

    let firstCallPromise!: Promise<void>;
    act(() => {
      firstCallPromise = (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });
    expect(findByLabel(tree, "Save new password").props.disabled).toBe(true);

    await act(async () => {
      resolveReauth?.();
      await firstCallPromise;
    });

    expect(mockedReauthenticate).toHaveBeenCalledTimes(1);
  });

  it("offers a reset-email alternative that reuses the existing requestPasswordReset service", async () => {
    const tree = await renderScreen();
    await act(async () => {
      await (
        findByLabel(tree, "Send password reset email instead").props.onPress as () => Promise<void>
      )();
    });
    expect(mockedRequestReset).toHaveBeenCalledWith("ada@example.com");
    expect(collectText(tree.toJSON() as JsonNode)).toContain("password reset link has been sent");
  });

  it("Cancel navigates back without submitting", async () => {
    const tree = await renderScreen();
    act(() => {
      (findByLabel(tree, "Cancel").props.onPress as () => void)();
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockedReauthenticate).not.toHaveBeenCalled();
  });

  it("Done (after success) navigates back", async () => {
    const tree = await renderScreen();
    typeInto(tree, "Current password", "oldpass1");
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "newpass1");
    await act(async () => {
      await (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });

    act(() => {
      (findByLabel(tree, "Done").props.onPress as () => void)();
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("never renders the raw password values anywhere in the tree text", async () => {
    const tree = await renderScreen();
    typeInto(tree, "Current password", "superSecret123");
    typeInto(tree, "New password", "brandNewSecret1");
    typeInto(tree, "Confirm new password", "brandNewSecret1");
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).not.toContain("superSecret123");
    expect(text).not.toContain("brandNewSecret1");
  });

  it("toggling Show password reveals all three fields together", async () => {
    const tree = await renderScreen();
    expect(findByLabel(tree, "Current password").props.secureTextEntry).toBe(true);
    act(() => {
      (findByLabel(tree, "Show password").props.onPress as () => void)();
    });
    expect(findByLabel(tree, "Current password").props.secureTextEntry).toBe(false);
    expect(findByLabel(tree, "New password").props.secureTextEntry).toBe(false);
    expect(findByLabel(tree, "Confirm new password").props.secureTextEntry).toBe(false);
  });

  it("never renders a console.error call with the plaintext password (only the error code)", async () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockedReauthenticate.mockRejectedValueOnce({ code: "auth/wrong-password" });
    const tree = await renderScreen();
    typeInto(tree, "Current password", "superSecret123");
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "newpass1");

    await act(async () => {
      await (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });

    const loggedArgs = consoleErrorSpy.mock.calls.flat().map((a) => JSON.stringify(a));
    expect(loggedArgs.some((a) => a.includes("superSecret123"))).toBe(false);
    // Unchanged behavior: a CODED Firebase error still logs exactly its
    // safe .code string, same as before this security correction.
    expect(consoleErrorSpy).toHaveBeenCalledWith("Failed to change password:", "auth/wrong-password");
    consoleErrorSpy.mockRestore();
  });

  it("security correction: a code-less reauthentication failure logs a fixed diagnostic, never the raw error object (which could carry the credential/email)", async () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    // No .code at all - e.g. a thrown object that happens to carry the
    // credential/email a caller passed to the SDK call. codeOf(e) would
    // return "" here, which is exactly the fallback case this
    // correction targets.
    mockedReauthenticate.mockRejectedValueOnce({
      message: "network error",
      email: "ada@example.com",
      password: "superSecret123",
    });
    const tree = await renderScreen();
    typeInto(tree, "Current password", "superSecret123");
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "newpass1");

    await act(async () => {
      await (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith("Failed to change password:", "unknown-error");
    const loggedArgs = consoleErrorSpy.mock.calls.flat().map((a) => JSON.stringify(a));
    expect(loggedArgs.some((a) => a.includes("superSecret123"))).toBe(false);
    expect(loggedArgs.some((a) => a.includes("ada@example.com"))).toBe(false);
    consoleErrorSpy.mockRestore();
  });

  it("security correction: a code-less changeUserPassword failure also logs only the fixed diagnostic", async () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockedChangePassword.mockRejectedValueOnce({
      message: "internal",
      requestPayload: { uid: "u1", newPassword: "brandNewSecret1" },
    });
    const tree = await renderScreen();
    typeInto(tree, "Current password", "oldpass1");
    typeInto(tree, "New password", "brandNewSecret1");
    typeInto(tree, "Confirm new password", "brandNewSecret1");

    await act(async () => {
      await (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith("Failed to change password:", "unknown-error");
    const loggedArgs = consoleErrorSpy.mock.calls.flat().map((a) => JSON.stringify(a));
    expect(loggedArgs.some((a) => a.includes("brandNewSecret1"))).toBe(false);
    consoleErrorSpy.mockRestore();
  });

  it("security correction: a code-less password-reset-email failure also logs only the fixed diagnostic, never the raw error or email", async () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockedRequestReset.mockRejectedValueOnce({
      message: "network error",
      email: "ada@example.com",
    });
    const tree = await renderScreen();

    await act(async () => {
      await (
        findByLabel(tree, "Send password reset email instead").props.onPress as () => Promise<void>
      )();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Failed to send password reset email:",
      "unknown-error"
    );
    const loggedArgs = consoleErrorSpy.mock.calls.flat().map((a) => JSON.stringify(a));
    expect(loggedArgs.some((a) => a.includes("ada@example.com"))).toBe(false);
    consoleErrorSpy.mockRestore();
  });

  it("a CODED password-reset-email failure still logs the safe Firebase error code, unchanged", async () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockedRequestReset.mockRejectedValueOnce({ code: "auth/network-request-failed" });
    const tree = await renderScreen();

    await act(async () => {
      await (
        findByLabel(tree, "Send password reset email instead").props.onPress as () => Promise<void>
      )();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Failed to send password reset email:",
      "auth/network-request-failed"
    );
    consoleErrorSpy.mockRestore();
  });

  it("Checkpoint 7.8 correction: the form is wrapped for keyboard-safe scrolling, with bottom clearance past the floating tab bar", async () => {
    const tree = await renderScreen();
    const root = (
      tree as unknown as { root: { findByType: (t: unknown) => { props: Record<string, unknown> } } }
    ).root;

    const scrollView = root.findByType(ScrollView);
    const contentStyle = scrollView.props.contentContainerStyle as { paddingBottom: number };
    expect(contentStyle.paddingBottom).toBeGreaterThanOrEqual(80);
    expect(scrollView.props.keyboardShouldPersistTaps).toBe("handled");

    // Must be wrapped in a KeyboardAvoidingView so the software keyboard
    // (native) cannot cover the fields it's focused on.
    expect(() => root.findByType(KeyboardAvoidingView)).not.toThrow();
  });

  it("disables Save when there is no signed-in user", async () => {
    mockedUseAuth.mockReturnValue({ user: null } as never);
    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<ChangePassword />);
    });
    typeInto(tree, "Current password", "oldpass1");
    typeInto(tree, "New password", "newpass1");
    typeInto(tree, "Confirm new password", "newpass1");

    await act(async () => {
      await (findByLabel(tree, "Save new password").props.onPress as () => Promise<void>)();
    });
    expect(mockedReauthenticate).not.toHaveBeenCalled();
    expect(queryByLabel(tree, "Done")).toBeNull();
  });
});
