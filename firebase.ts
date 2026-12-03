// firebase.ts
import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { firebaseConfig } from "./firebaseConfig";

// getApps().length guard: a Fast Refresh reload of THIS file (as
// opposed to a full reload) would otherwise re-run initializeApp()
// against an app name that already exists and throw - reusing the
// existing app on a re-eval is a no-op in the normal case and the fix
// for that case.
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

// ✅ Cloud Functions (invite-by-email)
export const functions = getFunctions(app);
