import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithCustomToken,
  signOut,
  type Auth,
} from "firebase/auth";
import { getUserProfile, requestOtp as requestOtpApi, verifyOtp } from "./api";
import { initializeFirebaseAuth } from "./firebase.client";
import type { AuthContextValue, FirebaseAuthUser, UserProfile } from "./types";
import { ApiError } from "./types";

const AuthContext = createContext<AuthContextValue | null>(null);

function assertActiveProfile(profile: UserProfile, uid: string) {
  if (profile.id !== uid) {
    throw new ApiError(0, "invalid-response");
  }
  if (profile.status !== "ACTIVE") {
    throw new ApiError(403, "http");
  }
}

function isConfigurationError(error: unknown) {
  return (
    error instanceof Error &&
    (error.message.includes("configuration") ||
      error.message.includes("Firebase web"))
  );
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseAuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authIssue, setAuthIssue] =
    useState<AuthContextValue["authIssue"]>(null);
  const [authInstance, setAuthInstance] = useState<Auth | null>(null);
  const pendingOtpUid = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    void initializeFirebaseAuth()
      .then((auth) => {
        if (!active) {
          return;
        }
        setAuthInstance(auth);
        unsubscribe = onAuthStateChanged(auth, (user) => {
          if (!active) {
            return;
          }
          setFirebaseUser(user);
          if (user && pendingOtpUid.current && user.uid !== pendingOtpUid.current) {
            setProfile(null);
            return;
          }
          if (!user) {
            setProfile(null);
            setLoading(false);
            return;
          }

          setProfile(null);
          setLoading(true);
          void getUserProfile(user)
            .then((currentProfile) => {
              assertActiveProfile(currentProfile, user.uid);
              if (active && auth.currentUser?.uid === user.uid) {
                setProfile(currentProfile);
                setAuthIssue(null);
                setLoading(false);
              }
            })
            .catch(async (error: unknown) => {
              if (!active) {
                return;
              }
              if (error instanceof ApiError && error.status === 403) {
                setAuthIssue("blocked");
                if (auth.currentUser?.uid === user.uid) {
                  try {
                    await signOut(auth);
                  } catch {
                    setAuthIssue("unavailable");
                  }
                }
              } else if (error instanceof ApiError && error.code === "configuration") {
                setAuthIssue("configuration");
              } else {
                setAuthIssue("unavailable");
                if (
                  error instanceof ApiError &&
                  error.code === "invalid-response" &&
                  auth.currentUser?.uid === user.uid
                ) {
                  try {
                    await signOut(auth);
                  } catch {
                    setAuthIssue("unavailable");
                  }
                }
              }
              setProfile(null);
              setLoading(false);
            });
        });
      })
      .catch((error: unknown) => {
        if (active) {
          setAuthIssue(isConfigurationError(error) ? "configuration" : "unavailable");
          setLoading(false);
        }
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const requestOtp = useCallback((phoneNumber: string) => {
    setAuthIssue(null);
    return requestOtpApi(phoneNumber);
  }, []);

  const loginWithOtp = useCallback(
    async (phoneNumber: string, otp: string) => {
      setLoading(true);
      setAuthIssue(null);
      let signedInUser: FirebaseAuthUser | null = null;
      try {
        const verification = await verifyOtp(phoneNumber, otp);
        pendingOtpUid.current = verification.userId;
        const auth = authInstance ?? (await initializeFirebaseAuth());
        const credential = await signInWithCustomToken(
          auth,
          verification.customToken,
        );
        signedInUser = credential.user;
        if (credential.user.uid !== verification.userId) {
          throw new ApiError(0, "invalid-response");
        }

        await credential.user.getIdToken();
        const currentProfile = await getUserProfile(credential.user);
        assertActiveProfile(currentProfile, credential.user.uid);
        if (auth.currentUser?.uid !== credential.user.uid) {
          throw new ApiError(401, "http");
        }

        setFirebaseUser(credential.user);
        setProfile(currentProfile);
      } catch (error) {
        if (signedInUser) {
          const auth = authInstance ?? (await initializeFirebaseAuth());
          if (auth.currentUser?.uid === signedInUser.uid) {
            await signOut(auth);
          }
        }
        if (error instanceof ApiError && error.status === 403) {
          setAuthIssue("blocked");
        } else if (error instanceof ApiError && error.code === "configuration") {
          setAuthIssue("configuration");
        } else {
          setAuthIssue("unavailable");
        }
        throw error;
      } finally {
        pendingOtpUid.current = null;
        setLoading(false);
      }
    },
    [authInstance],
  );

  const logout = useCallback(async () => {
    setAuthIssue(null);
    const auth = authInstance ?? (await initializeFirebaseAuth());
    await signOut(auth);
    setFirebaseUser(null);
    setProfile(null);
  }, [authInstance]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) {
      return;
    }
    setLoading(true);
    try {
      const currentProfile = await getUserProfile(firebaseUser);
      assertActiveProfile(currentProfile, firebaseUser.uid);
      setProfile(currentProfile);
      setAuthIssue(null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        setAuthIssue("blocked");
        const auth = authInstance ?? (await initializeFirebaseAuth());
        if (auth.currentUser?.uid === firebaseUser.uid) {
          await signOut(auth);
        }
      } else {
        setAuthIssue("unavailable");
      }
      setProfile(null);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [authInstance, firebaseUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      profile,
      loading,
      isAuthenticated:
        !loading && firebaseUser !== null && profile?.status === "ACTIVE",
      authIssue,
      requestOtp,
      loginWithOtp,
      logout,
      refreshProfile,
    }),
    [
      authIssue,
      firebaseUser,
      loading,
      loginWithOtp,
      logout,
      profile,
      refreshProfile,
      requestOtp,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
