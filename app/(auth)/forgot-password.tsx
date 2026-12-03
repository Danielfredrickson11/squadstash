import { router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { codeOf, getAuthErrorMessage } from "../../src/domain/authErrorMessages";
import { isValidEmail, normalizeEmail } from "../../src/domain/authValidation";
import { requestPasswordReset } from "../../src/services/firebase/auth";

// Account-enumeration-safe by construction: both "a reset email was
// sent" and "no account exists for that email" end up showing this
// exact same success state. auth/user-not-found is caught and treated
// as success rather than surfaced as an error - the one case this
// screen must never distinguish from a genuine send.
const GENERIC_SUCCESS_MESSAGE =
  "If an account exists for that email, a password reset link has been sent.";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  // Checkpoint 7.1 hardening: see login.tsx's identical submittingRef
  // for why a ref, not state, is required here.
  const submittingRef = useRef(false);

  const cleanEmail = useMemo(() => normalizeEmail(email), [email]);
  const canSubmit = !submitting && isValidEmail(cleanEmail);

  const onSubmit = async () => {
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;

    setError(null);
    setSubmitting(true);

    try {
      await requestPasswordReset(cleanEmail);
      setSent(true);
    } catch (e: unknown) {
      if (codeOf(e) === "auth/user-not-found") {
        // Never reveal that this email has no account - same success
        // state as a genuine send.
        setSent(true);
      } else {
        setError(getAuthErrorMessage(e, "reset"));
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 16, justifyContent: "center" }}>
      <Card>
        <Card.Title title="Reset your password" />
        <Card.Content>
          {sent ? (
            <>
              <Text accessibilityLabel="Reset email sent">
                {GENERIC_SUCCESS_MESSAGE}
              </Text>
              <View style={{ height: 12 }} />
              <Button
                mode="contained"
                accessibilityLabel="Back to Login"
                onPress={() => router.replace("/(auth)/login")}
              >
                Back to Login
              </Button>
            </>
          ) : (
            <>
              <Text style={{ marginBottom: 8 }}>
                Enter your account email and we&apos;ll send you a link to
                reset your password.
              </Text>
              <TextInput
                label="Email"
                accessibilityLabel="Email"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                style={{ marginBottom: 8 }}
              />
              <HelperText type="error" visible={email.length > 0 && !isValidEmail(cleanEmail)}>
                Enter a valid email address.
              </HelperText>

              <HelperText type="error" visible={!!error}>
                {error ?? ""}
              </HelperText>

              <Button
                mode="contained"
                accessibilityLabel="Send reset link"
                onPress={onSubmit}
                loading={submitting}
                disabled={!canSubmit}
              >
                Send reset link
              </Button>

              <View style={{ height: 12 }} />
              <Button
                mode="text"
                accessibilityLabel="Back to Login"
                onPress={() => router.replace("/(auth)/login")}
              >
                Back to Login
              </Button>
            </>
          )}
        </Card.Content>
      </Card>
    </View>
  );
}
