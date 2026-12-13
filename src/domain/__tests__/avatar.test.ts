import {
  AVATAR_PRESET_COLORS,
  AVATAR_PRESET_IDS,
  buildPresetAvatarValue,
  getInitials,
  isHttpAvatarUrl,
  parsePresetAvatarId,
  presetAvatarColor,
  resolveAvatarDisplay,
} from "../avatar";

describe("buildPresetAvatarValue / parsePresetAvatarId", () => {
  it("round-trips a known preset id", () => {
    const value = buildPresetAvatarValue("3");
    expect(value).toBe("preset:3");
    expect(parsePresetAvatarId(value)).toBe("3");
  });

  it("returns null for a real URL", () => {
    expect(parsePresetAvatarId("https://example.com/me.png")).toBeNull();
  });

  it("returns null for null/undefined/empty", () => {
    expect(parsePresetAvatarId(null)).toBeNull();
    expect(parsePresetAvatarId(undefined)).toBeNull();
    expect(parsePresetAvatarId("")).toBeNull();
  });

  it("returns null for an UNKNOWN preset id (future client wrote more presets than this one knows)", () => {
    expect(parsePresetAvatarId("preset:999")).toBeNull();
  });

  it("every preset id maps to a color, and the id list matches the color list length", () => {
    expect(AVATAR_PRESET_IDS.length).toBe(AVATAR_PRESET_COLORS.length);
    AVATAR_PRESET_IDS.forEach((id, i) => {
      expect(presetAvatarColor(id)).toBe(AVATAR_PRESET_COLORS[i]);
    });
  });
});

describe("isHttpAvatarUrl", () => {
  it("accepts http/https URLs", () => {
    expect(isHttpAvatarUrl("https://example.com/a.png")).toBe(true);
    expect(isHttpAvatarUrl("http://example.com/a.png")).toBe(true);
  });

  it("rejects a preset value, null, undefined, and empty string", () => {
    expect(isHttpAvatarUrl("preset:1")).toBe(false);
    expect(isHttpAvatarUrl(null)).toBe(false);
    expect(isHttpAvatarUrl(undefined)).toBe(false);
    expect(isHttpAvatarUrl("")).toBe(false);
  });
});

describe("getInitials", () => {
  it("uses the first letters of up to two name words", () => {
    expect(getInitials("Ada Lovelace")).toBe("AL");
    expect(getInitials("Madonna")).toBe("M");
  });

  it("falls back to the email's local part when there is no usable name", () => {
    expect(getInitials(null, "ada@example.com")).toBe("A");
    expect(getInitials("", "ada@example.com")).toBe("A");
    expect(getInitials("   ", "ada@example.com")).toBe("A");
  });

  it("falls back to '?' when neither is usable", () => {
    expect(getInitials(null, null)).toBe("?");
    expect(getInitials("", "")).toBe("?");
  });
});

describe("resolveAvatarDisplay", () => {
  it("prefers a real photo URL over everything else", () => {
    const result = resolveAvatarDisplay({
      displayName: "Ada Lovelace",
      photoURL: "https://example.com/a.png",
    });
    expect(result).toEqual({ kind: "image", url: "https://example.com/a.png" });
  });

  it("resolves a known preset to its color plus the name's initials", () => {
    const result = resolveAvatarDisplay({ displayName: "Ada Lovelace", photoURL: "preset:2" });
    expect(result.kind).toBe("preset");
    expect(result).toMatchObject({ color: presetAvatarColor("2"), initials: "AL" });
  });

  it("falls back to plain initials when photoURL is null/absent/unrecognized", () => {
    expect(resolveAvatarDisplay({ displayName: "Ada Lovelace", photoURL: null }).kind).toBe(
      "initials"
    );
    expect(resolveAvatarDisplay({ displayName: "Ada Lovelace" }).kind).toBe("initials");
    expect(resolveAvatarDisplay({ displayName: "Ada Lovelace", photoURL: "preset:999" }).kind).toBe(
      "initials"
    );
  });
});
