// Milestone 7 Checkpoint 7.8: in-app password change. Requires
// reauthentication with the CURRENT password immediately before the
// change (reauthenticateCurrentUser, then changeUserPassword - see
// src/services/firebase/auth.ts) rather than relying on however recent
// the existing session happens to be; this is the "requires recent
// authentication" path the checkpoint asked to prefer. The existing,
// already-verified signed-out reset-email flow (requestPasswordReset,
// from Batch A's forgot-password.tsx) is offered inline as the
// alternative for anyone who can't/doesn't want to type their current
// password.
//
// Passwords are never logged: catch blocks below pass only the Firebase
// error object to console.error, never password or email directly.
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { useAuth } from "../../../src/contexts/AuthContext";
import { codeOf, getAuthErrorMessage } from "../../../src/domain/authErrorMessages";
import { isValidPassword, passwordsMatch } from "../../../src/domain/authValidation";
import {
  changeUserPassword,
  reauthenticateCurrentUser,
  requestPasswordReset,
} from "../../../src/services/firebase/auth";

// Security correction (Batch C review): codeOf(e) returns "" for
// anything without a Firebase .code string (a plain Error, a network
// layer rejection, or any other unexpected throw) - logging `e` itself
// in that fallback case risks printing whatever that object happens to
// contain. Neither of these password operations has any legitimate
// reason to ever need the raw error's contents to diagnose a failure;
// this fixed, non-sensitive literal replaces it so the logged value is
// always exactly one of (a) Firebase's own short .code string (safe by
// design - it is never a raw payload, credential, or email) or (b) this
// constant. Never the error object, never user input.
const UNKNOWN_AUTH_ERROR_LOG = "unknown-error";

export default function ChangePassword() {
  const { user } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [sendingReset, setSendingReset] = useState(false);

  // Same same-tick-double-submit guard convention as login.tsx/
  // register.tsx/edit.tsx.
  const submittingRef = useRef(false);
  const sendingResetRef = useRef(false);

  const canSubmit =
    !submitting &&
    currentPassword.length > 0 &&
    isValidPassword(newPassword) &&
    passwordsMatch(newPassword, confirmPassword);

  const onSave = async () => {
    if (!canSubmit || submittingRef.current || !user) return;
    submittingRef.current = true;
    setError(null);
    setSubmitting(true);

    try {
      await reauthenticateCurrentUser(user, currentPassword);
      await changeUserPassword(user, newPassword);
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (e: unknown) {
      console.error("Failed to change password:", codeOf(e) || UNKNOWN_AUTH_ERROR_LOG);
      setError(getAuthErrorMessage(e, "changePassword"));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const onSendResetInstead = async () => {
    if (sendingResetRef.current || !user?.email) return;
    sendingResetRef.current = true;
    setResetError(null);
    setSendingReset(true);
    try {
      await requestPasswordReset(user.email);
      setResetSent(true);
    } catch (e: unknown) {
      console.error("Failed to send password reset email:", codeOf(e) || UNKNOWN_AUTH_ERROR_LOG);
      setResetError(getAuthErrorMessage(e, "reset"));
    } finally {
      sendingResetRef.current = false;
      setSendingReset(false);
    }
  };

  if (success) {
    return (
      <View style={{ flex: 1, padding: 16, justifyContent: "center" }}>
        <Card>
          <Card.Title title="Password updated" />
          <Card.Content>
            <Text style={{ marginBottom: 12 }}>Your password has been changed.</Text>
            <Button
              mode="contained"
              accessibilityLabel="Done"
              onPress={() => router.back()}
            >
              Done
            </Button>
          </Card.Content>
        </Card>
      </View>
    );
  }

  return (
    // Checkpoint 7.8 correction: mirrors
    // components/balances/RecordSettlementDialog.tsx's own established
    // KeyboardAvoidingView+ScrollView pattern - three stacked TextInputs
    // plus the reset-email alternative below them could exceed a short
    // viewport (web) or get covered by the software keyboard (native)
    // without this. paddingBottom 110 matches the same floating-tab-bar
    // clearance convention as app/(tabs)/home.tsx/this screen's own
    // settings.tsx sibling.
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
      >
      <Card>
        <Card.Title title="Change Password" />
        <Card.Content>
          <TextInput
            label="Current password"
            accessibilityLabel="Current password"
            secureTextEntry={!passwordVisible}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            style={{ marginBottom: 8 }}
          />

          <TextInput
            label="New password"
            accessibilityLabel="New password"
            secureTextEntry={!passwordVisible}
            value={newPassword}
            onChangeText={setNewPassword}
            style={{ marginBottom: 4 }}
          />
          <HelperText type="error" visible={newPassword.length > 0 && !isValidPassword(newPassword)}>
            Password must be at least 6 characters.
          </HelperText>

          <TextInput
            label="Confirm new password"
            accessibilityLabel="Confirm new password"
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
            visible={confirmPassword.length > 0 && !passwordsMatch(newPassword, confirmPassword)}
          >
            Passwords do not match.
          </HelperText>

          <HelperText type="error" visible={!!error}>
            {error ?? ""}
          </HelperText>

          <Button
            mode="contained"
            accessibilityLabel="Save new password"
            onPress={onSave}
            loading={submitting}
            disabled={!canSubmit}
            style={{ marginBottom: 8 }}
          >
            Save new password
          </Button>
          <Button
            mode="text"
            accessibilityLabel="Cancel"
            onPress={() => router.back()}
            disabled={submitting}
          >
            Cancel
          </Button>

          <View style={{ height: 16 }} />
          <Text style={{ marginBottom: 8 }}>
            Don&apos;t remember your current password?
          </Text>
          {resetSent ? (
            <Text accessibilityLabel="Reset email sent">
              If an account exists for that email, a password reset link has been sent.
            </Text>
          ) : (
            <>
              <Button
                mode="text"
                accessibilityLabel="Send password reset email instead"
                onPress={onSendResetInstead}
                loading={sendingReset}
                disabled={sendingReset}
              >
                Send password reset email instead
              </Button>
              <HelperText type="error" visible={!!resetError}>
                {resetError ?? ""}
              </HelperText>
            </>
          )}
        </Card.Content>
      </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
