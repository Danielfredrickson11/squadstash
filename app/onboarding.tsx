// Milestone 7 Checkpoint 7.4: first-time onboarding. Deliberately a
// single short screen, not a multi-step wizard with its own
// per-step persisted state - "interrupted onboarding can resume or be
// safely completed" is satisfied simply by there being nothing
// mid-flight TO lose: the account either has completed/skipped
// (terminal, persisted) or lands back on this exact same screen next
// time, which is itself a safe "resume."
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { Button, Card, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "../src/contexts/AuthContext";

const INTRO_ITEMS: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  title: string;
  body: string;
}[] = [
  {
    icon: "piggy-bank-outline",
    title: "Personal Buckets",
    body: "Set savings goals and track your own money, privately.",
  },
  {
    icon: "airplane",
    title: "Group Trips",
    body: "Plan a trip with friends and save toward it together.",
  },
  {
    icon: "receipt",
    title: "Expenses & balances",
    body: "Track shared expenses on a Trip and see who owes what, automatically.",
  },
  {
    icon: "flag-checkered",
    title: "Get started",
    body: "Create your first Bucket or Trip whenever you're ready - no rush.",
  },
];

export default function Onboarding() {
  const theme = useTheme();
  const { completeOnboarding } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Same same-tick-double-tap guard convention as login.tsx/register.tsx.
  const submittingRef = useRef(false);

  const finish = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setError(null);
    setSubmitting(true);
    try {
      await completeOnboarding();
      router.replace("/(tabs)/home");
    } catch (e) {
      console.error("Failed to complete onboarding:", e);
      setError("Couldn't save that just now. Please try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: 16, paddingTop: 48 }}
    >
      <Text
        style={{ fontSize: 24, fontWeight: "800", marginBottom: 4, color: theme.colors.onBackground }}
      >
        Welcome to SquadStash
      </Text>
      <Text style={{ fontSize: 14, marginBottom: 20, color: theme.colors.onSurfaceVariant }}>
        Here&apos;s a quick look at what you can do.
      </Text>

      {INTRO_ITEMS.map((item) => (
        <Card key={item.title} style={{ marginBottom: 12 }}>
          <Card.Title
            title={item.title}
            subtitle={item.body}
            left={() => (
              <MaterialCommunityIcons
                name={item.icon}
                size={28}
                color={theme.colors.primary}
              />
            )}
          />
        </Card>
      ))}

      {error ? (
        <Text style={{ color: theme.colors.error, marginBottom: 8 }}>{error}</Text>
      ) : null}

      <View style={{ marginTop: 12, gap: 8 }}>
        <Button
          mode="contained"
          accessibilityLabel="Get Started"
          onPress={finish}
          loading={submitting}
          disabled={submitting}
        >
          Get Started
        </Button>
        <Button
          mode="text"
          accessibilityLabel="Skip"
          onPress={finish}
          disabled={submitting}
        >
          Skip
        </Button>
      </View>
    </ScrollView>
  );
}
