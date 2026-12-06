import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../lib/auth/api";
import type { UserProfile } from "../lib/auth/types";
import CreateListingPage from "./listing-form";

const apiMock = vi.hoisted(() => ({
  createProduceListing: vi.fn(),
  deleteListingImage: vi.fn(),
  updateProduceListing: vi.fn(),
  uploadListingImage: vi.fn(),
  context: {
    firebaseUser: {
      uid: "farmer-1",
      getIdToken: vi.fn().mockResolvedValue("id-token"),
    },
    profile: {
      id: "farmer-1",
      phoneNumber: "+919876543210",
      fullName: "Test Farmer",
      businessName: null,
      village: null,
      mandal: null,
      district: "Nalgonda",
      state: "Telangana",
      pincode: null,
      profileImageUrl: null,
      sharePhoneNumberOnListings: false,
      phoneVerified: true,
      role: "USER",
      status: "ACTIVE",
    } as UserProfile,
    loading: false,
    isAuthenticated: true,
    authIssue: null as "blocked" | "unavailable" | "configuration" | null,
    refreshProfile: vi.fn(),
  },
  calls: [] as string[],
}));

vi.mock("../lib/auth/AuthProvider", () => ({
  useAuth: () => apiMock.context,
}));

vi.mock("../lib/auth/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/auth/api")>()),
  createProduceListing: apiMock.createProduceListing,
  deleteListingImage: apiMock.deleteListingImage,
  updateProduceListing: apiMock.updateProduceListing,
  uploadListingImage: apiMock.uploadListingImage,
}));

function renderCreateListing() {
  return render(
    <MemoryRouter initialEntries={["/account/listings/new/"]}>
      <Routes>
        <Route element={<CreateListingPage />} path="/account/listings/new" />
        <Route element={<p>My listings destination</p>} path="/account/listings" />
      </Routes>
    </MemoryRouter>,
  );
}

function fillListingDetails() {
  fireEvent.change(screen.getByLabelText(/Crop or produce name/), {
    target: { value: "Rice" },
  });
  fireEvent.change(screen.getByLabelText("Quantity"), {
    target: { value: "10" },
  });
  fireEvent.change(screen.getByLabelText(/Expected price/), {
    target: { value: "12" },
  });
  fireEvent.change(screen.getByLabelText("Harvest date"), {
    target: { value: "2026-12-10" },
  });
}

beforeEach(() => {
  sessionStorage.clear();
  vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test/");
  apiMock.calls.length = 0;
  apiMock.createProduceListing.mockReset().mockImplementation(async () => {
    apiMock.calls.push("create");
    return { id: "listing-1" };
  });
  apiMock.updateProduceListing.mockReset().mockImplementation(async () => {
    apiMock.calls.push("update");
    return { id: "listing-1" };
  });
  apiMock.uploadListingImage.mockReset().mockImplementation(async () => {
    apiMock.calls.push("upload");
    return {
      imageId: "image-1",
      listingId: "listing-1",
      displayOrder: 0,
      contentType: "image/jpeg",
      fileSize: 4,
      createdAt: "2026-12-01T10:00:00Z",
      imageUrl: "/api/v1/listings/listing-1/images/image-1",
    };
  });
  apiMock.deleteListingImage.mockReset().mockResolvedValue(null);
});

describe("create listing images", () => {
  it("blocks rapid repeated create submissions before the pending request settles", async () => {
    let resolveCreate!: (value: { id: string }) => void;
    apiMock.createProduceListing.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCreate = resolve;
        }),
    );

    renderCreateListing();
    fillListingDetails();
    fireEvent.click(screen.getByRole("button", { name: "Create listing" }));
    fireEvent.click(screen.getByRole("button", { name: "Saving…" }));

    await waitFor(() => expect(apiMock.createProduceListing).toHaveBeenCalledTimes(1));
    resolveCreate({ id: "listing-1" });
  });

  it("creates the listing before uploading its selected image", async () => {
    renderCreateListing();
    fillListingDetails();
    const image = new File(["jpeg"], "rice.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByLabelText(/Add images/), {
      target: { files: [image] },
    });

    fireEvent.click(screen.getByRole("button", { name: "Create listing" }));

    expect(await screen.findByText("My listings destination")).toBeTruthy();
    expect(apiMock.calls).toEqual(["create", "upload"]);
    expect(apiMock.uploadListingImage).toHaveBeenCalledWith(
      apiMock.context.firebaseUser,
      "listing-1",
      image,
    );
  });

  it("keeps failed uploads retryable without creating a duplicate listing", async () => {
    apiMock.uploadListingImage
      .mockImplementationOnce(async () => {
        apiMock.calls.push("upload-failed");
        throw new ApiError(413, "http");
      })
      .mockImplementationOnce(async () => {
        apiMock.calls.push("upload-retried");
        return {
          imageId: "image-1",
          listingId: "listing-1",
          displayOrder: 0,
          contentType: "image/jpeg",
          fileSize: 4,
          createdAt: "2026-12-01T10:00:00Z",
          imageUrl: "/api/v1/listings/listing-1/images/image-1",
        };
      });

    renderCreateListing();
    fillListingDetails();
    fireEvent.change(screen.getByLabelText(/Add images/), {
      target: { files: [new File(["jpeg"], "rice.jpg", { type: "image/jpeg" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create listing" }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("maximum upload size of 2 MB");
    expect(screen.getByLabelText(/Crop or produce name/)).toHaveProperty("value", "Rice");

    fireEvent.click(screen.getByRole("button", { name: "Create listing" }));
    await waitFor(() => expect(screen.getByText("My listings destination")).toBeTruthy());
    expect(apiMock.calls).toEqual(["create", "upload-failed", "upload-retried"]);
    expect(apiMock.createProduceListing).toHaveBeenCalledTimes(1);
  });
});
