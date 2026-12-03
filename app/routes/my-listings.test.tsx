import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, type Listing } from "../lib/auth/api";
import MyListingsPage from "./my-listings";

const apiMock = vi.hoisted(() => ({
  changeProduceListingStatus: vi.fn(),
  getMyListings: vi.fn(),
  getListingDetail: vi.fn(),
  getListingImages: vi.fn(),
  updateProduceListing: vi.fn(),
  deleteListingImage: vi.fn(),
  uploadListingImage: vi.fn(),
}));

const authMock = vi.hoisted(() => ({
  context: {
    firebaseUser: {
      uid: "owner-1",
      getIdToken: vi.fn().mockResolvedValue("id-token"),
    },
    profile: {
      id: "owner-1",
      status: "ACTIVE",
      role: "USER",
    },
    loading: false,
    isAuthenticated: true,
    authIssue: null,
    refreshProfile: vi.fn(),
  },
}));

vi.mock("../lib/auth/AuthProvider", () => ({
  useAuth: () => authMock.context,
}));

vi.mock("../lib/auth/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/auth/api")>()),
  changeProduceListingStatus: apiMock.changeProduceListingStatus,
  getMyListings: apiMock.getMyListings,
  getListingDetail: apiMock.getListingDetail,
  getListingImages: apiMock.getListingImages,
  updateProduceListing: apiMock.updateProduceListing,
  deleteListingImage: apiMock.deleteListingImage,
  uploadListingImage: apiMock.uploadListingImage,
}));

function activeListing(status: Listing["status"] = "ACTIVE"): Listing {
  return {
    id: "listing-1",
    farmerId: "owner-1",
    listingType: "SELL",
    cropName: "Rice",
    variety: "Sona Masuri",
    quantity: 12,
    unit: "QUINTAL",
    expectedPrice: 2200,
    priceUnit: "QUINTAL",
    harvestDate: "2026-12-15",
    district: "Nalgonda",
    description: "Fresh harvested rice.",
    status,
    createdAt: "2026-12-01T10:00:00Z",
    updatedAt: "2026-12-01T10:00:00Z",
    state: "Telangana",
    latitude: null,
    longitude: null,
    distanceKm: null,
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/account/listings"]}>
      <Routes>
        <Route element={<MyListingsPage />} path="/account/listings" />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  apiMock.changeProduceListingStatus.mockReset();
  apiMock.getMyListings.mockReset();
  apiMock.getListingDetail.mockReset();
  apiMock.getListingImages.mockReset().mockResolvedValue([]);
  apiMock.updateProduceListing.mockReset();
  apiMock.deleteListingImage.mockReset();
  apiMock.uploadListingImage.mockReset();
});

describe("My Listings lifecycle management", () => {
  it("shows active and inactive backend statuses and an empty state", async () => {
    apiMock.getMyListings
      .mockResolvedValueOnce({
        content: [activeListing("ACTIVE"), activeListing("INACTIVE")],
        number: 0,
        totalPages: 1,
        last: true,
        totalElements: 2,
        empty: false,
      });
    const first = renderPage();
    expect(await screen.findAllByText("ACTIVE")).toBeTruthy();
    expect(screen.getAllByText("INACTIVE").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "Edit listing" }).length).toBe(2);
    first.unmount();

    apiMock.getMyListings.mockResolvedValueOnce({
      content: [],
      number: 0,
      totalPages: 0,
      last: true,
      totalElements: 0,
      empty: true,
    });
    renderPage();
    expect(await screen.findByText("No listings yet")).toBeTruthy();
  });

  it("requires confirmation, prevents duplicate submissions, and refreshes after success", async () => {
    let resolveStatus: ((value: Listing) => void) | undefined;
    apiMock.getMyListings.mockResolvedValue({
      content: [activeListing("ACTIVE")],
      number: 0,
      totalPages: 1,
      last: true,
      totalElements: 1,
      empty: false,
    });
    apiMock.changeProduceListingStatus.mockImplementation(
      () => new Promise((resolve) => { resolveStatus = resolve; }),
    );
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Mark Inactive" }));
    expect(screen.getByText("Change listing status")).toBeTruthy();
    const confirm = screen.getByRole("button", { name: "Change to INACTIVE" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(apiMock.changeProduceListingStatus).toHaveBeenCalledTimes(1);

    resolveStatus?.({ ...activeListing("INACTIVE") });
    await waitFor(() => expect(screen.queryByText("Change listing status")).toBeNull());
    expect(apiMock.getMyListings).toHaveBeenCalledTimes(2);
  });

  it("shows backend authorization failures for status changes", async () => {
    apiMock.getMyListings.mockResolvedValue({
      content: [activeListing("ACTIVE")],
      number: 0,
      totalPages: 1,
      last: true,
      totalElements: 1,
      empty: false,
    });
    apiMock.changeProduceListingStatus.mockRejectedValue(new ApiError(403, "http"));
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Mark Sold" }));
    fireEvent.click(screen.getByRole("button", { name: "Change to SOLD" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Only the listing owner can change this listing status.",
    );
  });

  it("does not offer unsupported status actions in other statuses", async () => {
    apiMock.getMyListings.mockResolvedValue({
      content: [activeListing("SOLD")],
      number: 0,
      totalPages: 1,
      last: true,
      totalElements: 1,
      empty: false,
    });
    renderPage();
    await screen.findByText("SOLD");
    expect(screen.queryByRole("button", { name: "Mark Sold" })).toBeNull();
  });
});
