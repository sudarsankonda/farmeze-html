import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ListingImage } from "../../lib/auth/api";
import { ListingForm, type ListingDraft } from "./ListingForm";

const initial: ListingDraft = {
  listingType: "SELL",
  cropName: "Rice",
  category: "",
  variety: "",
  quantity: "10",
  unit: "KG",
  expectedPrice: "12",
  priceUnit: "KG",
  harvestDate: "2026-12-10",
  district: "Nalgonda",
  description: "",
  state: "Telangana",
  latitude: "",
  longitude: "",
};

const existingImage: ListingImage = {
  imageId: "image-existing",
  listingId: "listing-1",
  displayOrder: 0,
  contentType: "image/jpeg",
  fileSize: 64,
  createdAt: "2026-12-01T10:00:00Z",
  imageUrl: "https://api.example.test/api/v1/listings/listing-1/images/image-existing",
};

function renderForm() {
  return render(
    <ListingForm
      initial={initial}
      mode="create"
      onSubmit={vi.fn().mockResolvedValue({})}
      saving={false}
      submitLabel="Create listing"
    />,
  );
}

describe("listing image form", () => {
  it("previews selected images and lets the user remove them before saving", () => {
    renderForm();
    const image = new File(["jpeg"], "rice.jpg", { type: "image/jpeg" });

    fireEvent.change(screen.getByLabelText(/Add images/), {
      target: { files: [image] },
    });

    expect(screen.getByRole("img", { name: "Preview of rice.jpg" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Remove selected image rice.jpg" }));
    expect(screen.queryByRole("img", { name: "Preview of rice.jpg" })).toBeNull();
    expect(screen.getByText("No images selected.")).toBeTruthy();
  });

  it("rejects unsupported formats and images larger than the backend limit", () => {
    renderForm();
    const png = new File(["png"], "rice.png", { type: "image/png" });
    const oversizedJpeg = new File(
      [new Uint8Array(2 * 1024 * 1024 + 1)],
      "large.jpg",
      { type: "image/jpeg" },
    );

    fireEvent.change(screen.getByLabelText(/Add images/), {
      target: { files: [png, oversizedJpeg] },
    });

    expect(screen.getByRole("alert").textContent).toContain(
      "rice.png: choose a JPEG or WebP image.",
    );
    expect(screen.getByRole("alert").textContent).toContain(
      "large.jpg: images must be no larger than 2 MB.",
    );
    expect(screen.queryByRole("img", { name: "Preview of rice.png" })).toBeNull();
    expect(screen.queryByRole("img", { name: "Preview of large.jpg" })).toBeNull();
  });

  it("limits the selected image collection to five", () => {
    renderForm();
    const images = Array.from({ length: 6 }, (_, index) =>
      new File(["jpeg"], `rice-${index}.jpg`, { type: "image/jpeg" }),
    );

    fireEvent.change(screen.getByLabelText(/Add images/), {
      target: { files: images },
    });

    expect(screen.getAllByRole("img", { name: /^Preview of rice-/ })).toHaveLength(5);
    expect(screen.getByRole("alert").textContent).toContain(
      "A listing can include at most 5 images.",
    );
  });

  it("preserves existing images unless the user explicitly removes them", async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(
      <ListingForm
        initial={initial}
        initialImages={[existingImage]}
        mode="edit"
        onSubmit={onSubmit}
        saving={false}
        submitLabel="Save changes"
      />,
    );

    expect(screen.getByRole("img", { name: "Listing image 1" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await vi.waitFor(() =>
      expect(onSubmit).toHaveBeenLastCalledWith(
        expect.any(Object),
        { images: [], removeImageIds: [] },
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove existing image 1" }));
    expect(screen.queryByRole("img", { name: "Listing image 1" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await vi.waitFor(() =>
      expect(onSubmit).toHaveBeenLastCalledWith(
        expect.any(Object),
        { images: [], removeImageIds: ["image-existing"] },
      ),
    );
  });
});
