import { Link, router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { getAuthErrorMessage } from "../../src/domain/authErrorMessages";
import { isValidEmail, normalizeEmail } from "../../src/domain/authValidation";
import { signIn } from "../../src/services/firebase/auth";
import {
  ensurePrivateProfileExists,
  ensurePublicProfileHasDisplayName,
} from "../../src/services/firebase/users";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Checkpoint 7.1 hardening: a ref, not state, so two rapid taps that
  // both fire before React re-renders the disabled button still can't
  // both pass this check - state-based `submitting` alone is read from
  // each tap's own stale closure and can't prevent that.
  const submittingRef = useRef(false);

  const cleanEmail = useMemo(() => normalizeEmail(email), [email]);

  const canSubmit = useMemo(() => {
    return !submitting && isValidEmail(cleanEmail) && password.length >= 1;
  }, [submitting, cleanEmail, password]);

  const onLogin = async () => {
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;

    setError(null);
    setSubmitting(true);

    try {
      const cred = await signIn(cleanEmail, password);

      // Self-heal: recover either profile doc if a prior interrupted
      // registration never created it, WITHOUT risking an overwrite of
      // an already-established (possibly later-customized) profile.
      // Milestone 7 Batch A completion: a plain unconditional merge-write
      // here (as this used to do) re-runs on every single login, so a
      // profile customized independently of Firebase Auth's own
      // displayName would be silently clobbered back to this guessed
      // fallback on the user's very next login - the same race-unsafe
      // pattern AuthContext's self-heal was already fixed to avoid.
      // These transactional helpers only ever fill in what's missing.
      const u = cred.user;
      const displayName =
        (u.displayName && u.displayName.trim()) ||
        (u.email ? u.email.split("@")[0] : "User");

      await ensurePrivateProfileExists(u.uid, {
        displayName,
        email: (u.email ?? cleanEmail).toLowerCase(),
        photoURL: u.photoURL ?? "",
      });

      await ensurePublicProfileHasDisplayName(u.uid, {
        displayName,
        photoURL: u.photoURL ?? "",
      });

      router.replace("/(tabs)/home");
    } catch (e: unknown) {
      setError(getAuthErrorMessage(e, "login"));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 16, justifyContent: "center" }}>
      <Card>
        <Card.Title title="Welcome to SquadStash" />
        <Card.Content>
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

          <TextInput
            label="Password"
            accessibilityLabel="Password"
            secureTextEntry={!passwordVisible}
            value={password}
            onChangeText={setPassword}
            style={{ marginBottom: 4 }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? "Hide password" : "Show password"}
            onPress={() => setPasswordVisible((v) => !v)}
            style={{ alignSelf: "flex-end", marginBottom: 8 }}
          >
            <Text style={{ fontSize: 12, fontWeight: "700" }}>
              {passwordVisible ? "Hide" : "Show"} password
            </Text>
          </Pressable>

          <HelperText type="error" visible={!!error}>
            {error ?? ""}
          </HelperText>

          <Button
            mode="contained"
            accessibilityLabel="Log In"
            onPress={onLogin}
            loading={submitting}
            disabled={!canSubmit}
          >
            Log In
          </Button>

          <View style={{ height: 12 }} />
          <Link href="/(auth)/forgot-password">
            <Text>Forgot password?</Text>
          </Link>

          <View style={{ height: 8 }} />
          <Link href="/(auth)/register">
            <Text>New here? Create an account</Text>
          </Link>
        </Card.Content>
      </Card>
    </View>
  );
}
