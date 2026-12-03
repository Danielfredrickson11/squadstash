// Checkpoint 7.3: verification-status AWARENESS only - never gates any
// screen, route, or action. Mandatory-verification enforcement is a
// separate, explicitly deferred decision (would touch Firestore Rules/
// trusted-callable authorization and need a migration story for
// existing unverified accounts - see the Milestone 7 Batch A report).
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { useAuth } from "../../src/contexts/AuthContext";
import { getAuthErrorMessage } from "../../src/domain/authErrorMessages";
import { sendVerificationEmail } from "../../src/services/firebase/auth";

const RESEND_COOLDOWN_SECONDS = 60;

export function EmailVerificationBanner() {
  const { user, emailVerified, refreshEmailVerification } = useAuth();
  const theme = useTheme();

  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSent, setJustSent] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Checkpoint 7.1 hardening: refs, not state, so a tap that fires
  // before React re-renders the disabled button still can't start a
  // second resend/refresh while one is already in flight (the same
  // "state alone can't guard a same-tick double tap" reasoning as
  // login.tsx/register.tsx's submittingRef).
  const sendingRef = useRef(false);
  const refreshingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  if (!user || emailVerified) {
    return null;
  }

  const startCooldown = () => {
    setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const onResend = async () => {
    if (sendingRef.current || cooldownSeconds > 0) return;
    sendingRef.current = true;
    setError(null);
    setSending(true);
    try {
      await sendVerificationEmail(user);
      if (!isMountedRef.current) return;
      setJustSent(true);
      startCooldown();
    } catch (e: unknown) {
      if (isMountedRef.current) setError(getAuthErrorMessage(e, "verification"));
    } finally {
      sendingRef.current = false;
      if (isMountedRef.current) setSending(false);
    }
  };

  const onRefresh = async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setError(null);
    setRefreshing(true);
    try {
      await refreshEmailVerification();
    } catch (e: unknown) {
      if (isMountedRef.current) setError(getAuthErrorMessage(e, "verification"));
    } finally {
      refreshingRef.current = false;
      if (isMountedRef.current) setRefreshing(false);
    }
  };

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline },
      ]}
      accessibilityLabel="Email verification banner"
    >
      <Text style={{ color: theme.colors.onSurfaceVariant, flex: 1 }}>
        {justSent
          ? "Verification email sent. Check your inbox, then refresh."
          : "Please verify your email address."}
      </Text>

      <View style={styles.actions}>
        <Button
          mode="text"
          compact
          accessibilityLabel="Resend verification email"
          onPress={onResend}
          loading={sending}
          disabled={sending || cooldownSeconds > 0}
        >
          {cooldownSeconds > 0 ? `Resend (${cooldownSeconds}s)` : "Resend"}
        </Button>
        <Button
          mode="text"
          compact
          accessibilityLabel="Refresh verification status"
          onPress={onRefresh}
          loading={refreshing}
          disabled={refreshing}
        >
          I&apos;ve verified
        </Button>
      </View>

      {error ? (
        <Text style={{ color: theme.colors.error, width: "100%" }}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    margin: 12,
  },
  actions: {
    flexDirection: "row",
    gap: 4,
  },
});
