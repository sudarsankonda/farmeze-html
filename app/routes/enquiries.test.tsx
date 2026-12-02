import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EnquiriesPage from "./enquiries";
import EnquiryDetailPage from "./enquiry-detail";
import {
  ApiError,
  type ProduceEnquiry,
  type ProduceEnquiryPage,
} from "../lib/auth/api";

const apiMock = vi.hoisted(() => ({
  getMyEnquiries: vi.fn(),
  getReceivedEnquiries: vi.fn(),
  getProduceEnquiry: vi.fn(),
  updateProduceEnquiryStatus: vi.fn(),
}));

const authMock = vi.hoisted(() => ({
  context: {
    firebaseUser: null,
    profile: null,
    loading: false,
    isAuthenticated: true,
    authIssue: null,
    refreshProfile: vi.fn(),
  } as {
    firebaseUser: { uid: string; getIdToken(): Promise<string> } | null;
    profile: { id: string; role: "USER" | "ADMIN"; status: "ACTIVE" | "BLOCKED" } | null;
    loading: boolean;
    isAuthenticated: boolean;
    authIssue: "blocked" | null;
    refreshProfile: () => void;
  },
}));

vi.mock("../lib/auth/AuthProvider", () => ({
  useAuth: () => authMock.context,
}));

vi.mock("../lib/auth/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/auth/api")>()),
  getMyEnquiries: apiMock.getMyEnquiries,
  getReceivedEnquiries: apiMock.getReceivedEnquiries,
  getProduceEnquiry: apiMock.getProduceEnquiry,
  updateProduceEnquiryStatus: apiMock.updateProduceEnquiryStatus,
}));

const enquiry: ProduceEnquiry = {
  id: "enquiry-1",
  listingId: "listing-1",
  cropName: "Rice",
  variety: "Sona Masuri",
  buyerId: "buyer-1",
  buyerDisplayName: null,
  farmerId: "farmer-1",
  requestedQuantity: 2.5,
  unit: "QUINTAL",
  message: "Is this rice available this week?",
  status: "PENDING",
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-01T10:00:00Z",
};

function enquiryPage(items: ProduceEnquiry[] = [enquiry], number = 0): ProduceEnquiryPage {
  return {
    content: items,
    number,
    totalPages: 2,
    totalElements: 21,
    last: number === 1,
  };
}

function renderEnquiries(path = "/account/enquiries/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<EnquiriesPage />} path="/account/enquiries" />
        <Route element={<EnquiryDetailPage />} path="/account/enquiries/:id" />
        <Route element={<p>Related listing destination</p>} path="/marketplace/:id" />
        <Route element={<p>Login destination</p>} path="/login" />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  apiMock.getMyEnquiries.mockReset().mockResolvedValue(enquiryPage());
  apiMock.getReceivedEnquiries.mockReset().mockResolvedValue(enquiryPage());
  apiMock.getProduceEnquiry.mockReset().mockResolvedValue(enquiry);
  apiMock.updateProduceEnquiryStatus.mockReset().mockResolvedValue({
    ...enquiry,
    status: "ACCEPTED",
  });
  authMock.context.profile = {
    id: "buyer-1",
    role: "USER",
    status: "ACTIVE",
  };
  authMock.context.firebaseUser = {
    uid: "buyer-1",
    getIdToken: vi.fn().mockResolvedValue("id-token"),
  };
  authMock.context.authIssue = null;
  authMock.context.isAuthenticated = true;
});

describe("customer enquiry management", () => {
  it("shows buyer enquiries, paginates, and opens related listing details", async () => {
    renderEnquiries();
    expect(await screen.findByRole("heading", { name: "My Enquiries" })).toBeTruthy();
    expect(screen.getByText("Rice")).toBeTruthy();
    expect(screen.getByText("Seller details are not included with enquiries")).toBeTruthy();
    expect(apiMock.getMyEnquiries).toHaveBeenCalledWith(
      authMock.context.firebaseUser,
      0,
    );

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(apiMock.getMyEnquiries).toHaveBeenCalledWith(
        authMock.context.firebaseUser,
        1,
      ),
    );

    fireEvent.click(screen.getByRole("link", { name: "Rice" }));
    expect(await screen.findByRole("heading", { name: /Rice/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "View related listing" }));
    expect(await screen.findByText("Related listing destination")).toBeTruthy();
  });

  it("shows listing, buyer message, and backend status for a seller", async () => {
    authMock.context.profile = {
      id: "farmer-1",
      role: "ADMIN",
      status: "ACTIVE",
    };
    renderEnquiries("/account/enquiries/?view=received");
    expect(await screen.findByRole("heading", { name: "Received Enquiries" })).toBeTruthy();
    expect(screen.getByText("Rice")).toBeTruthy();
    expect(screen.getByText("Is this rice available this week?")).toBeTruthy();
    expect(screen.getByText("Buyer details unavailable")).toBeTruthy();
    expect(apiMock.getReceivedEnquiries).toHaveBeenCalledWith(
      authMock.context.firebaseUser,
      0,
    );
  });

  it("offers only valid seller status transitions and refreshes after updating", async () => {
    const accepted = { ...enquiry, status: "ACCEPTED" as const };
    apiMock.getProduceEnquiry
      .mockResolvedValueOnce(enquiry)
      .mockResolvedValueOnce(accepted);
    authMock.context.profile = {
      id: "farmer-1",
      role: "USER",
      status: "ACTIVE",
    };
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderEnquiries("/account/enquiries/enquiry-1/");

    expect(await screen.findByRole("heading", { name: /Rice/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Accept enquiry" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reject enquiry" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Close enquiry" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Accept enquiry" }));

    expect(await screen.findByRole("button", { name: "Close enquiry" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Accept enquiry" })).toBeNull();
    expect(apiMock.updateProduceEnquiryStatus).toHaveBeenCalledWith(
      authMock.context.firebaseUser,
      "enquiry-1",
      "ACCEPTED",
    );
    expect(apiMock.getProduceEnquiry).toHaveBeenCalledTimes(2);
  });

  it("shows authorization errors rather than displaying another seller's enquiry", async () => {
    apiMock.getProduceEnquiry.mockRejectedValue(new ApiError(403, "http"));
    renderEnquiries("/account/enquiries/enquiry-1/");
    expect((await screen.findByRole("alert")).textContent).toContain(
      "You’re not authorized to view or update this enquiry.",
    );
    expect(screen.queryByText("Is this rice available this week?")).toBeNull();
  });

  it("redirects unauthenticated users and blocks blocked accounts from enquiry pages", async () => {
    authMock.context.firebaseUser = null;
    authMock.context.profile = null;
    const signedOut = renderEnquiries();
    expect(await screen.findByText("Login destination")).toBeTruthy();
    expect(apiMock.getMyEnquiries).not.toHaveBeenCalled();
    signedOut.unmount();

    authMock.context.firebaseUser = {
      uid: "buyer-1",
      getIdToken: vi.fn().mockResolvedValue("id-token"),
    };
    authMock.context.authIssue = "blocked";
    renderEnquiries();
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(apiMock.getMyEnquiries).not.toHaveBeenCalled();
  });

  it("does not offer actions for terminal enquiry statuses", async () => {
    apiMock.getProduceEnquiry.mockResolvedValue({
      ...enquiry,
      farmerId: "buyer-1",
      status: "REJECTED",
    });
    authMock.context.profile = {
      id: "buyer-1",
      role: "USER",
      status: "ACTIVE",
    };
    renderEnquiries("/account/enquiries/enquiry-1/");
    expect(await screen.findByRole("heading", { name: /Rice/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Accept enquiry" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reject enquiry" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Close enquiry" })).toBeNull();
  });
});
