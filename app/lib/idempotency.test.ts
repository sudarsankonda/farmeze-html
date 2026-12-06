import { beforeEach, describe, expect, it } from "vitest";
import {
  beginPendingSubmission,
  clearPendingSubmission,
  getPendingSubmission,
  enquiryPayloadFingerprint,
  setPendingResourceId,
  payloadFingerprint,
  replacePendingSubmission,
  IdempotencyConflictError,
} from "./idempotency";

describe("browser idempotency operations", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it("generates stable keys and separates operations and users", () => {
    const listing = beginPendingSubmission("user-1", "listing-create", { cropName: "Rice" });
    const enquiry = beginPendingSubmission("user-1", "enquiry-create:listing-1", {
      listingId: "listing-1",
      message: "Available?",
    });

    expect(listing.key).toMatch(/^[0-9a-f-]{36}$/);
    expect(enquiry.key).not.toBe(listing.key);
    expect(getPendingSubmission("user-1", "listing-create")?.key).toBe(listing.key);
    expect(getPendingSubmission("user-2", "listing-create")).toBeNull();
  });

  it("reuses the key for the same payload and creates a new key after intentional replacement", () => {
    const first = beginPendingSubmission("user-1", "listing-create", { cropName: "Rice", quantity: 10 });
    const retry = beginPendingSubmission("user-1", "listing-create", { quantity: 10, cropName: "Rice" });
    expect(retry.key).toBe(first.key);

    clearPendingSubmission("user-1", "listing-create");
    const replacement = replacePendingSubmission("user-1", "listing-create", { cropName: "Wheat", quantity: 10 });
    expect(replacement.key).not.toBe(first.key);
  });

  it("clears successful state and handles malformed storage safely", () => {
    beginPendingSubmission("user-1", "listing-create", { cropName: "Rice" });
    clearPendingSubmission("user-1", "listing-create");
    expect(getPendingSubmission("user-1", "listing-create")).toBeNull();

    sessionStorage.setItem("farmeze.pending-submission.user-1.listing-create", "{bad");
    expect(getPendingSubmission("user-1", "listing-create")).toBeNull();
  });

  it("uses canonical payload fingerprints", () => {
    expect(payloadFingerprint({ a: 1, b: [2, 3] })).toBe(payloadFingerprint({ b: [2, 3], a: 1 }));
  });

  it("uses stable canonical enquiry fingerprints", () => {
    const first = enquiryPayloadFingerprint({
      listingId: "listing-1",
      requestedQuantity: 2.5,
      unit: "KG",
      message: "  Available  ",
    });
    const retry = enquiryPayloadFingerprint({
      listingId: "listing-1",
      requestedQuantity: "2.500",
      unit: "KG",
      message: "Available",
    });
    expect(retry).toBe(first);
  });

  it("preserves resource IDs and rejects changed pending payloads", () => {
    beginPendingSubmission("user-1", "listing-create", { cropName: "Rice" });
    setPendingResourceId("user-1", "listing-create", "listing-1");
    expect(getPendingSubmission("user-1", "listing-create")?.resourceId).toBe("listing-1");

    expect(() =>
      beginPendingSubmission("user-1", "listing-create", { cropName: "Wheat" }),
    ).toThrow(IdempotencyConflictError);
  });
});
