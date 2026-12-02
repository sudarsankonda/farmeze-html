import { useEffect, useMemo, useState } from "react";
import type { ProduceListingCreate, ProduceListingUpdate } from "../../lib/auth/api";
import { getListingImageUrl, type ListingImage } from "../../lib/auth/api";
import { ImageWithFallback } from "../common/ImageWithFallback";

export interface ListingDraft {
  listingType: "SELL" | "BUY";
  cropName: string;
  category: string;
  variety: string;
  quantity: string;
  unit: "KG" | "QUINTAL" | "TONNE";
  expectedPrice: string;
  priceUnit: "KG" | "QUINTAL" | "TONNE";
  harvestDate: string;
  district: string;
  description: string;
  state: string;
  latitude: string;
  longitude: string;
}

interface CommonListingFormProps {
  initial?: ListingDraft;
  initialImages?: ListingImage[];
  saving: boolean;
  uploadStatus?: string;
  submitLabel: string;
}

export interface ListingImageChanges {
  images: File[];
  removeImageIds: string[];
}

export interface ListingMutationResult {
  deletedImageIds?: string[];
  errorMessage?: string;
  uploadedFiles?: File[];
  uploadedImages?: ListingImage[];
}

type ListingFormProps = CommonListingFormProps &
  (
    | {
        mode: "create";
        onSubmit(
          listing: ProduceListingCreate,
          images: ListingImageChanges,
        ): Promise<ListingMutationResult>;
      }
    | {
        mode: "edit";
        onSubmit(
          listing: ProduceListingUpdate,
          images: ListingImageChanges,
        ): Promise<ListingMutationResult>;
      }
  );

const MAX_LISTING_IMAGES = 5;
const MAX_LISTING_IMAGE_SIZE = 2 * 1024 * 1024;

const emptyListing: ListingDraft = {
  listingType: "SELL",
  cropName: "",
  category: "",
  variety: "",
  quantity: "",
  unit: "KG",
  expectedPrice: "",
  priceUnit: "KG",
  harvestDate: "",
  district: "",
  description: "",
  state: "",
  latitude: "",
  longitude: "",
};

export function listingDraft(values: {
  listingType: ListingDraft["listingType"];
  cropName: string;
  category: string | null;
  variety: string | null;
  quantity: number;
  unit: ListingDraft["unit"];
  expectedPrice: number | null;
  priceUnit: string | null;
  harvestDate: string;
  district: string;
  description: string | null;
  state: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): ListingDraft {
  return {
    listingType: values.listingType,
    cropName: values.cropName,
    category: values.category ?? "",
    variety: values.variety ?? "",
    quantity: String(values.quantity),
    unit: values.unit,
    expectedPrice: values.expectedPrice === null ? "" : String(values.expectedPrice),
    priceUnit: (values.priceUnit === "QUINTAL" || values.priceUnit === "TONNE"
      ? values.priceUnit
      : "KG"),
    harvestDate: values.harvestDate,
    district: values.district,
    description: values.description ?? "",
    state: values.state ?? "",
    latitude: values.latitude == null ? "" : String(values.latitude),
    longitude: values.longitude == null ? "" : String(values.longitude),
  };
}

export function listingUpdatePayload(draft: ListingDraft): ProduceListingUpdate {
  const expectedPrice = draft.expectedPrice.trim()
    ? Number(draft.expectedPrice)
    : null;
  const location = Number.isFinite(Number(draft.latitude)) &&
      Number.isFinite(Number(draft.longitude)) &&
      draft.latitude.trim() &&
      draft.longitude.trim()
    ? {
        latitude: Number(draft.latitude),
        longitude: Number(draft.longitude),
      }
    : { latitude: null, longitude: null };

  return {
    cropName: draft.cropName.trim(),
    category: draft.category.trim() || null,
    variety: draft.variety.trim() || null,
    quantity: Number(draft.quantity),
    unit: draft.unit,
    expectedPrice,
    priceUnit: expectedPrice === null ? null : draft.priceUnit,
    harvestDate: draft.harvestDate,
    district: draft.district.trim(),
    description: draft.description.trim() || null,
    state: draft.state.trim() || null,
    ...location,
  };
}

export function listingCreatePayload(draft: ListingDraft): ProduceListingCreate {
  return {
    ...listingUpdatePayload(draft),
    listingType: draft.listingType,
  };
}

export function ListingForm(props: ListingFormProps) {
  const initial = props.initial ?? emptyListing;
  const [images, setImages] = useState(props.initialImages ?? []);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [removeImageIds, setRemoveImageIds] = useState<string[]>([]);
  const [imageError, setImageError] = useState("");

  function selectImages(files: File[]) {
    const accepted: File[] = [];
    const errors: string[] = [];
    const visibleImageCount = images.length - removeImageIds.length;

    for (const file of files) {
      const type = file.type.toLowerCase();
      const supportedType =
        type === "image/jpeg" || type === "image/jpg" || type === "image/webp";
      const supportedExtension = /\.(jpe?g|webp)$/i.test(file.name);
      if ((type && !supportedType) || (!type && !supportedExtension)) {
        errors.push(`${file.name}: choose a JPEG or WebP image.`);
        continue;
      }
      if (file.size === 0 || file.size > MAX_LISTING_IMAGE_SIZE) {
        errors.push(`${file.name}: images must be no larger than 2 MB.`);
        continue;
      }
      const alreadySelected = selectedImages.some(
        (selected) =>
          selected.name === file.name &&
          selected.size === file.size &&
          selected.lastModified === file.lastModified,
      );
      if (alreadySelected || accepted.some((selected) => selected.name === file.name && selected.size === file.size)) {
        continue;
      }
      if (visibleImageCount + selectedImages.length + accepted.length >= MAX_LISTING_IMAGES) {
        errors.push(`A listing can include at most ${MAX_LISTING_IMAGES} images.`);
        break;
      }
      accepted.push(file);
    }

    if (accepted.length > 0) {
      setSelectedImages((current) => [...current, ...accepted]);
    }
    setImageError(errors.join(" "));
  }

  return (
    <form
      className="dashboard-panel dashboard-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const draft = readDraft(new FormData(event.currentTarget), initial);
        const changes = { images: selectedImages, removeImageIds };
        let result: ListingMutationResult;
        if (props.mode === "edit") {
          result = await props.onSubmit(listingUpdatePayload(draft), changes);
        } else {
          result = await props.onSubmit(listingCreatePayload(draft), changes);
        }
        if (result.uploadedFiles?.length || result.uploadedImages?.length || result.deletedImageIds?.length) {
          setImages((current) => [
            ...current.filter((image) => !result.deletedImageIds?.includes(image.imageId)),
            ...(result.uploadedImages ?? []),
          ].sort((first, second) => first.displayOrder - second.displayOrder));
          setSelectedImages((current) =>
            current.filter((file) => !result.uploadedFiles?.includes(file)),
          );
          setRemoveImageIds((current) =>
            current.filter((id) => !result.deletedImageIds?.includes(id)),
          );
        }
        setImageError(result.errorMessage ?? "");
      }}
    >
      <div className="dashboard-form-grid">
        <label>
          Listing type
          <select defaultValue={initial.listingType} disabled={props.mode === "edit"} name="listingType">
            <option value="SELL">Selling produce</option>
            <option value="BUY">Looking to buy</option>
          </select>
        </label>
        <label>
          Crop or produce name
          <input defaultValue={initial.cropName} maxLength={100} name="cropName" required />
        </label>
        <label>
          Category
          <input defaultValue={initial.category} maxLength={100} name="category" />
        </label>
        <label>
          Variety
          <input defaultValue={initial.variety} maxLength={100} name="variety" />
        </label>
        <label>
          Quantity
          <input defaultValue={initial.quantity} min="0.001" name="quantity" required step="0.001" type="number" />
        </label>
        <label>
          Quantity unit
          <select defaultValue={initial.unit} name="unit">
            <option value="KG">Kilograms</option>
            <option value="QUINTAL">Quintals</option>
            <option value="TONNE">Tonnes</option>
          </select>
        </label>
        <label>
          Expected price (₹)
          <input defaultValue={initial.expectedPrice} min="0.01" name="expectedPrice" step="0.01" type="number" />
          <small>Required for selling; optional for a buying request.</small>
        </label>
        <label>
          Price per
          <select defaultValue={initial.priceUnit} name="priceUnit">
            <option value="KG">Kilogram</option>
            <option value="QUINTAL">Quintal</option>
            <option value="TONNE">Tonne</option>
          </select>
        </label>
        <label>
          Harvest date
          <input defaultValue={initial.harvestDate} name="harvestDate" required type="date" />
        </label>
        <label>
          District
          <input defaultValue={initial.district} maxLength={100} name="district" required />
        </label>
        <label>
          State
          <input defaultValue={initial.state} maxLength={100} name="state" />
        </label>
        <label className="dashboard-form-grid__wide">
          Description
          <textarea defaultValue={initial.description} maxLength={2000} name="description" rows={4} />
        </label>
      </div>
      <p className="dashboard-form-note">
        Location coordinates are retained when editing an existing listing.
      </p>
      <section aria-labelledby="listing-images-title" className="listing-image-form">
        <div>
          <h2 id="listing-images-title">Listing images</h2>
          <p className="dashboard-form-note">
            Add up to {MAX_LISTING_IMAGES} JPEG or WebP images, up to 2 MB each. Images upload when you save.
          </p>
        </div>
        {images.length > 0 || selectedImages.length > 0 ? (
          <div className="listing-image-form__grid">
            {images
              .filter((image) => !removeImageIds.includes(image.imageId))
              .map((image) => (
                <div className="listing-image-form__item" key={image.imageId}>
                  <ImageWithFallback
                    alt={`Listing image ${image.displayOrder + 1}`}
                    className="listing-image-form__preview"
                    src={getListingImageUrl(image.imageUrl)}
                  />
                  <button
                    aria-label={`Remove existing image ${image.displayOrder + 1}`}
                    className="button button--text"
                    disabled={props.saving}
                    onClick={() => setRemoveImageIds((current) => [...current, image.imageId])}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
              ))}
            {selectedImages.map((file) => (
              <SelectedImagePreview
                disabled={props.saving}
                file={file}
                key={`${file.name}-${file.size}-${file.lastModified}`}
                onRemove={() =>
                  setSelectedImages((current) => current.filter((selected) => selected !== file))
                }
              />
            ))}
          </div>
        ) : (
          <p className="dashboard-form-note">No images selected.</p>
        )}
        {images.length - removeImageIds.length + selectedImages.length < MAX_LISTING_IMAGES && (
          <label className="listing-image-form__picker">
            Add images
            <input
              accept="image/jpeg,image/webp,.jpg,.jpeg,.webp"
              disabled={props.saving}
              multiple
              onChange={(event) => {
                selectImages(Array.from(event.currentTarget.files ?? []));
                event.currentTarget.value = "";
              }}
              type="file"
            />
          </label>
        )}
        {props.uploadStatus && (
          <p aria-live="polite" className="dashboard-form-note" role="status">
            {props.uploadStatus}
          </p>
        )}
        {imageError && <p className="dashboard-inline-error" role="alert">{imageError}</p>}
      </section>
      <button className="button button--primary button--medium" disabled={props.saving} type="submit">
        {props.saving ? "Saving…" : props.submitLabel}
      </button>
    </form>
  );
}

function SelectedImagePreview({
  disabled,
  file,
  onRemove,
}: {
  disabled: boolean;
  file: File;
  onRemove(): void;
}) {
  const previewUrl = useMemo(() => URL.createObjectURL(file), [file]);

  useEffect(() => {
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  return (
    <div className="listing-image-form__item">
      <ImageWithFallback
        alt={`Preview of ${file.name}`}
        className="listing-image-form__preview"
        src={previewUrl}
      />
      <button
        aria-label={`Remove selected image ${file.name}`}
        className="button button--text"
        disabled={disabled}
        onClick={onRemove}
        type="button"
      >
        Remove
      </button>
    </div>
  );
}

function readDraft(form: FormData, fallback: ListingDraft): ListingDraft {
  function field(name: keyof ListingDraft) {
    return String(form.get(name) ?? fallback[name]);
  }
  const unit = field("unit");
  const priceUnit = field("priceUnit");
  const listingType = field("listingType");
  return {
    listingType: listingType === "BUY" ? "BUY" : "SELL",
    cropName: field("cropName"),
    category: field("category"),
    variety: field("variety"),
    quantity: field("quantity"),
    unit: unit === "QUINTAL" || unit === "TONNE" ? unit : "KG",
    expectedPrice: field("expectedPrice"),
    priceUnit: priceUnit === "QUINTAL" || priceUnit === "TONNE" ? priceUnit : "KG",
    harvestDate: field("harvestDate"),
    district: field("district"),
    description: field("description"),
    state: field("state"),
    latitude: fallback.latitude,
    longitude: fallback.longitude,
  };
}
