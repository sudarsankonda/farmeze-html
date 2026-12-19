import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  createProduceListing,
  createProduceEnquiry,
  submitContact,
  deleteListingImage,
  getMyEnquiries,
  getProduceEnquiry,
  getReceivedEnquiries,
  getListingImages,
  getMyListings,
  getListingImageUrl,
  getUserProfile,
  requestOtp,
  uploadListingImage,
  updateUserProfile,
  updateProduceEnquiryStatus,
  verifyOtp,
} from "./api";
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

  it("submits a public contact request through the configured API", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(successResponse("OK"));

    await expect(
      submitContact({
        name: "Visitor Name",
        email: "visitor@example.test",
        subject: "FarmEZE enquiry",
        message: "Please tell me more about FarmEZE.",
        website: "",
      }),
    ).resolves.toBe("OK");

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe("https://api.example.test/api/v1/contact");
    expect(options?.method).toBe("POST");
    expect(new Headers(options?.headers).get("Authorization")).toBeNull();
    expect(JSON.parse(String(options?.body))).toEqual({
      name: "Visitor Name",
      email: "visitor@example.test",
      subject: "FarmEZE enquiry",
      message: "Please tell me more about FarmEZE.",
      website: "",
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

  it("sends Idempotency-Key and the exact payload for listing creation", async () => {
    const user = createUser();
    vi.mocked(fetch).mockResolvedValueOnce(
      successResponse({ id: "listing-1" }),
    );

    await expect(
      createProduceListing(
        user,
        {
          listingType: "SELL",
          cropName: "Rice",
          variety: "Sona",
          quantity: 10,
          unit: "QUINTAL",
          expectedPrice: 2200,
          priceUnit: "QUINTAL",
          harvestDate: "2026-12-10",
          district: "Nalgonda",
          description: "Fresh rice",
          category: "Grains",
          state: "Telangana",
          latitude: null,
          longitude: null,
        },
        "listing-key",
      ),
    ).resolves.toMatchObject({ id: "listing-1" });

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe("https://api.example.test/api/v1/listings");
    expect(options?.method).toBe("POST");
    expect(new Headers(options?.headers).get("Idempotency-Key")).toBe("listing-key");
    expect(JSON.parse(String(options?.body))).toMatchObject({
      listingType: "SELL",
      cropName: "Rice",
      quantity: 10,
    });
  });

  it("uses the current-user listings and profile-update contracts", async () => {
    const user = createUser();
    const page = {
      content: [],
      number: 0,
      totalPages: 0,
      last: true,
      totalElements: 0,
      empty: true,
    };
    vi.mocked(fetch)
      .mockResolvedValueOnce(successResponse(page))
      .mockResolvedValueOnce(successResponse({ id: "user-1" }));

    await expect(getMyListings(user, 2, 20)).resolves.toEqual(page);
    await updateUserProfile(user, {
      fullName: "A Farmer",
      businessName: null,
      village: null,
      mandal: null,
      district: null,
      state: null,
      pincode: null,
      profileImageUrl: null,
      sharePhoneNumberOnListings: false,
    });

    const [listingsCall, profileCall] = vi.mocked(fetch).mock.calls;
    expect(listingsCall[0]).toBe(
      "https://api.example.test/api/v1/listings/my?page=2&size=20&sort=createdAt%2Cdesc",
    );
    expect(new Headers(listingsCall[1]?.headers).get("Authorization")).toBe(
      "Bearer id-token",
    );
    expect(profileCall[0]).toBe("https://api.example.test/api/v1/users/me");
    expect(profileCall[1]?.method).toBe("PUT");
    expect(JSON.parse(String(profileCall[1]?.body))).toMatchObject({
      fullName: "A Farmer",
      sharePhoneNumberOnListings: false,
    });
  });

  it("uses the listing image list, multipart upload, and owner delete contracts", async () => {
    const user = createUser();
    const image = new File(["image bytes"], "rice.jpg", { type: "image/jpeg" });
    const imageResponse = {
      imageId: "image-1",
      listingId: "listing-1",
      displayOrder: 0,
      contentType: "image/jpeg",
      fileSize: image.size,
      createdAt: "2026-12-01T10:00:00Z",
      imageUrl: "/api/v1/listings/listing-1/images/image-1",
    };
    vi.mocked(fetch)
      .mockResolvedValueOnce(successResponse([imageResponse]))
      .mockResolvedValueOnce(successResponse(imageResponse))
      .mockResolvedValueOnce(successResponse(null));

    await expect(getListingImages("listing-1")).resolves.toEqual([imageResponse]);
    await expect(uploadListingImage(user, "listing-1", image)).resolves.toEqual(imageResponse);
    await expect(deleteListingImage(user, "listing-1", "image-1")).resolves.toBeNull();

    const [listCall, uploadCall, deleteCall] = vi.mocked(fetch).mock.calls;
    expect(listCall[0]).toBe("https://api.example.test/api/v1/listings/listing-1/images");
    expect(uploadCall[0]).toBe("https://api.example.test/api/v1/listings/listing-1/images");
    expect(uploadCall[1]?.method).toBe("POST");
    expect(new Headers(uploadCall[1]?.headers).get("Authorization")).toBe("Bearer id-token");
    expect(new Headers(uploadCall[1]?.headers).has("Content-Type")).toBe(false);
    expect((uploadCall[1]?.body as FormData).get("image")).toBe(image);
    expect(deleteCall[0]).toBe(
      "https://api.example.test/api/v1/listings/listing-1/images/image-1",
    );
    expect(deleteCall[1]?.method).toBe("DELETE");
    expect(new Headers(deleteCall[1]?.headers).get("Authorization")).toBe("Bearer id-token");
    expect(getListingImageUrl(imageResponse.imageUrl)).toBe(
      "https://api.example.test/api/v1/listings/listing-1/images/image-1",
    );
  });

  it("uses the authenticated create, paginated list, detail, and status enquiry contracts", async () => {
    const user = createUser();
    const enquiry = {
      id: "enquiry-1",
      listingId: "listing-1",
      cropName: "Rice",
      variety: "Sona Masuri",
      buyerId: "buyer-1",
      buyerDisplayName: null,
      farmerId: "farmer-1",
      requestedQuantity: 2.5,
      unit: "QUINTAL",
      message: "Interested in this crop.",
      status: "PENDING",
      createdAt: "2026-12-01T10:00:00Z",
      updatedAt: "2026-12-01T10:00:00Z",
    };
    const page = {
      content: [enquiry],
      number: 0,
      totalPages: 1,
      totalElements: 1,
      last: true,
    };
    vi.mocked(fetch)
      .mockResolvedValueOnce(successResponse(enquiry))
      .mockResolvedValueOnce(successResponse(page))
      .mockResolvedValueOnce(successResponse(page))
      .mockResolvedValueOnce(successResponse(enquiry))
      .mockResolvedValueOnce(successResponse({ ...enquiry, status: "ACCEPTED" }));

    await expect(
      createProduceEnquiry(user, {
        listingId: "listing-1",
        requestedQuantity: 2.5,
        unit: "QUINTAL",
        message: "Interested in this crop.",
      }, "enquiry-key"),
    ).resolves.toEqual(enquiry);
    await expect(getMyEnquiries(user, 1, 10)).resolves.toEqual(page);
    await expect(getReceivedEnquiries(user)).resolves.toEqual(page);
    await expect(getProduceEnquiry(user, "enquiry-1")).resolves.toEqual(enquiry);
    await expect(
      updateProduceEnquiryStatus(user, "enquiry-1", "ACCEPTED"),
    ).resolves.toMatchObject({ status: "ACCEPTED" });

    const calls = vi.mocked(fetch).mock.calls;
    expect(calls.map(([url]) => url)).toEqual([
      "https://api.example.test/api/v1/enquiries",
      "https://api.example.test/api/v1/enquiries/my?page=1&size=10&sort=createdAt%2Cdesc",
      "https://api.example.test/api/v1/enquiries/received?page=0&size=20&sort=createdAt%2Cdesc",
      "https://api.example.test/api/v1/enquiries/enquiry-1",
      "https://api.example.test/api/v1/enquiries/enquiry-1/status",
    ]);
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({
      listingId: "listing-1",
      requestedQuantity: 2.5,
      unit: "QUINTAL",
      message: "Interested in this crop.",
    });
    expect(calls[4][1]?.method).toBe("PATCH");
    expect(JSON.parse(String(calls[4][1]?.body))).toEqual({ status: "ACCEPTED" });
    expect(new Headers(calls[0][1]?.headers).get("Idempotency-Key")).toBe("enquiry-key");
    for (const [, options] of calls) {
      expect(new Headers(options?.headers).get("Authorization")).toBe("Bearer id-token");
    }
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

  it("clears the Firebase session on a mutation 401 without retrying it", async () => {
    const user = createUser();
    authMock.signOut.mockClear();
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 401 }));

    await expect(
      updateUserProfile(user, {
        fullName: null,
        businessName: null,
        village: null,
        mandal: null,
        district: null,
        state: null,
        pincode: null,
        profileImageUrl: null,
        sharePhoneNumberOnListings: false,
      }),
    ).rejects.toMatchObject({ status: 401 });
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
    expect(user.getIdToken).toHaveBeenCalledTimes(1);
    expect(authMock.signOut).toHaveBeenCalledTimes(1);
  });
});
