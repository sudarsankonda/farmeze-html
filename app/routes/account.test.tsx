import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getMyListings, ApiError } from "../lib/auth/api";
import type { UserProfile } from "../lib/auth/types";
import AccountPage from "./account";

const authMock = vi.hoisted(() => ({
  getMyListings: vi.fn(),
  context: {
    firebaseUser: null as null | {
      uid: string;
      getIdToken(forceRefresh?: boolean): Promise<string>;
    },
    profile: null as UserProfile | null,
    loading: false,
    isAuthenticated: true,
    authIssue: null as "blocked" | "unavailable" | "configuration" | null,
    refreshProfile: vi.fn(),
  },
}));

vi.mock("../lib/auth/AuthProvider", () => ({
  useAuth: () => authMock.context,
}));

vi.mock("../lib/auth/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/auth/api")>()),
  getMyListings: authMock.getMyListings,
}));

function renderAccount(path = "/account/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AccountPage />} path="/account" />
        <Route element={<p>Admin destination</p>} path="/admin" />
        <Route element={<p>Login destination</p>} path="/login" />
      </Routes>
    </MemoryRouter>,
  );
}

function profile(role: UserProfile["role"] = "USER"): UserProfile {
  return {
    id: "user-1",
    phoneNumber: "+919876543210",
    fullName: "Test Farmer",
    businessName: "Green Farm",
    village: "Rampur",
    mandal: null,
    district: "Nalgonda",
    state: "Telangana",
    pincode: null,
    profileImageUrl: null,
    sharePhoneNumberOnListings: false,
    phoneVerified: true,
    role,
    status: "ACTIVE",
  };
}

const emptyPage = {
  content: [],
  number: 0,
  totalPages: 0,
  last: true,
  totalElements: 0,
  empty: true,
};

beforeEach(() => {
  authMock.context.profile = profile();
  authMock.context.firebaseUser = {
    uid: "user-1",
    getIdToken: vi.fn().mockResolvedValue("token"),
  };
  vi.mocked(getMyListings).mockReset().mockResolvedValue(emptyPage);
});

describe("customer dashboard", () => {
  it("renders the signed-in profile and recent backend listings", async () => {
    vi.mocked(getMyListings).mockResolvedValue({
      ...emptyPage,
      content: [
        {
          id: "listing-1",
          farmerId: "user-1",
          listingType: "SELL",
          cropName: "Rice",
          variety: null,
          quantity: 12,
          unit: "QUINTAL",
          expectedPrice: 2200,
          priceUnit: "QUINTAL",
          harvestDate: "2026-12-15",
          district: "Nalgonda",
          description: null,
          status: "ACTIVE",
          createdAt: "2026-12-01T10:00:00Z",
          updatedAt: "2026-12-01T10:00:00Z",
          state: "Telangana",
          latitude: null,
          longitude: null,
          distanceKm: null,
        },
      ],
      totalElements: 1,
      empty: false,
    });

    renderAccount();

    expect(await screen.findByRole("heading", { name: "Welcome, Test Farmer" })).toBeTruthy();
    expect(screen.getByText("+919876543210")).toBeTruthy();
    expect(await screen.findByRole("heading", { name: "Rice" })).toBeTruthy();
    expect(screen.getByText("1 total listing")).toBeTruthy();
    expect(getMyListings).toHaveBeenCalledWith(authMock.context.firebaseUser, 0, 3);
    expect(screen.getByRole("link", { name: /Create Listing/ }).getAttribute("href")).toBe(
      "/account/listings/new/",
    );
  });

  it("shows a real empty state when the current user has no listings", async () => {
    renderAccount();

    expect(await screen.findByText("You haven’t created any listings yet.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Create your first listing" })).toBeTruthy();
  });

  it("surfaces API errors and lets the user retry", async () => {
    vi.mocked(getMyListings)
      .mockRejectedValueOnce(new ApiError(503, "http"))
      .mockResolvedValueOnce(emptyPage);
    renderAccount();

    expect((await screen.findByRole("alert")).textContent).toContain(
      "We couldn't load your listings. Please try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(getMyListings).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("You haven’t created any listings yet.")).toBeTruthy();
  });

  it("redirects signed-out visitors", async () => {
    authMock.context.firebaseUser = null;
    renderAccount();
    expect(await screen.findByText("Login destination")).toBeTruthy();
  });

  it("renders the customer dashboard for admins", async () => {
    authMock.context.firebaseUser = {
      uid: "user-1",
      getIdToken: vi.fn().mockResolvedValue("token"),
    };
    authMock.context.profile = profile("ADMIN");
    renderAccount();
    expect(await screen.findByRole("heading", { name: "Welcome, Test Farmer" })).toBeTruthy();
    expect(screen.queryByText("Admin destination")).toBeNull();
  });
});
