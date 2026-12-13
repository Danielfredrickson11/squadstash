// Mirrors app/(tabs)/buckets/_layout.tsx's/trips/_layout.tsx's exact
// pattern: a nested Stack so /profile (view) and /profile/edit both
// live under the Profile tab, each screen owning its own back
// affordance.
import { Stack } from "expo-router";
import React from "react";

export default function ProfileLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="edit" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="change-password" />
    </Stack>
  );
}
