// Checkpoint 7.7 route-level tests for the limited Trip member profile.
import React from "react";
import { act, create } from "react-test-renderer";

import TripMemberProfile from "../[uid]";
import { useAuth } from "../../../../../../src/contexts/AuthContext";
import { fetchTripById } from "../../../../../../src/services/firebase/trips";
import { fetchPublicProfile } from "../../../../../../src/services/firebase/users";

const mockBack = jest.fn();
let mockParams: { tripId: string; uid: string } = { tripId: "trip-1", uid: "member-2" };
jest.mock("expo-router", () => ({
  useRouter: () => ({ back: mockBack }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock("../../../../../../src/contexts/AuthContext", () => ({
  useAuth: jest.fn(),
}));

jest.mock("../../../../../../src/services/firebase/trips", () => ({
  fetchTripById: jest.fn(),
}));

jest.mock("../../../../../../src/services/firebase/users", () => ({
  fetchPublicProfile: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockedFetchTrip = fetchTripById as jest.MockedFunction<typeof fetchTripById>;
const mockedFetchPublicProfile = fetchPublicProfile as jest.MockedFunction<typeof fetchPublicProfile>;

type JsonNode = { props: Record<string, unknown>; children: (JsonNode | string)[] | null };

function collectText(node: JsonNode | string | (JsonNode | string)[] | null): string {
  if (node === null || node === undefined) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(collectText).join("");
  return collectText(node.children);
}

function makeTrip(overrides: Record<string, unknown> = {}) {
  return {
    id: "trip-1",
    ownerId: "owner-1",
    memberIds: ["owner-1", "member-2"],
    ...overrides,
  } as never;
}

beforeEach(() => {
  mockBack.mockReset();
  mockedFetchTrip.mockReset();
  mockedFetchPublicProfile.mockReset();
  mockParams = { tripId: "trip-1", uid: "member-2" };
});

async function renderScreen() {
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<TripMemberProfile />);
  });
  return tree;
}

describe("Trip member profile screen", () => {
  it("shows the member's display name, avatar initials, and role (Member)", async () => {
    mockedUseAuth.mockReturnValue({ user: { uid: "owner-1" } } as never);
    mockedFetchTrip.mockResolvedValue(makeTrip());
    mockedFetchPublicProfile.mockResolvedValue({ uid: "member-2", displayName: "Sam Member", photoURL: "" });

    const tree = await renderScreen();
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).toContain("Sam Member");
    expect(text).toContain("Member");
    expect(text).toContain("SM"); // initials
  });

  it("shows Owner for the Trip's owner", async () => {
    mockParams = { tripId: "trip-1", uid: "owner-1" };
    mockedUseAuth.mockReturnValue({ user: { uid: "member-2" } } as never);
    mockedFetchTrip.mockResolvedValue(makeTrip());
    mockedFetchPublicProfile.mockResolvedValue({ uid: "owner-1", displayName: "Dana Owner", photoURL: "" });

    const tree = await renderScreen();
    expect(collectText(tree.toJSON() as JsonNode)).toContain("Owner");
  });

  it("never renders an email address or any financial figure", async () => {
    mockedUseAuth.mockReturnValue({ user: { uid: "owner-1" } } as never);
    mockedFetchTrip.mockResolvedValue(makeTrip());
    mockedFetchPublicProfile.mockResolvedValue({ uid: "member-2", displayName: "Sam Member", photoURL: "" });

    const tree = await renderScreen();
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text).not.toContain("@");
    expect(text).not.toMatch(/\$\d/);
  });

  it("shows a safe not-found state when the viewer is not a current member of the Trip", async () => {
    mockedUseAuth.mockReturnValue({ user: { uid: "stranger" } } as never);
    mockedFetchTrip.mockResolvedValue(makeTrip());

    const tree = await renderScreen();
    expect(mockedFetchPublicProfile).not.toHaveBeenCalled();
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text.toLowerCase()).toContain("isn't available");
  });

  it("shows a safe not-found state when the target uid is not a current member (e.g. removed/stale link)", async () => {
    mockParams = { tripId: "trip-1", uid: "removed-member" };
    mockedUseAuth.mockReturnValue({ user: { uid: "owner-1" } } as never);
    mockedFetchTrip.mockResolvedValue(makeTrip());

    const tree = await renderScreen();
    expect(mockedFetchPublicProfile).not.toHaveBeenCalled();
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text.toLowerCase()).toContain("isn't available");
  });

  it("shows a safe not-found state when the Trip itself doesn't exist/isn't readable", async () => {
    mockedUseAuth.mockReturnValue({ user: { uid: "owner-1" } } as never);
    mockedFetchTrip.mockResolvedValue(null);

    const tree = await renderScreen();
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text.toLowerCase()).toContain("isn't available");
  });

  it("shows an error state (not a crash) when the fetch rejects", async () => {
    mockedUseAuth.mockReturnValue({ user: { uid: "owner-1" } } as never);
    mockedFetchTrip.mockRejectedValue(new Error("network"));

    const tree = await renderScreen();
    const text = collectText(tree.toJSON() as JsonNode);
    expect(text.toLowerCase()).toContain("couldn't load");
  });
});
