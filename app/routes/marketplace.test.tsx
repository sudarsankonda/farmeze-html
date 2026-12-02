import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ListingDetailPage from "./listing-detail";
import MarketplacePage from "./marketplace";
import { ApiError, type Listing, type ListingDetail, type ListingImage } from "../lib/auth/api";

const apiMock = vi.hoisted(() => ({
  getListingDetail: vi.fn(),
  getListingImages: vi.fn(),
  getMarketplaceListings: vi.fn(),
}));

vi.mock("../lib/auth/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/auth/api")>()),
  getListingDetail: apiMock.getListingDetail,
  getListingImages: apiMock.getListingImages,
  getMarketplaceListings: apiMock.getMarketplaceListings,
}));

const listing: Listing = {
  id: "listing-1",
  farmerId: "farmer-1",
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
  status: "ACTIVE",
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-01T10:00:00Z",
  state: "Telangana",
  latitude: null,
  longitude: null,
  distanceKm: null,
};

const detail: ListingDetail = {
  ...listing,
  category: "Grains",
  seller: {
    sellerId: "farmer-1",
    sellerName: "Test Farmer",
    businessName: "Green Farm",
    profilePhotoUrl: null,
    mobileNumber: "+919999999999",
    location: "Nalgonda",
  },
};

const images: ListingImage[] = [
  {
    imageId: "image-1",
    listingId: listing.id,
    displayOrder: 0,
    contentType: "image/jpeg",
    fileSize: 1024,
    createdAt: "2026-12-01T10:00:00Z",
    imageUrl: "/api/v1/listings/listing-1/images/image-1",
  },
  {
    imageId: "image-2",
    listingId: listing.id,
    displayOrder: 1,
    contentType: "image/webp",
    fileSize: 2048,
    createdAt: "2026-12-01T10:01:00Z",
    imageUrl: "/api/v1/listings/listing-1/images/image-2",
  },
];

function renderMarketplace(path = "/marketplace/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<MarketplacePage />} path="/marketplace" />
        <Route element={<ListingDetailPage />} path="/marketplace/:id" />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test/");
  apiMock.getListingDetail.mockReset().mockResolvedValue(detail);
  apiMock.getListingImages.mockReset().mockResolvedValue(images);
  apiMock.getMarketplaceListings.mockReset().mockResolvedValue({
    content: [listing],
    number: 0,
    totalPages: 1,
    last: true,
    totalElements: 1,
    empty: false,
  });
});

describe("marketplace listing details and images", () => {
  it("renders card images and opens a listing details route", async () => {
    renderMarketplace();

    const listingCard = await screen.findByRole("link", { name: /Rice/ });
    const cardImage = await screen.findByRole("img", { name: "Rice, image 1" });
    expect(cardImage.getAttribute("src")).toBe(
      "https://api.example.test/api/v1/listings/listing-1/images/image-1",
    );
    expect(listingCard.getAttribute("href")).toBe("/marketplace/listing-1/");

    fireEvent.click(listingCard);
    expect(await screen.findByText("Fresh harvested rice.")).toBeTruthy();
    expect(apiMock.getListingDetail).toHaveBeenCalledWith("listing-1");
    expect(apiMock.getListingImages).toHaveBeenCalledWith("listing-1");
  });

  it("loads details and multiple images directly from a copied listing URL", async () => {
    renderMarketplace("/marketplace/listing-1/");

    expect(await screen.findByRole("heading", { name: "Rice" })).toBeTruthy();
    expect(screen.getByText("Grains")).toBeTruthy();
    expect(screen.getByText("Test Farmer")).toBeTruthy();
    expect(apiMock.getMarketplaceListings).not.toHaveBeenCalled();
    expect(apiMock.getListingDetail).toHaveBeenCalledWith("listing-1");

    fireEvent.click(screen.getByRole("button", { name: "Next image for Rice" }));
    expect(screen.getByRole("img", { name: "Rice, image 2" })).toBeTruthy();
  });

  it("replaces a broken backend image with the accessible fallback", async () => {
    apiMock.getListingImages.mockResolvedValue([images[0]]);
    renderMarketplace("/marketplace/listing-1/");

    const image = await screen.findByRole("img", { name: "Rice, image 1" });
    fireEvent.error(image);

    expect(screen.getByRole("img", { name: "Rice, image 1" }).tagName).toBe("DIV");
  });

  it("shows a fallback for no images, missing listings, and API failures", async () => {
    apiMock.getListingImages.mockResolvedValue([]);
    const emptyImages = renderMarketplace("/marketplace/listing-1/");

    expect(await screen.findByRole("img", { name: "Rice, no image available" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next image for Rice" })).toBeNull();
    emptyImages.unmount();

    apiMock.getListingDetail.mockRejectedValue(new ApiError(404, "http"));
    const missingListing = renderMarketplace("/marketplace/missing/");
    expect(await screen.findByText("This listing is no longer available.")).toBeTruthy();
    missingListing.unmount();

    apiMock.getListingDetail.mockRejectedValue(new ApiError(503, "http"));
    renderMarketplace("/marketplace/unavailable/");
    expect(await screen.findByText("We couldn't load this listing. Please try again.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(apiMock.getListingDetail).toHaveBeenCalledWith("unavailable");
  });
});
