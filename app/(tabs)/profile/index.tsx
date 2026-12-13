// Milestone 7 Checkpoint 7.5: completed Profile screen. displayName/
// photoURL now prefer the live Firestore profile doc (AuthContext's
// `profile`, via subscribeToOwnUserProfile) over Firebase Auth's own
// user.displayName - Firestore is the source of truth for anything
// Edit Profile can change, including the avatar, which Firebase Auth
// never stores a preset value for (see src/domain/avatar.ts). Private
// email and verification status still come straight from the Auth
// `user` object, exactly as before - nothing about those changed.
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";
import { Avatar, Button, Card, Text, useTheme } from "react-native-paper";
import { useAuth } from "../../../src/contexts/AuthContext";
import { resolveAvatarDisplay } from "../../../src/domain/avatar";

export default function Profile() {
  const { user, profile, profileStatus, emailVerified, logout } = useAuth();
  const router = useRouter();
  const theme = useTheme();
  const [submitting, setSubmitting] = useState(false);

  const displayName = profile?.displayName || user?.displayName || null;
  const photoURL = profile?.photoURL ?? null;
  const avatar = resolveAvatarDisplay({ displayName, email: user?.email, photoURL });

  const onLogout = async () => {
    setSubmitting(true);
    try {
      await logout();
      // Optional, but makes it feel immediate:
      router.replace("/(auth)/login");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Card>
        <Card.Title
          title="Profile"
          left={() =>
            avatar.kind === "image" ? (
              <Avatar.Image size={40} source={{ uri: avatar.url }} />
            ) : (
              <Avatar.Text size={40} label={avatar.initials} style={{ backgroundColor: avatar.color }} />
            )
          }
        />
        <Card.Content>
          <Text style={{ marginBottom: 6 }}>
            <Text style={{ fontWeight: "600" }}>Name: </Text>
            {displayName ?? "—"}
          </Text>
          <Text style={{ marginBottom: 6 }}>
            <Text style={{ fontWeight: "600" }}>Email: </Text>
            {user?.email ?? "—"}
          </Text>
          <Text style={{ marginBottom: 16 }}>
            <Text style={{ fontWeight: "600" }}>Email verification: </Text>
            <Text style={{ color: emailVerified ? theme.colors.primary : theme.colors.error }}>
              {emailVerified ? "Verified" : "Not verified"}
            </Text>
          </Text>

          {profileStatus === "error" ? (
            <Text style={{ color: theme.colors.error, marginBottom: 12 }}>
              Couldn&apos;t load your full profile right now. Name/avatar above may be out of date.
            </Text>
          ) : null}

          <Button
            mode="contained-tonal"
            accessibilityLabel="Edit Profile"
            onPress={() => router.push("/(tabs)/profile/edit")}
            style={{ marginBottom: 12 }}
          >
            Edit Profile
          </Button>

          {/* Checkpoint 7.8: Settings is the new centralized hub (account
              info, email verification, password, about, logout) - Log
              Out below is kept exactly as it already was, unchanged. */}
          <Button
            mode="contained-tonal"
            accessibilityLabel="Settings"
            onPress={() => router.push("/(tabs)/profile/settings")}
            style={{ marginBottom: 12 }}
          >
            Settings
          </Button>

          <Button
            mode="outlined"
            accessibilityLabel="Log Out"
            onPress={onLogout}
            loading={submitting}
            disabled={submitting}
          >
            Log Out
          </Button>
        </Card.Content>
      </Card>
    </View>
  );
}
