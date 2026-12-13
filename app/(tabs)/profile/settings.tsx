// Milestone 7 Checkpoint 7.8: centralized Account Settings. Reuses
// existing navigation (router.push to the already-built Edit Profile/
// Change Password screens) and the existing AuthContext (user/profile/
// emailVerified/logout) - nothing here reimplements logic that already
// exists elsewhere.
//
// Checkpoint 7.8 correction: this screen does NOT also mount
// EmailVerificationBanner - (tabs)/_layout.tsx already renders it once,
// above the whole Tabs navigator, so it's already visible here (and on
// every other tab/nested screen) whenever the account is unverified;
// mounting a second copy here just duplicated it on screen. The
// "Status: Verified/Not verified" text below is this screen's own,
// read-only summary line - the actual resend/refresh affordance is the
// already-visible global banner, not reimplemented here.
import Constants from "expo-constants";
import { router } from "expo-router";
import React, { useState } from "react";
import { ScrollView } from "react-native";
import { Button, Card, Text, useTheme } from "react-native-paper";
import { useAuth } from "../../../src/contexts/AuthContext";

// Authoritative, not fabricated: read straight from app.json's own
// "version" field via Expo's own runtime config (no support contact,
// legal doc, or policy exists for this app yet, so none is shown here).
const APP_VERSION = Constants.expoConfig?.version ?? null;

export default function Settings() {
  const theme = useTheme();
  const { user, profile, emailVerified, logout } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const displayName = profile?.displayName || user?.displayName || "—";

  const onLogout = async () => {
    setSubmitting(true);
    try {
      // Same service call, same behavior as Profile's own Log Out -
      // AuthContext's own auth-state subscription (see
      // src/contexts/AuthContext.tsx) is what actually clears user/
      // profile/profileStatus and tears down the profile listener once
      // this resolves; this screen does not need to do any of that
      // itself.
      await logout();
      router.replace("/(auth)/login");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1 }}
      // Checkpoint 7.8 correction: a plain flex:1 View clipped the
      // Password/About/Logout sections on shorter viewports instead of
      // scrolling to them - this screen's content height is fixed
      // (nothing collapsible/expanding), so a plain ScrollView (not
      // KeyboardAvoidingView - there is no text input on this screen)
      // is the whole fix. 110 matches the existing bottom-padding
      // convention for a tab screen with no floating center button
      // (see app/(tabs)/home.tsx's own contentOuter style) - the
      // floating BottomNav tab bar would otherwise cover Log Out.
      contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
      keyboardShouldPersistTaps="handled"
    >
      <Button
        mode="text"
        accessibilityLabel="Back"
        onPress={() => router.back()}
        style={{ alignSelf: "flex-start", marginBottom: 8 }}
      >
        Back
      </Button>

      <Text style={{ fontSize: 22, fontWeight: "800", marginBottom: 16 }}>Settings</Text>

      <Card style={{ marginBottom: 12 }}>
        <Card.Title title="Account information" />
        <Card.Content>
          <Text style={{ marginBottom: 12 }}>
            <Text style={{ fontWeight: "600" }}>Name: </Text>
            {displayName}
          </Text>
          <Button
            mode="outlined"
            accessibilityLabel="Edit Profile"
            onPress={() => router.push("/(tabs)/profile/edit")}
          >
            Edit Profile
          </Button>
        </Card.Content>
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Card.Title title="Email" />
        <Card.Content>
          <Text style={{ marginBottom: 6 }}>
            <Text style={{ fontWeight: "600" }}>Email: </Text>
            {user?.email ?? "—"}
          </Text>
          <Text style={{ marginBottom: 4 }}>
            <Text style={{ fontWeight: "600" }}>Status: </Text>
            <Text style={{ color: emailVerified ? theme.colors.primary : theme.colors.error }}>
              {emailVerified ? "Verified" : "Not verified"}
            </Text>
          </Text>
        </Card.Content>
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Card.Title title="Password" />
        <Card.Content>
          <Button
            mode="outlined"
            accessibilityLabel="Change Password"
            onPress={() => router.push("/(tabs)/profile/change-password")}
          >
            Change Password
          </Button>
        </Card.Content>
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Card.Title title="About SquadStash" />
        <Card.Content>
          <Text>SquadStash</Text>
          {APP_VERSION ? (
            <Text style={{ color: theme.colors.onSurfaceVariant }}>Version {APP_VERSION}</Text>
          ) : null}
        </Card.Content>
      </Card>

      <Card>
        <Card.Content>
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
    </ScrollView>
  );
}
