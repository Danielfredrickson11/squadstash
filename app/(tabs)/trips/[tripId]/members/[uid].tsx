// Milestone 7 Checkpoint 7.7: a limited, read-only profile for a single
// Trip member - display name, avatar, and role within THIS Trip only.
// Deliberately never reads the private users/{uid} collection, never
// shows email, never shows any financial/balance/historical-activity
// data, and never lists this uid's other Trips. Mirrors
// TripMembersSection.tsx's own "never read private, only publicUsers"
// rule exactly (see that file's header comment).
//
// Authorization: fetchTripById already relies on firestore.rules to
// deny a non-member's read of the Trip doc itself (the same mechanism
// Trip Detail already depends on) - no new Rule was added or changed.
// On top of that, this screen independently confirms BOTH that the
// viewer and the requested uid are current members of THIS Trip (via
// the same deriveCurrentMemberUids this app already treats as the sole
// current-membership authority) before rendering anything about the
// target - a uid that is not a current member (e.g. a stale/removed
// member, or a typo'd path) renders a safe "not found" state, never a
// crash or a leak of whatever partial data was fetched.
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { ActivityIndicator, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useAuth } from "../../../../../src/contexts/AuthContext";
import { deriveCurrentMemberUids } from "../../../../../src/domain/expenseSubmission";
import { isTripOwner } from "../../../../../src/domain/tripPermissions";
import { resolveAvatarDisplay } from "../../../../../src/domain/avatar";
import { fetchTripById } from "../../../../../src/services/firebase/trips";
import { fetchPublicProfile } from "../../../../../src/services/firebase/users";
import type { PublicProfile, Trip } from "../../../../../src/types/domain";

type LoadState =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error" }
  | { status: "ready"; trip: Trip; profile: PublicProfile | null; isOwner: boolean };

export default function TripMemberProfile() {
  const { tripId, uid } = useLocalSearchParams<{ tripId: string; uid: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const theme = useTheme();
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });

    (async () => {
      try {
        const trip = await fetchTripById(tripId);
        if (cancelled) return;
        if (!trip) {
          setState({ status: "not-found" });
          return;
        }

        const currentMemberUids = deriveCurrentMemberUids(trip.ownerId, trip.memberIds);
        const viewerIsMember = !!user && currentMemberUids.includes(user.uid);
        const targetIsMember = currentMemberUids.includes(uid);

        if (!viewerIsMember || !targetIsMember) {
          setState({ status: "not-found" });
          return;
        }

        const profile = await fetchPublicProfile(uid);
        if (cancelled) return;
        setState({ status: "ready", trip, profile, isOwner: isTripOwner(trip.ownerId, uid) });
      } catch (e) {
        console.error("Failed to load Trip member profile:", e);
        if (!cancelled) setState({ status: "error" });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tripId, uid, user]);

  if (state.status === "loading") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (state.status === "not-found" || state.status === "error") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 16 }}>
        <Text style={{ textAlign: "center", marginBottom: 12 }}>
          {state.status === "not-found"
            ? "This member isn't available."
            : "Couldn't load this member's profile."}
        </Text>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={{ color: theme.colors.primary, fontWeight: "700" }}>Back</Text>
        </Pressable>
      </View>
    );
  }

  const nameLabel = state.profile?.displayName?.trim() || "Trip member";
  const avatar = resolveAvatarDisplay({
    displayName: state.profile?.displayName,
    photoURL: state.profile?.photoURL,
  });

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={{ marginBottom: 16, flexDirection: "row", alignItems: "center", gap: 4 }}
      >
        <MaterialCommunityIcons name="chevron-left" size={20} color={theme.colors.primary} />
        <Text style={{ color: theme.colors.primary, fontWeight: "700" }}>Back</Text>
      </Pressable>

      <View style={{ alignItems: "center" }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 12,
            backgroundColor: avatar.kind === "image" ? theme.colors.surfaceVariant : avatar.color,
            overflow: "hidden",
          }}
        >
          {avatar.kind === "image" ? (
            <Image source={{ uri: avatar.url }} style={{ width: 72, height: 72 }} />
          ) : (
            <Text style={{ fontSize: 24, fontWeight: "800", color: "#FFFFFF" }}>
              {avatar.initials}
            </Text>
          )}
        </View>

        <Text style={{ fontSize: 18, fontWeight: "800", marginBottom: 4 }}>{nameLabel}</Text>
        <Text style={{ color: theme.colors.onSurfaceVariant }}>
          {state.isOwner ? "Owner" : "Member"}
        </Text>
      </View>
    </View>
  );
}
