import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ListingDetailPage from "./listing-detail";
import MarketplacePage from "./marketplace";
import { ApiError, type Listing, type ListingDetail, type ListingImage } from "../lib/auth/api";

const apiMock = vi.hoisted(() => ({
  createProduceEnquiry: vi.fn(),
  getListingDetail: vi.fn(),
  getListingImages: vi.fn(),
  getMarketplaceListings: vi.fn(),
}));

const authMock = vi.hoisted(() => ({
  context: {
    firebaseUser: null as ({ uid: string; getIdToken(): Promise<string> } | null),
    profile: null as ({
      id: string;
      role: "USER" | "ADMIN";
      status: "ACTIVE" | "BLOCKED";
    } | null),
    isAuthenticated: true,
  },
}));

vi.mock("../lib/auth/AuthProvider", () => ({
  useAuth: () => authMock.context,
}));

vi.mock("../lib/auth/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/auth/api")>()),
  createProduceEnquiry: apiMock.createProduceEnquiry,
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
  sessionStorage.clear();
  localStorage.clear();
  vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test/");
  apiMock.getListingDetail.mockReset().mockResolvedValue(detail);
  apiMock.getListingImages.mockReset().mockResolvedValue(images);
  apiMock.createProduceEnquiry.mockReset().mockResolvedValue({ id: "enquiry-1" });
  authMock.context.firebaseUser = {
    uid: "buyer-1",
    getIdToken: vi.fn().mockResolvedValue("id-token"),
  };
  authMock.context.profile = { id: "buyer-1", role: "USER", status: "ACTIVE" };
  authMock.context.isAuthenticated = true;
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
    expect(screen.queryByText("+919999999999")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next image for Rice" }));
    expect(screen.getByRole("img", { name: "Rice, image 2" })).toBeTruthy();
  });

  it("allows an active USER or ADMIN to submit one enquiry with listing context", async () => {
    authMock.context.profile = { id: "buyer-1", role: "ADMIN", status: "ACTIVE" };
    renderMarketplace("/marketplace/listing-1/");
    expect(await screen.findByRole("button", { name: "Contact Seller" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Contact Seller" }));

    expect(screen.getByText("Rice", { selector: "strong" })).toBeTruthy();
    expect(screen.getByText(/Available: 12 quintal/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Requested quantity"), {
      target: { value: "2.5" },
    });
    fireEvent.change(screen.getByLabelText("Quantity unit"), {
      target: { value: "QUINTAL" },
    });
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Is this rice available this week?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send enquiry" }));

    expect(await screen.findByText("Your enquiry was sent successfully.")).toBeTruthy();
    expect(apiMock.createProduceEnquiry).toHaveBeenCalledWith(
      authMock.context.firebaseUser,
      {
        listingId: "listing-1",
        requestedQuantity: 2.5,
        unit: "QUINTAL",
        message: "Is this rice available this week?",
      },
      expect.any(String),
    );
  });

  it("allows an omitted message and validates listing quantity before posting", async () => {
    renderMarketplace("/marketplace/listing-1/");
    fireEvent.click(await screen.findByRole("button", { name: "Contact Seller" }));
    fireEvent.change(screen.getByLabelText("Requested quantity"), {
      target: { value: "13" },
    });
    const form = document.querySelector("form");
    if (!form) throw new Error("Enquiry form was not rendered.");
    fireEvent.submit(form);
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Enter a quantity within the available listing amount",
    );
    expect(apiMock.createProduceEnquiry).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Requested quantity"), {
      target: { value: "2.5" },
    });
    fireEvent.submit(form);
    expect(await screen.findByText("Your enquiry was sent successfully.")).toBeTruthy();
    expect(apiMock.createProduceEnquiry).toHaveBeenCalledWith(
      authMock.context.firebaseUser,
      {
        listingId: "listing-1",
        requestedQuantity: 2.5,
        unit: "QUINTAL",
      },
      expect.any(String),
    );
  });

  it("prevents concurrent duplicate submissions and shows progress", async () => {
    let resolveRequest: ((value: { id: string }) => void) | undefined;
    apiMock.createProduceEnquiry.mockImplementation(
      () => new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );
    renderMarketplace("/marketplace/listing-1/");
    fireEvent.click(await screen.findByRole("button", { name: "Contact Seller" }));
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Please share more details." },
    });
    const form = document.querySelector("form");
    if (!form) {
      throw new Error("Enquiry form was not rendered.");
    }

    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(apiMock.createProduceEnquiry).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Sending your enquiry…")).toBeTruthy();

    resolveRequest?.({ id: "enquiry-1" });
    expect(await screen.findByText("Your enquiry was sent successfully.")).toBeTruthy();
  });

  it("does not offer contact seller to blocked or unauthenticated users", async () => {
    authMock.context.profile = { id: "buyer-1", role: "USER", status: "BLOCKED" };
    authMock.context.isAuthenticated = false;
    const blocked = renderMarketplace("/marketplace/listing-1/");
    await screen.findByRole("heading", { name: "Rice" });
    expect(screen.queryByRole("button", { name: "Contact Seller" })).toBeNull();
    blocked.unmount();

    authMock.context.profile = null;
    authMock.context.firebaseUser = null;
    renderMarketplace("/marketplace/listing-1/");
    await screen.findByRole("heading", { name: "Rice" });
    expect(screen.queryByRole("button", { name: "Contact Seller" })).toBeNull();
  });

  it("shows a clear failure if enquiry creation is rejected", async () => {
    apiMock.createProduceEnquiry.mockRejectedValue(new ApiError(403, "http"));
    renderMarketplace("/marketplace/listing-1/");
    fireEvent.click(await screen.findByRole("button", { name: "Contact Seller" }));
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Please share more details." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send enquiry" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "You’re not allowed to enquire about this listing.",
    );
  });

  it("hides enquiry actions for a backend-reported unavailable listing", async () => {
    apiMock.getListingDetail.mockResolvedValue({
      ...detail,
      status: "INACTIVE",
    });
    renderMarketplace("/marketplace/listing-1/");

    expect(await screen.findByText("Listing unavailable")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Contact Seller" })).toBeNull();
  });

  it("hides enquiry actions for own listings, BUY listings, and SOLD listings", async () => {
    apiMock.getListingDetail.mockResolvedValue({
      ...detail,
      farmerId: "buyer-1",
    });
    const ownListing = renderMarketplace("/marketplace/listing-1/");
    expect(await screen.findByRole("heading", { name: "Rice" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Contact Seller" })).toBeNull();
    ownListing.unmount();

    apiMock.getListingDetail.mockResolvedValue({
      ...detail,
      listingType: "BUY",
    });
    const buyListing = renderMarketplace("/marketplace/listing-1/");
    expect(await screen.findByRole("heading", { name: "Rice" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Contact Seller" })).toBeNull();
    buyListing.unmount();

    apiMock.getListingDetail.mockResolvedValue({
      ...detail,
      status: "SOLD",
    });
    renderMarketplace("/marketplace/listing-1/");
    expect(await screen.findByText("Listing unavailable")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Contact Seller" })).toBeNull();
  });

  it("maps backend 404 enquiry rejection to an unavailable-listing error", async () => {
    apiMock.createProduceEnquiry.mockRejectedValue(new ApiError(404, "http"));
    renderMarketplace("/marketplace/listing-1/");
    fireEvent.click(await screen.findByRole("button", { name: "Contact Seller" }));
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "Is this listing still available?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send enquiry" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "This listing is no longer available for enquiries.",
    );
  });

  it("preserves pending key and payload for network failures and reuses it on retry", async () => {
    apiMock.createProduceEnquiry
      .mockRejectedValueOnce(new ApiError(0, "network"))
      .mockResolvedValueOnce({ id: "enquiry-1" });
    renderMarketplace("/marketplace/listing-1/");
    fireEvent.click(await screen.findByRole("button", { name: "Contact Seller" }));
    fireEvent.change(screen.getByLabelText("Requested quantity"), {
      target: { value: "2.5" },
    });
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
    expect((await screen.findByRole("alert")).textContent).toContain("couldn’t connect");

    const firstKey = apiMock.createProduceEnquiry.mock.calls[0][2];
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
    expect(await screen.findByText("Your enquiry was sent successfully.")).toBeTruthy();
    expect(apiMock.createProduceEnquiry).toHaveBeenCalledTimes(2);
    expect(apiMock.createProduceEnquiry.mock.calls[1][2]).toBe(firstKey);
  });

  it("handles HTTP 409 distinctly and does not create a replacement key", async () => {
    apiMock.createProduceEnquiry.mockRejectedValue(new ApiError(409, "http"));
    renderMarketplace("/marketplace/listing-1/");
    fireEvent.click(await screen.findByRole("button", { name: "Contact Seller" }));
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "conflicts with an earlier request",
    );
    expect(apiMock.createProduceEnquiry).toHaveBeenCalledTimes(1);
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
