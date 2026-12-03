// firebase.native.ts
//
// Metro prefers this file over firebase.ts on iOS/Android (standard
// platform-extension resolution, same mechanism already used by this
// project's own useClientOnlyValue.web.ts/useColorScheme.web.ts pairs).
// firebase.ts itself remains the web/default build, untouched.
//
// Native needs an explicit AsyncStorage-backed persistence (otherwise
// Firebase Auth defaults to in-memory-only persistence on RN and warns
// on every cold start) - see firebase-js-sdk#9316 and
// https://github.com/expo/fyi/blob/main/firebase-js-auth-setup.md. See
// src/types/firebaseAuthReactNative.d.ts for why this import needs a
// small ambient type augmentation rather than a private/deep import.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { firebaseConfig } from "./firebaseConfig";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Fast Refresh re-evaluates this module without a real app reload, and
// initializeAuth() throws auth/already-initialized if an Auth instance
// already exists for this app (from an earlier eval of this same
// module). Falling back to getAuth(app) on exactly that one error code
// recovers the existing instance instead of crashing; any other error
// is a genuine failure and must still surface.
let auth: ReturnType<typeof getAuth>;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (error) {
  if (
    error instanceof Error &&
    "code" in error &&
    error.code === "auth/already-initialized"
  ) {
    auth = getAuth(app);
  } else {
    throw error;
  }
}

export { auth };
export const db = getFirestore(app);

// Cloud Functions (invite-by-email)
export const functions = getFunctions(app);
