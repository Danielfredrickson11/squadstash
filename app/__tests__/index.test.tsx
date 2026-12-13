// Checkpoint 7.4: the root route's redirect logic, including the new
// needsOnboarding branch.
import React from "react";
import { act, create } from "react-test-renderer";

import Index from "../index";
import { useAuth } from "../../src/contexts/AuthContext";

const mockRedirect = jest.fn();
jest.mock("expo-router", () => ({
  Redirect: (props: { href: string }) => {
    mockRedirect(props.href);
    return null;
  },
}));

jest.mock("../../src/contexts/AuthContext", () => ({
  useAuth: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

beforeEach(() => {
  mockRedirect.mockReset();
});

describe("Root index route", () => {
  it("renders nothing (no redirect) while loading", async () => {
    mockedUseAuth.mockReturnValue({ user: null, loading: true, needsOnboarding: false } as never);
    await act(async () => {
      create(<Index />);
    });
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("redirects to login when signed out", async () => {
    mockedUseAuth.mockReturnValue({ user: null, loading: false, needsOnboarding: false } as never);
    await act(async () => {
      create(<Index />);
    });
    expect(mockRedirect).toHaveBeenCalledWith("/(auth)/login");
  });

  it("redirects to onboarding when signed in and needsOnboarding is true", async () => {
    mockedUseAuth.mockReturnValue(
      { user: { uid: "u1" }, loading: false, needsOnboarding: true } as never
    );
    await act(async () => {
      create(<Index />);
    });
    expect(mockRedirect).toHaveBeenCalledWith("/onboarding");
  });

  it("redirects to Home when signed in and onboarding is not needed", async () => {
    mockedUseAuth.mockReturnValue(
      { user: { uid: "u1" }, loading: false, needsOnboarding: false } as never
    );
    await act(async () => {
      create(<Index />);
    });
    expect(mockRedirect).toHaveBeenCalledWith("/(tabs)/home");
  });
});
