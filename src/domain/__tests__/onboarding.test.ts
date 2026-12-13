import { needsOnboarding } from "../onboarding";

describe("needsOnboarding", () => {
  it("is false when the field is absent (pre-existing account, grandfathered in)", () => {
    expect(needsOnboarding(undefined)).toBe(false);
  });

  it("is true when the field is explicitly null (new account, not yet completed/skipped)", () => {
    expect(needsOnboarding(null)).toBe(true);
  });

  it("is false when the field holds any non-null value (completed or skipped)", () => {
    expect(needsOnboarding({})).toBe(false);
    expect(needsOnboarding("2026-01-01")).toBe(false);
  });
});
