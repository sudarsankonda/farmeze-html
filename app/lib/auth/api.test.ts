import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, getUserProfile, requestOtp, verifyOtp } from "./api";
import type { FirebaseAuthUser } from "./types";

const authMock = vi.hoisted(() => ({
  initializeFirebaseAuth: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("./firebase.client", () => ({
  initializeFirebaseAuth: authMock.initializeFirebaseAuth,
}));

vi.mock("firebase/auth", () => ({
  signOut: authMock.signOut,
}));

function successResponse<T>(data: T) {
  return new Response(
    JSON.stringify({
      success: true,
      message: "OK",
      data,
      timestamp: new Date().toISOString(),
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

function createUser(uid = "user-1") {
  return {
    uid,
    getIdToken: vi.fn().mockResolvedValue("id-token"),
  } satisfies FirebaseAuthUser;
}

describe("auth API client", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test/");
    vi.stubGlobal("fetch", vi.fn());
    authMock.initializeFirebaseAuth.mockResolvedValue({
      currentUser: { uid: "user-1" },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("uses the backend OTP contracts without sending a role", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(successResponse({ expiresAt: "expiry", resendAvailableAt: "resend" }))
      .mockResolvedValueOnce(
        successResponse({
          customToken: "custom-token",
          userId: "user-1",
          phoneNumber: "+919876543210",
          role: "USER",
          status: "ACTIVE",
        }),
      );

    await expect(requestOtp("+919876543210")).resolves.toEqual({
      expiresAt: "expiry",
      resendAvailableAt: "resend",
    });
    await expect(verifyOtp("+919876543210", "123456")).resolves.toMatchObject({
      customToken: "custom-token",
      userId: "user-1",
    });

    const calls = vi.mocked(fetch).mock.calls;
    expect(calls[0][0]).toBe("https://api.example.test/api/v1/auth/send-otp");
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({
      phoneNumber: "+919876543210",
    });
    expect(JSON.parse(String(calls[1][1]?.body))).toEqual({
      phoneNumber: "+919876543210",
      otp: "123456",
    });
  });

  it("adds the current ID token and retries a profile 401 only once", async () => {
    const user = createUser();
    user.getIdToken = vi
      .fn()
      .mockResolvedValueOnce("expired-token")
      .mockResolvedValueOnce("refreshed-token");
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        successResponse({
          id: "user-1",
          phoneNumber: "+919876543210",
          fullName: null,
          businessName: null,
          village: null,
          mandal: null,
          district: null,
          state: null,
          pincode: null,
          profileImageUrl: null,
          sharePhoneNumberOnListings: false,
          phoneVerified: true,
          role: "USER",
          status: "ACTIVE",
        }),
      );

    await expect(getUserProfile(user)).resolves.toMatchObject({ id: "user-1" });
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(2);
    expect(
      new Headers(vi.mocked(fetch).mock.calls[0][1]?.headers).get("Authorization"),
    ).toBe("Bearer expired-token");
    expect(
      new Headers(vi.mocked(fetch).mock.calls[1][1]?.headers).get("Authorization"),
    ).toBe("Bearer refreshed-token");
    expect(user.getIdToken).toHaveBeenNthCalledWith(2, true);
  });

  it("does not refresh or retry a 403 and surfaces 429 Retry-After", async () => {
    const user = createUser();
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 403 }));
    await expect(getUserProfile(user)).rejects.toMatchObject({
      status: 403,
      retryAfterSeconds: undefined,
    });
    expect(user.getIdToken).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);

    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(null, {
        status: 429,
        headers: { "Retry-After": "37" },
      }),
    );
    await expect(requestOtp("+919876543210")).rejects.toMatchObject({
      status: 429,
      retryAfterSeconds: 37,
    });
  });

  it("deduplicates concurrent profile requests for the same Firebase user", async () => {
    const user = createUser();
    vi.mocked(fetch).mockResolvedValue(
      successResponse({ id: "user-1" }),
    );

    const [first, second] = await Promise.all([
      getUserProfile(user),
      getUserProfile(user),
    ]);

    expect(first).toEqual(second);
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
  });

  it("clears the Firebase session after the single refreshed-token retry also returns 401", async () => {
    const user = createUser();
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));

    await expect(getUserProfile(user)).rejects.toBeInstanceOf(ApiError);
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(2);
    expect(authMock.signOut).toHaveBeenCalledTimes(1);
  });
});
