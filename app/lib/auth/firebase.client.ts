import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  browserSessionPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from "firebase/auth";

let firebaseApp: FirebaseApp | undefined;
let authInitialization: Promise<Auth> | undefined;

function getFirebaseConfig() {
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };

  if (Object.values(config).some((value) => !value?.trim())) {
    throw new Error("Firebase web configuration is incomplete.");
  }

  return config;
}

export function initializeFirebaseAuth(): Promise<Auth> {
  if (typeof window === "undefined") {
    return Promise.reject(
      new Error("Firebase authentication is only available in a browser."),
    );
  }

  if (!authInitialization) {
    try {
      const config = getFirebaseConfig();
      firebaseApp =
        getApps().find((app) => app.name === "[DEFAULT]") ??
        initializeApp(config);
      if (firebaseApp.options.projectId !== config.projectId) {
        throw new Error("The initialized Firebase project does not match configuration.");
      }
      const auth = getAuth(firebaseApp);
      authInitialization = setPersistence(
        auth,
        browserSessionPersistence,
      ).then(() => auth);
    } catch (error) {
      firebaseApp = undefined;
      authInitialization = undefined;
      return Promise.reject(error);
    }
  }

  return authInitialization.catch((error: unknown) => {
    firebaseApp = undefined;
    authInitialization = undefined;
    throw error;
  });
}
