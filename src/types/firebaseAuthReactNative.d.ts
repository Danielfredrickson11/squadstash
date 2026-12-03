// Upstream firebase@12.4.0 packaging gap (firebase-js-sdk#9316): the
// "firebase/auth" wrapper's own compiled public types (auth-public.d.ts)
// omit getReactNativePersistence from their re-export surface, even
// though the underlying runtime module genuinely exports it on native
// platforms. At runtime, "firebase/auth" resolves (via its own
// `export * from '@firebase/auth'` re-export) to the nested
// `@firebase/auth` package's own "react-native" package-export
// condition on iOS/Android - confirmed directly against
// node_modules/firebase/node_modules/@firebase/auth/dist/rn/index.js,
// which does define and export this function. TypeScript's default
// (non-"react-native") conditions never see that branch, so this one
// missing declaration is restored here, using the exact signature
// declared in that same package's own dist/rn/index.rn.d.ts.
import type { Persistence, ReactNativeAsyncStorage } from "firebase/auth";

declare module "firebase/auth" {
  export function getReactNativePersistence(
    storage: ReactNativeAsyncStorage
  ): Persistence;
}
