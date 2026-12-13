// Milestone 7 Checkpoint 7.5: pure, presentation-agnostic avatar
// resolution. No Firebase, no React, no navigation - deliberately
// mirrors this project's existing pure-domain-module convention (e.g.
// tripMembers.ts).
//
// Secure photo uploads (a real Firebase Storage URL chosen from the
// device's camera/library) are explicitly deferred - see the Batch B
// report for the scoped proposal. This module instead gives every
// account a SAFE way to personalize their avatar today: a small fixed
// set of "preset" colors, encoded as an ordinary string in the SAME
// `photoURL` field both profile documents and Firestore Rules already
// allow (`is string`), so zero schema or Rules change was needed. A
// preset value is deliberately never a real URL - resolveAvatarDisplay
// is the one place that tells a preset apart from an actual photo URL,
// so every caller (AvatarCircle, Profile, Edit Profile, Trip member
// profiles) renders both consistently.
export const AVATAR_PRESET_PREFIX = "preset:";

// Eight distinct, accessible-contrast colors. Order is stable and
// load-bearing: a preset's color is derived from its position, never
// re-keyed by the hex value itself, so reordering this array would
// silently change every account's existing choice - append only.
export const AVATAR_PRESET_COLORS: readonly string[] = [
  "#E76F51",
  "#2A9D8F",
  "#457B9D",
  "#9B5DE5",
  "#F4A261",
  "#43AA8B",
  "#577590",
  "#C9184A",
];

export const AVATAR_PRESET_IDS: readonly string[] = AVATAR_PRESET_COLORS.map((_, i) =>
  String(i + 1)
);

export function buildPresetAvatarValue(id: string): string {
  return `${AVATAR_PRESET_PREFIX}${id}`;
}

// Returns the preset id only when `photoURL` is exactly a well-formed,
// KNOWN preset value - an unrecognized id (e.g. from a future version
// writing more presets than this older client knows about) safely
// falls through to the plain-initials rendering instead of a broken
// lookup.
export function parsePresetAvatarId(photoURL: string | null | undefined): string | null {
  if (!photoURL || !photoURL.startsWith(AVATAR_PRESET_PREFIX)) return null;
  const id = photoURL.slice(AVATAR_PRESET_PREFIX.length);
  return AVATAR_PRESET_IDS.includes(id) ? id : null;
}

export function isHttpAvatarUrl(photoURL: string | null | undefined): boolean {
  return !!photoURL && /^https?:\/\//i.test(photoURL);
}

export function presetAvatarColor(id: string): string {
  const idx = AVATAR_PRESET_IDS.indexOf(id);
  return idx >= 0 ? AVATAR_PRESET_COLORS[idx] : AVATAR_PRESET_COLORS[0];
}

// Deliberately separate from AvatarCircle's own initialsFromName
// (components/buckets/AvatarCircle.tsx), which 19 existing call sites
// already depend on exactly as-is - this is a new, independent
// function for the current account's OWN avatar (Profile/Edit Profile),
// not a replacement.
export function getInitials(
  displayName?: string | null,
  email?: string | null
): string {
  const name = (displayName ?? "").trim();
  if (name) {
    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("");
    if (initials) return initials;
  }
  const localPart = (email ?? "").trim().split("@")[0];
  return localPart ? localPart[0].toUpperCase() : "?";
}

export type AvatarDisplay =
  | { kind: "image"; url: string }
  | { kind: "preset"; color: string; initials: string }
  | { kind: "initials"; color: string; initials: string };

// Neutral, theme-independent fallback color for an account that hasn't
// picked a preset - callers that have a theme available (e.g.
// AvatarCircle, inside react-native-paper's ThemeProvider) may still
// prefer theme.colors.surfaceVariant for this case; this value exists
// so pure callers (tests, non-themed contexts) always get a complete
// answer.
export const DEFAULT_AVATAR_COLOR = "#8D99AE";

export function resolveAvatarDisplay(input: {
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}): AvatarDisplay {
  const initials = getInitials(input.displayName, input.email);

  if (isHttpAvatarUrl(input.photoURL)) {
    return { kind: "image", url: input.photoURL as string };
  }

  const presetId = parsePresetAvatarId(input.photoURL);
  if (presetId) {
    return { kind: "preset", color: presetAvatarColor(presetId), initials };
  }

  return { kind: "initials", color: DEFAULT_AVATAR_COLOR, initials };
}
