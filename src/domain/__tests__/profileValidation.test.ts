import { MAX_DISPLAY_NAME_LENGTH, isValidDisplayName, normalizeDisplayName } from "../profileValidation";

describe("normalizeDisplayName", () => {
  it("trims leading/trailing whitespace", () => {
    expect(normalizeDisplayName("  Ada  ")).toBe("Ada");
  });
});

describe("isValidDisplayName", () => {
  it("rejects empty or whitespace-only names", () => {
    expect(isValidDisplayName("")).toBe(false);
    expect(isValidDisplayName("   ")).toBe(false);
  });

  it("accepts a normal name", () => {
    expect(isValidDisplayName("Ada Lovelace")).toBe(true);
  });

  it("accepts exactly MAX_DISPLAY_NAME_LENGTH characters and rejects one more", () => {
    const atLimit = "a".repeat(MAX_DISPLAY_NAME_LENGTH);
    const overLimit = "a".repeat(MAX_DISPLAY_NAME_LENGTH + 1);
    expect(isValidDisplayName(atLimit)).toBe(true);
    expect(isValidDisplayName(overLimit)).toBe(false);
  });
});
