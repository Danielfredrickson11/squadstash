import { Link, router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { getAuthErrorMessage } from "../../src/domain/authErrorMessages";
import {
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  passwordsMatch,
} from "../../src/domain/authValidation";
import { signUp, updateAuthProfile } from "../../src/services/firebase/auth";
import { upsertPublicProfile, upsertUserProfile } from "../../src/services/firebase/users";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Checkpoint 7.1 hardening: see login.tsx's identical submittingRef
  // for why a ref, not state, is required here.
  const submittingRef = useRef(false);

  const cleanEmail = useMemo(() => normalizeEmail(email), [email]);
  const displayName = useMemo(() => name.trim(), [name]);

  const canSubmit = useMemo(() => {
    return (
      !submitting &&
      displayName.length >= 1 &&
      isValidEmail(cleanEmail) &&
      isValidPassword(password) &&
      passwordsMatch(password, confirmPassword)
    );
  }, [submitting, displayName, cleanEmail, password, confirmPassword]);

  const onRegister = async () => {
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;

    setError(null);
    setSubmitting(true);

    try {
      const cred = await signUp(cleanEmail, password);

      // Set Firebase Auth display name
      await updateAuthProfile(cred.user, { displayName });

      // ✅ Private profile doc (safe place for email, later settings, etc.)
      await upsertUserProfile({
        uid: cred.user.uid,
        displayName,
        email: cleanEmail,
        photoURL: cred.user.photoURL ?? null,
        includeCreatedAt: true,
      });

      // ✅ Public profile doc (readable by other bucket members)
      // Account creation time lives on the private `users` doc above -
      // publicUsers never stores createdAt, so this write is compatible
      // regardless of whether AuthContext's upsert already created the
      // document first (see firestore.rules publicUsers create allowlist).
      await upsertPublicProfile({
        uid: cred.user.uid,
        displayName,
        photoURL: cred.user.photoURL ?? "",
      });

      router.replace("/(tabs)/home");
    } catch (e: unknown) {
      setError(getAuthErrorMessage(e, "register"));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 16, justifyContent: "center" }}>
      <Card>
        <Card.Title title="Create your SquadStash account" />
        <Card.Content>
          <TextInput
            label="Name"
            accessibilityLabel="Name"
            value={name}
            onChangeText={setName}
            style={{ marginBottom: 8 }}
          />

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
            Enter a valid email (example: name@email.com)
          </HelperText>

          <TextInput
            label="Password"
            accessibilityLabel="Password"
            secureTextEntry={!passwordVisible}
            value={password}
            onChangeText={setPassword}
            style={{ marginBottom: 4 }}
          />
          <HelperText type="error" visible={password.length > 0 && !isValidPassword(password)}>
            Password must be at least 6 characters.
          </HelperText>

          <TextInput
            label="Confirm password"
            accessibilityLabel="Confirm password"
            secureTextEntry={!passwordVisible}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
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
          <HelperText
            type="error"
            visible={confirmPassword.length > 0 && !passwordsMatch(password, confirmPassword)}
          >
            Passwords do not match.
          </HelperText>

          <HelperText type="error" visible={!!error}>
            {error ?? ""}
          </HelperText>

          <Button
            mode="contained"
            accessibilityLabel="Sign Up"
            onPress={onRegister}
            loading={submitting}
            disabled={!canSubmit}
          >
            Sign Up
          </Button>

          <View style={{ height: 12 }} />
          <Link href="/(auth)/login">
            <Text>Already have an account? Log in</Text>
          </Link>
        </Card.Content>
      </Card>
    </View>
  );
}
