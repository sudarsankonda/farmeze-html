import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthGuard } from "../../components/auth/AuthGuard";
import { AuthProvider, useAuth } from "./AuthProvider";
import { ApiError, type FirebaseAuthUser } from "./types";

const mocks = vi.hoisted(() => ({
  auth: {
    currentUser: null as FirebaseAuthUser | null,
  },
  initializeFirebaseAuth: vi.fn(),
  onAuthStateChanged: vi.fn(),
  signInWithCustomToken: vi.fn(),
  signOut: vi.fn(),
  getUserProfile: vi.fn(),
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: mocks.onAuthStateChanged,
  signInWithCustomToken: mocks.signInWithCustomToken,
  signOut: mocks.signOut,
}));

vi.mock("./firebase.client", () => ({
  initializeFirebaseAuth: mocks.initializeFirebaseAuth,
}));

vi.mock("./api", () => ({
  getUserProfile: mocks.getUserProfile,
  requestOtp: mocks.requestOtp,
  verifyOtp: mocks.verifyOtp,
}));

function createUser(uid = "user-1") {
  return {
    uid,
    getIdToken: vi.fn().mockResolvedValue("id-token"),
  } satisfies FirebaseAuthUser;
}

function createProfile(
  overrides: Partial<{
    id: string;
    role: "USER" | "ADMIN";
    status: "ACTIVE" | "BLOCKED";
  }> = {},
) {
  return {
    id: "user-1",
    phoneNumber: "+919876543210",
    fullName: "Test Farmer",
    businessName: null,
    village: null,
    mandal: null,
    district: null,
    state: null,
    pincode: null,
    profileImageUrl: null,
    sharePhoneNumberOnListings: false,
    phoneVerified: true,
    role: "USER" as const,
    status: "ACTIVE" as const,
    ...overrides,
  };
}

let emitAuthState: ((user: FirebaseAuthUser | null) => void) | undefined;

function AuthProbe() {
  const auth = useAuth();
  const [result, setResult] = useState("");
  return (
    <>
      <output>
        {auth.loading
          ? "loading"
          : auth.isAuthenticated
            ? `active:${auth.profile?.role}`
            : `signed-out:${auth.authIssue ?? "none"}`}
      </output>
      <button
        onClick={() => {
          void auth
            .loginWithOtp("+919876543210", "123456")
            .then(() => setResult("login-success"))
            .catch(() => setResult("login-failed"));
        }}
        type="button"
      >
        Run login
      </button>
      <button
        onClick={() => {
          void auth.logout().then(
            () => setResult("logout-success"),
            () => setResult("logout-failed"),
          );
        }}
        type="button"
      >
        Run logout
      </button>
      <output>{result}</output>
    </>
  );
}

function renderProvider(initialPath = "/") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<AuthProbe />} />
          <Route
            path="/account"
            element={
              <AuthGuard>
                <p>Customer account</p>
              </AuthGuard>
            }
          />
          <Route
            path="/admin"
            element={
              <AuthGuard adminOnly>
                <p>Admin content</p>
              </AuthGuard>
            }
          />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  emitAuthState = undefined;
  mocks.auth.currentUser = null;
  mocks.initializeFirebaseAuth.mockResolvedValue(mocks.auth);
  mocks.onAuthStateChanged.mockImplementation((_auth, callback) => {
    emitAuthState = callback;
    callback(mocks.auth.currentUser);
    return vi.fn();
  });
  mocks.signOut.mockImplementation(async () => {
    mocks.auth.currentUser = null;
    emitAuthState?.(null);
  });
  mocks.getUserProfile.mockResolvedValue(createProfile());
  mocks.verifyOtp.mockResolvedValue({
    customToken: "custom-token",
    userId: "user-1",
    phoneNumber: "+919876543210",
    role: "USER",
    status: "ACTIVE",
  });
});

describe("authentication provider and route guards", () => {
  it("restores an active Firebase session by loading its profile", async () => {
    const user = createUser();
    mocks.auth.currentUser = user;
    mocks.getUserProfile.mockResolvedValue(createProfile());

    renderProvider();

    expect(await screen.findByText("active:USER")).toBeTruthy();
    expect(mocks.getUserProfile).toHaveBeenCalledWith(user);
  });

  it("signs in with the custom token, checks UID and loads profile before authenticating", async () => {
    const user = createUser();
    mocks.signInWithCustomToken.mockImplementation(async () => {
      mocks.auth.currentUser = user;
      emitAuthState?.(user);
      return { user };
    });
    mocks.getUserProfile.mockResolvedValue(createProfile());

    renderProvider();
    fireEvent.click(await screen.findByRole("button", { name: "Run login" }));

    expect(await screen.findByText("active:USER")).toBeTruthy();
    expect(mocks.signInWithCustomToken).toHaveBeenCalledWith(
      mocks.auth,
      "custom-token",
    );
    expect(user.getIdToken).toHaveBeenCalled();
    await waitFor(() => expect(mocks.getUserProfile).toHaveBeenCalled());
    expect(await screen.findByText("login-success")).toBeTruthy();
  });

  it("rejects a custom-token UID mismatch and clears the partial Firebase session", async () => {
    const wrongUser = createUser("different-user");
    mocks.signInWithCustomToken.mockImplementation(async () => {
      mocks.auth.currentUser = wrongUser;
      emitAuthState?.(wrongUser);
      return { user: wrongUser };
    });

    renderProvider();
    fireEvent.click(await screen.findByRole("button", { name: "Run login" }));

    expect(await screen.findByText("login-failed")).toBeTruthy();
    expect(mocks.getUserProfile).not.toHaveBeenCalled();
    expect(mocks.signOut).toHaveBeenCalledWith(mocks.auth);
  });

  it("clears a blocked restored session and preserves a safe blocked status", async () => {
    const user = createUser();
    mocks.auth.currentUser = user;
    mocks.getUserProfile.mockRejectedValue(new ApiError(403, "http"));

    renderProvider();

    expect(await screen.findByText("signed-out:blocked")).toBeTruthy();
    expect(mocks.signOut).toHaveBeenCalledWith(mocks.auth);
  });

  it("clears a restored session when the profile identity does not match Firebase", async () => {
    const user = createUser();
    mocks.auth.currentUser = user;
    mocks.getUserProfile.mockResolvedValue(createProfile({ id: "another-user" }));

    renderProvider();

    expect(await screen.findByText("signed-out:unavailable")).toBeTruthy();
    expect(mocks.signOut).toHaveBeenCalledWith(mocks.auth);
  });

  it("logs out through Firebase and removes the current profile", async () => {
    const user = createUser();
    mocks.auth.currentUser = user;
    mocks.getUserProfile.mockResolvedValue(createProfile());

    renderProvider();
    expect(await screen.findByText("active:USER")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Run logout" }));

    expect(await screen.findByText("signed-out:none")).toBeTruthy();
    expect(mocks.signOut).toHaveBeenCalledWith(mocks.auth);
  });

  it("redirects signed-out users to login without rendering protected content", async () => {
    renderProvider("/account");

    expect(await screen.findByText("Login page")).toBeTruthy();
    expect(screen.queryByText("Customer account")).toBeNull();
  });

  it("never renders admin content for an active USER profile", async () => {
    const user = createUser();
    mocks.auth.currentUser = user;
    mocks.getUserProfile.mockResolvedValue(createProfile());

    renderProvider("/admin");

    expect(await screen.findByText("Customer account")).toBeTruthy();
    expect(screen.queryByText("Admin content")).toBeNull();
  });

  it("does not render a protected page while the restored profile is pending", async () => {
    const user = createUser();
    let resolveProfile: ((value: ReturnType<typeof createProfile>) => void) | undefined;
    mocks.auth.currentUser = user;
    mocks.getUserProfile.mockReturnValue(
      new Promise((resolve) => {
        resolveProfile = resolve;
      }),
    );

    renderProvider("/account");

    expect(screen.getByText("Restoring your FarmEZE session…")).toBeTruthy();
    expect(screen.queryByText("Customer account")).toBeNull();
    await act(async () => {
      resolveProfile?.(createProfile());
    });
    expect(await screen.findByText("Customer account")).toBeTruthy();
  });

  it("allows an active ADMIN profile to enter the admin route", async () => {
    const user = createUser();
    mocks.auth.currentUser = user;
    mocks.getUserProfile.mockResolvedValue(
      createProfile({ role: "ADMIN" }),
    );

    renderProvider("/admin");

    expect(await screen.findByText("Admin content")).toBeTruthy();
  });
});
