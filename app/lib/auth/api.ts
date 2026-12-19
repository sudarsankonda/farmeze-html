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
  allowNullData?: boolean;
  firebaseUser?: FirebaseAuthUser;
  idempotencyKey?: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
}

const profileRequests = new Map<string, Promise<UserProfile>>();

export interface Listing {
  id: string;
  farmerId: string | null;
  listingType: "SELL" | "BUY";
  cropName: string;
  variety: string | null;
  quantity: number;
  unit: "KG" | "QUINTAL" | "TONNE";
  expectedPrice: number | null;
  priceUnit: string | null;
  harvestDate: string;
  district: string;
  description: string | null;
  status: "ACTIVE" | "SOLD" | "INACTIVE";
  createdAt: string;
  updatedAt: string;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
}

export interface ListingPage {
  content: Listing[];
  number: number;
  totalPages: number;
  last: boolean;
  first?: boolean;
  totalElements: number;
  empty: boolean;
}

export interface ListingDetail {
  id: string;
  farmerId: string | null;
  listingType: "SELL" | "BUY";
  cropName: string;
  category: string | null;
  variety: string | null;
  quantity: number;
  unit: Listing["unit"];
  expectedPrice: number | null;
  priceUnit: string | null;
  harvestDate: string;
  district: string;
  state: string | null;
  description: string | null;
  status: Listing["status"];
  createdAt: string;
  updatedAt: string;
  seller: {
    sellerId: string;
    sellerName: string | null;
    businessName: string | null;
    profilePhotoUrl: string | null;
    mobileNumber: string | null;
    location: string | null;
  };
}

export interface ListingImage {
  imageId: string;
  listingId: string;
  displayOrder: number;
  contentType: string;
  fileSize: number;
  createdAt: string;
  imageUrl: string;
}

export interface UserProfileUpdate {
  fullName: string | null;
  businessName: string | null;
  village: string | null;
  mandal: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  profileImageUrl: string | null;
  sharePhoneNumberOnListings: boolean;
}

export interface ProduceListingCreate {
  listingType: "SELL" | "BUY";
  cropName: string;
  variety: string | null;
  quantity: number;
  unit: Listing["unit"];
  expectedPrice: number | null;
  priceUnit: string | null;
  harvestDate: string;
  district: string;
  description: string | null;
  category: string | null;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
}

export type ProduceListingUpdate = Omit<ProduceListingCreate, "listingType">;

export type ProduceEnquiryStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "CLOSED";

export interface ProduceEnquiry {
  id: string;
  listingId: string;
  cropName: string;
  variety: string | null;
  buyerId: string;
  buyerDisplayName: string | null;
  farmerId: string;
  requestedQuantity: number;
  unit: Listing["unit"];
  message: string | null;
  status: ProduceEnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProduceEnquiryPage {
  content: ProduceEnquiry[];
  number: number;
  totalPages: number;
  totalElements: number;
  last: boolean;
  first?: boolean;
  empty?: boolean;
}

export interface CreateProduceEnquiry {
  listingId: string;
  requestedQuantity: number;
  unit: Listing["unit"];
  message?: string | null;
}

export interface ContactSubmission {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  website?: string;
}

function apiUrl(path: string) {
  const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
  if (!baseUrl) {
    throw new ApiError(0, "configuration");
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl.replace(/\/+$/, "")}${normalizedPath}`;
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
  if (options.idempotencyKey) {
    baseHeaders.set("Idempotency-Key", options.idempotencyKey);
  }
  const formBody =
    typeof FormData !== "undefined" && options.body instanceof FormData
      ? options.body
      : null;
  const isFormData = formBody !== null;
  const requestBody: BodyInit | undefined =
    options.body === undefined
      ? undefined
      : formBody ?? JSON.stringify(options.body);
  if (options.body !== undefined && !isFormData) {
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
      body: requestBody,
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
  } else if (response.status === 401 && options.firebaseUser) {
    await clearFailedSession(options.firebaseUser);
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
  if (
    !envelope.success ||
    envelope.data === undefined ||
    (envelope.data === null && !options.allowNullData)
  ) {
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

export function submitContact(contact: ContactSubmission) {
  return apiRequest<string>("/api/v1/contact", {
    method: "POST",
    body: contact,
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

export function updateUserProfile(
  firebaseUser: FirebaseAuthUser,
  profile: UserProfileUpdate,
): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/users/me", {
    firebaseUser,
    method: "PUT",
    body: profile,
  });
}

export function getMyListings(
  firebaseUser: FirebaseAuthUser,
  page = 0,
  size = 20,
): Promise<ListingPage> {
  const query = new URLSearchParams({
    page: String(page),
    size: String(size),
    sort: "createdAt,desc",
  });
  return apiRequest<ListingPage>(`/api/v1/listings/my?${query}`, {
    firebaseUser,
  });
}

export function getMarketplaceListings(
  page = 0,
  size = 12,
): Promise<ListingPage> {
  const query = new URLSearchParams({
    page: String(page),
    size: String(size),
    sortBy: "createdAt",
    sortDirection: "DESC",
  });
  return apiRequest<ListingPage>(`/api/v1/listings?${query}`);
}

export function getListingDetail(id: string): Promise<ListingDetail> {
  return apiRequest<ListingDetail>(
    `/api/v1/listings/${encodeURIComponent(id)}`,
  );
}

export function getListingImages(
  id: string,
  firebaseUser?: FirebaseAuthUser,
): Promise<ListingImage[]> {
  return apiRequest<ListingImage[]>(
    `/api/v1/listings/${encodeURIComponent(id)}/images`,
    firebaseUser ? { firebaseUser } : undefined,
  );
}

export function getListingImageUrl(imageUrl: string): string {
  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }
  return apiUrl(imageUrl);
}

export function uploadListingImage(
  firebaseUser: FirebaseAuthUser,
  listingId: string,
  image: File,
): Promise<ListingImage> {
  const body = new FormData();
  body.append("image", image);
  return apiRequest<ListingImage>(
    `/api/v1/listings/${encodeURIComponent(listingId)}/images`,
    {
      firebaseUser,
      method: "POST",
      body,
    },
  );
}

export function deleteListingImage(
  firebaseUser: FirebaseAuthUser,
  listingId: string,
  imageId: string,
): Promise<null> {
  return apiRequest<null>(
    `/api/v1/listings/${encodeURIComponent(listingId)}/images/${encodeURIComponent(imageId)}`,
    {
      firebaseUser,
      method: "DELETE",
      allowNullData: true,
    },
  );
}

export function createProduceListing(
  firebaseUser: FirebaseAuthUser,
  listing: ProduceListingCreate,
  idempotencyKey?: string,
): Promise<Listing> {
  return apiRequest<Listing>("/api/v1/listings", {
    firebaseUser,
    method: "POST",
    body: listing,
    idempotencyKey,
  });
}

export function updateProduceListing(
  firebaseUser: FirebaseAuthUser,
  id: string,
  listing: ProduceListingUpdate,
): Promise<Listing> {
  return apiRequest<Listing>(
    `/api/v1/listings/${encodeURIComponent(id)}`,
    {
      firebaseUser,
      method: "PUT",
      body: listing,
    },
  );
}

export function changeProduceListingStatus(
  firebaseUser: FirebaseAuthUser,
  id: string,
  status: Listing["status"],
): Promise<Listing> {
  return apiRequest<Listing>(
    `/api/v1/listings/${encodeURIComponent(id)}/status`,
    {
      firebaseUser,
      method: "PATCH",
      body: { status },
    },
  );
}

export function createProduceEnquiry(
  firebaseUser: FirebaseAuthUser,
  enquiry: CreateProduceEnquiry,
  idempotencyKey?: string,
): Promise<ProduceEnquiry> {
  return apiRequest<ProduceEnquiry>("/api/v1/enquiries", {
    firebaseUser,
    method: "POST",
    body: enquiry,
    idempotencyKey,
  });
}

function enquiryPageUrl(path: "my" | "received", page: number, size: number) {
  const query = new URLSearchParams({
    page: String(page),
    size: String(size),
    sort: "createdAt,desc",
  });
  return `/api/v1/enquiries/${path}?${query}`;
}

export function getMyEnquiries(
  firebaseUser: FirebaseAuthUser,
  page = 0,
  size = 20,
): Promise<ProduceEnquiryPage> {
  return apiRequest<ProduceEnquiryPage>(enquiryPageUrl("my", page, size), {
    firebaseUser,
  });
}

export function getReceivedEnquiries(
  firebaseUser: FirebaseAuthUser,
  page = 0,
  size = 20,
): Promise<ProduceEnquiryPage> {
  return apiRequest<ProduceEnquiryPage>(
    enquiryPageUrl("received", page, size),
    { firebaseUser },
  );
}

export function getProduceEnquiry(
  firebaseUser: FirebaseAuthUser,
  id: string,
): Promise<ProduceEnquiry> {
  return apiRequest<ProduceEnquiry>(
    `/api/v1/enquiries/${encodeURIComponent(id)}`,
    { firebaseUser },
  );
}

export function updateProduceEnquiryStatus(
  firebaseUser: FirebaseAuthUser,
  id: string,
  status: ProduceEnquiryStatus,
): Promise<ProduceEnquiry> {
  return apiRequest<ProduceEnquiry>(
    `/api/v1/enquiries/${encodeURIComponent(id)}/status`,
    {
      firebaseUser,
      method: "PATCH",
      body: { status },
    },
  );
}

export function getRetryAfterSeconds(error: unknown): number | undefined {
  return error instanceof ApiError ? error.retryAfterSeconds : undefined;
}

export { ApiError };
