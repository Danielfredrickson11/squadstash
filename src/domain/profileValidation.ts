// Milestone 7 Checkpoint 7.6: pure display-name validation for Edit
// Profile. Deliberately separate from src/domain/authValidation.ts,
// which validates email/password for the AUTH flows, not profile
// content.
export const MAX_DISPLAY_NAME_LENGTH = 60;

export function normalizeDisplayName(name: string): string {
  return name.trim();
}

export function isValidDisplayName(name: string): boolean {
  const trimmed = normalizeDisplayName(name);
  return trimmed.length >= 1 && trimmed.length <= MAX_DISPLAY_NAME_LENGTH;
}
