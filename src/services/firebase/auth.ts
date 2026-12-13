// Firebase Authentication SDK wrappers used by the login/register screens.
// Thin pass-throughs only - no error handling or profile-write logic here,
// so screens keep their existing try/catch behavior unchanged.
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
} from "firebase/auth";
import type { Unsubscribe, User, UserCredential } from "firebase/auth";
import { auth } from "../../../firebase";

export type { User };

export function signIn(
  email: string,
  password: string
): Promise<UserCredential> {
  return signInWithEmailAndPassword(auth, email, password);
}

export function signUp(
  email: string,
  password: string
): Promise<UserCredential> {
  return createUserWithEmailAndPassword(auth, email, password);
}

export function updateAuthProfile(
  user: User,
  profile: { displayName?: string | null; photoURL?: string | null }
): Promise<void> {
  return updateProfile(user, profile);
}

export function getCurrentUser(): User | null {
  return getAuth().currentUser;
}

export function subscribeToAuthState(
  onChange: (user: User | null) => void
): Unsubscribe {
  return onAuthStateChanged(auth, onChange);
}

export function signOutUser(): Promise<void> {
  return signOut(auth);
}

export function requestPasswordReset(email: string): Promise<void> {
  return sendPasswordResetEmail(auth, email);
}

export function sendVerificationEmail(user: User): Promise<void> {
  return sendEmailVerification(user);
}

// Refreshes `user`'s cached Auth state (including emailVerified) in
// place - callers re-read user.emailVerified afterward rather than
// expecting a return value here, matching the underlying SDK's own
// reload() contract.
export function reloadCurrentUser(user: User): Promise<void> {
  return reload(user);
}

// Checkpoint 7.8: re-proves the user's identity with their CURRENT
// password immediately before a sensitive change - this is what lets
// updatePassword below succeed without hitting Firebase's own
// auth/requires-recent-login guard, and is the real security check for
// "did the person asking for this change actually know the old
// password" (never done client-side by comparing strings - Firebase
// itself validates the credential).
export function reauthenticateCurrentUser(
  user: User,
  currentPassword: string
): Promise<UserCredential> {
  const credential = EmailAuthProvider.credential(user.email ?? "", currentPassword);
  return reauthenticateWithCredential(user, credential);
}

// Must be called AFTER a successful reauthenticateCurrentUser - never
// exposed as a standalone "just change it" path, since Firebase itself
// will reject a stale session with auth/requires-recent-login otherwise.
export function changeUserPassword(user: User, newPassword: string): Promise<void> {
  return updatePassword(user, newPassword);
}
