// Checkpoint 7.4 route-level tests, mirroring app/(auth)/__tests__/
// login.test.tsx's own react-test-renderer + service-module-mock
// convention.
import React from "react";
import { act, create } from "react-test-renderer";

import Onboarding from "../onboarding";
import { useAuth } from "../../src/contexts/AuthContext";

const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));

jest.mock("../../src/contexts/AuthContext", () => ({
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

beforeEach(() => {
  mockReplace.mockReset();
});

describe("Onboarding screen", () => {
  it("introduces Buckets, Trips, expense tracking, and getting started", async () => {
    const completeOnboarding = jest.fn().mockResolvedValue(undefined);
    mockedUseAuth.mockReturnValue({ completeOnboarding } as never);

    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Onboarding />);
    });

    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("Personal Buckets");
    expect(text).toContain("Group Trips");
    expect(text.toLowerCase()).toContain("expenses");
    expect(text.toLowerCase()).toContain("get started");
  });

  it("Get Started persists completion and navigates to Home", async () => {
    const completeOnboarding = jest.fn().mockResolvedValue(undefined);
    mockedUseAuth.mockReturnValue({ completeOnboarding } as never);

    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Onboarding />);
    });

    await act(async () => {
      await (findByLabel(tree, "Get Started").props.onPress as () => Promise<void>)();
    });

    expect(completeOnboarding).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/(tabs)/home");
  });

  it("Skip persists completion the same way as Get Started (skip is a valid, terminal completion)", async () => {
    const completeOnboarding = jest.fn().mockResolvedValue(undefined);
    mockedUseAuth.mockReturnValue({ completeOnboarding } as never);

    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Onboarding />);
    });

    await act(async () => {
      await (findByLabel(tree, "Skip").props.onPress as () => Promise<void>)();
    });

    expect(completeOnboarding).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/(tabs)/home");
  });

  it("shows a retryable error and does not navigate when completion fails", async () => {
    const completeOnboarding = jest.fn().mockRejectedValue(new Error("offline"));
    mockedUseAuth.mockReturnValue({ completeOnboarding } as never);

    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Onboarding />);
    });

    await act(async () => {
      await (findByLabel(tree, "Get Started").props.onPress as () => Promise<void>)();
    });

    expect(mockReplace).not.toHaveBeenCalled();
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text.toLowerCase()).toContain("try again");
  });

  it("prevents a second submission while the first is still in flight", async () => {
    let resolveComplete: (() => void) | undefined;
    const completeOnboarding = jest.fn(
      () => new Promise<void>((resolve) => (resolveComplete = resolve))
    );
    mockedUseAuth.mockReturnValue({ completeOnboarding } as never);

    let tree!: ReturnType<typeof create>;
    await act(async () => {
      tree = create(<Onboarding />);
    });

    let firstCallPromise!: Promise<void>;
    act(() => {
      firstCallPromise = (findByLabel(tree, "Get Started").props.onPress as () => Promise<void>)();
    });
    act(() => {
      (findByLabel(tree, "Skip").props.onPress as () => void)();
    });

    await act(async () => {
      resolveComplete?.();
      await firstCallPromise;
    });

    expect(completeOnboarding).toHaveBeenCalledTimes(1);
  });
});
