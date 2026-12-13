// Milestone 7 Checkpoint 7.6: Edit Profile. Writes are explicit,
// user-driven, and authoritative - like register.tsx/login.tsx's own
// writes, this never goes through the ensure*/fallback helpers (those
// exist ONLY for AuthContext's silent self-heal), so an already-
// customized profile is never at risk from this screen's own logic.
//
// Does not touch email/password or support arbitrary photo URLs -
// avatar personalization is limited to the fixed preset set in
// src/domain/avatar.ts (see that file and the Batch B report for why a
// real uploaded photo is a separate, deferred, Storage-dependent
// proposal).
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import { Pressable, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  HelperText,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useAuth } from "../../../src/contexts/AuthContext";
import { AVATAR_PRESET_IDS, buildPresetAvatarValue, presetAvatarColor } from "../../../src/domain/avatar";
import {
  MAX_DISPLAY_NAME_LENGTH,
  isValidDisplayName,
  normalizeDisplayName,
} from "../../../src/domain/profileValidation";
import { updateAuthProfile } from "../../../src/services/firebase/auth";
import { upsertPublicProfile, upsertUserProfile } from "../../../src/services/firebase/users";

export default function EditProfile() {
  const theme = useTheme();
  const { user, profile, profileStatus, retryProfile } = useAuth();

  const [displayName, setDisplayName] = useState(
    () => profile?.displayName ?? user?.displayName ?? ""
  );
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(
    () => profile?.photoURL ?? null
  );
  const [initialized, setInitialized] = useState(profileStatus === "ready");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  // Prefill exactly once, the first time the live profile becomes
  // ready - after that, these fields are the user's own edits and must
  // never be silently overwritten by a later snapshot (e.g. this same
  // save landing and the listener firing while the screen is still
  // open).
  if (!initialized && profileStatus === "ready") {
    setDisplayName(profile?.displayName ?? user?.displayName ?? "");
    setSelectedAvatar(profile?.photoURL ?? null);
    setInitialized(true);
  }

  const trimmedName = normalizeDisplayName(displayName);
  const nameValid = isValidDisplayName(trimmedName);
  const canSubmit = nameValid && !submitting;

  const onSave = async () => {
    if (!canSubmit || submittingRef.current || !user) return;
    submittingRef.current = true;
    setError(null);
    setSubmitting(true);

    try {
      // Private doc first (source of truth), then public, then the
      // cosmetic Auth sync last. All three are idempotent merge-writes
      // keyed by uid - a failure partway through leaves nothing
      // corrupted, just incomplete, and is safe to retry by tapping
      // Save again with the same values.
      await upsertUserProfile({
        uid: user.uid,
        displayName: trimmedName,
        email: (user.email ?? "").toLowerCase(),
        photoURL: selectedAvatar,
      });
      await upsertPublicProfile({
        uid: user.uid,
        displayName: trimmedName,
        photoURL: selectedAvatar ?? "",
      });
      await updateAuthProfile(user, { displayName: trimmedName });

      router.back();
    } catch (e) {
      console.error("Failed to save profile:", e);
      setError("Couldn't save your changes. Please try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (profileStatus === "loading" || profileStatus === "idle") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (profileStatus === "error" && !initialized) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 16 }}>
        <Text style={{ marginBottom: 12, textAlign: "center" }}>
          Couldn&apos;t load your profile. Editing isn&apos;t available right now.
        </Text>
        <Button mode="contained" onPress={retryProfile} accessibilityLabel="Try again">
          Try again
        </Button>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Card>
        <Card.Title title="Edit Profile" />
        <Card.Content>
          <Text style={{ marginBottom: 8, fontWeight: "600" }}>Avatar</Text>
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
            <Pressable
              onPress={() => setSelectedAvatar(null)}
              accessibilityRole="button"
              accessibilityLabel="Use initials (no avatar color)"
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: theme.colors.surfaceVariant,
                borderWidth: selectedAvatar === null ? 3 : 0,
                borderColor: theme.colors.primary,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "800" }}>?</Text>
            </Pressable>
            {AVATAR_PRESET_IDS.map((id) => {
              const value = buildPresetAvatarValue(id);
              const selected = selectedAvatar === value;
              return (
                <Pressable
                  key={id}
                  onPress={() => setSelectedAvatar(value)}
                  accessibilityRole="button"
                  accessibilityLabel={`Avatar color ${id}${selected ? ", selected" : ""}`}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: presetAvatarColor(id),
                    borderWidth: selected ? 3 : 0,
                    borderColor: theme.colors.primary,
                  }}
                />
              );
            })}
          </View>

          <View style={{ height: 16 }} />

          <TextInput
            label="Display name"
            accessibilityLabel="Display name"
            value={displayName}
            onChangeText={setDisplayName}
            maxLength={MAX_DISPLAY_NAME_LENGTH}
          />
          <HelperText type="error" visible={displayName.length > 0 && !nameValid}>
            Enter a name (1-{MAX_DISPLAY_NAME_LENGTH} characters).
          </HelperText>

          <HelperText type="error" visible={!!error}>
            {error ?? ""}
          </HelperText>

          <View style={{ height: 8 }} />
          <Button
            mode="contained"
            accessibilityLabel="Save"
            onPress={onSave}
            loading={submitting}
            disabled={!canSubmit}
            style={{ marginBottom: 8 }}
          >
            Save
          </Button>
          <Button
            mode="text"
            accessibilityLabel="Cancel"
            onPress={() => router.back()}
            disabled={submitting}
          >
            Cancel
          </Button>
        </Card.Content>
      </Card>
    </View>
  );
}
