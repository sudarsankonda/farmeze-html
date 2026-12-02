export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface OtpChallenge {
  expiresAt: string;
  resendAvailableAt: string;
}

export interface OtpVerification {
  customToken: string;
  userId: string;
  phoneNumber: string;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "BLOCKED";
}

export interface UserProfile {
  id: string;
  phoneNumber: string;
  fullName: string | null;
  businessName: string | null;
  village: string | null;
  mandal: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  profileImageUrl: string | null;
  sharePhoneNumberOnListings: boolean;
  phoneVerified: boolean;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "BLOCKED";
}

export interface FirebaseAuthUser {
  uid: string;
  getIdToken(forceRefresh?: boolean): Promise<string>;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: "http" | "network" | "configuration" | "invalid-response",
    readonly retryAfterSeconds?: number,
  ) {
    super(code === "network" ? "Network request failed" : "API request failed");
    this.name = "ApiError";
  }
}

export interface AuthContextValue {
  firebaseUser: FirebaseAuthUser | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  authIssue: "blocked" | "unavailable" | "configuration" | null;
  requestOtp(phoneNumber: string): Promise<OtpChallenge>;
  loginWithOtp(phoneNumber: string, otp: string): Promise<void>;
  logout(): Promise<void>;
  refreshProfile(): Promise<void>;
}
