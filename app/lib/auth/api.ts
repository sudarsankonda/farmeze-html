import { signOut } from "firebase/auth";
import { initializeFirebaseAuth } from "./firebase.client";
import {
  ApiError,
  type ApiEnvelope,
  type FirebaseAuthUser,
  type OtpChallenge,
  type OtpVerification,
  type UserProfile,
} from "./types";

interface ApiRequestOptions {
  body?: unknown;
  firebaseUser?: FirebaseAuthUser;
  method?: "GET" | "POST";
}

const profileRequests = new Map<string, Promise<UserProfile>>();

function apiUrl(path: string) {
  const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
  if (!baseUrl) {
    throw new ApiError(0, "configuration");
  }
  return `${baseUrl.replace(/\/+$/, "")}${path}`;
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.ceil(seconds);
  }
  const dateMilliseconds = Date.parse(value);
  return Number.isNaN(dateMilliseconds)
    ? undefined
    : Math.max(0, Math.ceil((dateMilliseconds - Date.now()) / 1000));
}

async function clearFailedSession(user: FirebaseAuthUser) {
  const auth = await initializeFirebaseAuth();
  if (auth.currentUser?.uid === user.uid) {
    await signOut(auth);
  }
}

async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const method = options.method ?? "GET";
  const baseHeaders = new Headers({ Accept: "application/json" });
  if (options.body !== undefined) {
    baseHeaders.set("Content-Type", "application/json");
  }

  let token: string | undefined;
  if (options.firebaseUser) {
    try {
      token = await options.firebaseUser.getIdToken();
    } catch {
      await clearFailedSession(options.firebaseUser);
      throw new ApiError(401, "http");
    }
  }

  const send = () => {
    const headers = new Headers(baseHeaders);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return fetch(apiUrl(path), {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: "omit",
    });
  };

  let response: Response;
  try {
    response = await send();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(0, "network");
  }

  if (response.status === 401 && options.firebaseUser && method === "GET") {
    try {
      token = await options.firebaseUser.getIdToken(true);
      response = await send();
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      await clearFailedSession(options.firebaseUser);
      throw new ApiError(401, "http");
    }
    if (response.status === 401) {
      await clearFailedSession(options.firebaseUser);
    }
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      "http",
      response.status === 429
        ? parseRetryAfter(response.headers.get("Retry-After"))
        : undefined,
    );
  }

  let envelope: ApiEnvelope<T>;
  try {
    envelope = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new ApiError(response.status, "invalid-response");
  }
  if (!envelope.success || envelope.data === undefined || envelope.data === null) {
    throw new ApiError(response.status, "invalid-response");
  }
  return envelope.data;
}

export function requestOtp(phoneNumber: string) {
  return apiRequest<OtpChallenge>("/api/v1/auth/send-otp", {
    method: "POST",
    body: { phoneNumber },
  });
}

export function verifyOtp(phoneNumber: string, otp: string) {
  return apiRequest<OtpVerification>("/api/v1/auth/verify-otp", {
    method: "POST",
    body: { phoneNumber, otp },
  });
}

export function getUserProfile(
  firebaseUser: FirebaseAuthUser,
): Promise<UserProfile> {
  const existingRequest = profileRequests.get(firebaseUser.uid);
  if (existingRequest) {
    return existingRequest;
  }

  const request = apiRequest<UserProfile>("/api/v1/users/me", {
    firebaseUser,
  }).finally(() => {
    profileRequests.delete(firebaseUser.uid);
  });
  profileRequests.set(firebaseUser.uid, request);
  return request;
}

export function getRetryAfterSeconds(error: unknown): number | undefined {
  return error instanceof ApiError ? error.retryAfterSeconds : undefined;
}

export { ApiError };
