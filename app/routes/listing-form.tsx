import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { AuthGuard } from "../components/auth/AuthGuard";
import {
  ListingForm,
  type ListingImageChanges,
  type ListingMutationResult,
} from "../components/marketplace/ListingForm";
import { listingImageErrorMessage } from "../components/marketplace/imageErrors";
import { Container } from "../components/common/Container";
import { useAuth } from "../lib/auth/AuthProvider";
import {
  ApiError,
  createProduceListing,
  deleteListingImage,
  updateProduceListing,
  uploadListingImage,
  type ListingImage,
} from "../lib/auth/api";

export function meta() {
  return [
    { title: "Create a listing | FarmEZE" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function CreateListingContent() {
  const { firebaseUser, profile } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [pendingListingId, setPendingListingId] = useState<string | null>(null);

  async function save(
    listing: Parameters<typeof createProduceListing>[1],
    images: ListingImageChanges,
  ): Promise<ListingMutationResult> {
    if (!firebaseUser || saving) {
      return { errorMessage: "Please sign in again before saving this listing." };
    }
    setSaving(true);
    setUploadStatus("Saving listing…");
    try {
      let listingId = pendingListingId;
      if (listingId) {
        await updateProduceListing(firebaseUser, listingId, listing);
      } else {
        const created = await createProduceListing(firebaseUser, listing);
        listingId = created.id;
        setPendingListingId(listingId);
      }

      const deletedImageIds: string[] = [];
      const uploadedFiles: File[] = [];
      const uploadedImages: ListingImage[] = [];
      const imageErrors: string[] = [];

      for (const imageId of images.removeImageIds) {
        setUploadStatus("Removing an image…");
        try {
          await deleteListingImage(firebaseUser, listingId, imageId);
          deletedImageIds.push(imageId);
        } catch (requestError) {
          imageErrors.push(listingImageErrorMessage(requestError));
        }
      }
      for (let index = 0; index < images.images.length; index += 1) {
        const image = images.images[index];
        setUploadStatus(`Uploading ${image.name} (${index + 1} of ${images.images.length})…`);
        try {
          uploadedImages.push(await uploadListingImage(firebaseUser, listingId, image));
          uploadedFiles.push(image);
        } catch (requestError) {
          imageErrors.push(listingImageErrorMessage(requestError));
        }
      }

      if (imageErrors.length > 0) {
        return {
          deletedImageIds,
          uploadedFiles,
          uploadedImages,
          errorMessage: `Your listing was saved, but ${[...new Set(imageErrors)].join(" ")}`,
        };
      }

      navigate("/account/listings/", {
        replace: true,
        state: { notice: "created" },
      });
      return { deletedImageIds, uploadedFiles, uploadedImages };
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 403) {
        return { errorMessage: "Your account cannot create listings right now." };
      } else if (requestError instanceof ApiError && requestError.status === 401) {
        return { errorMessage: "Your session has expired. Sign in again and retry." };
      } else if (requestError instanceof ApiError && requestError.status === 429) {
        return { errorMessage: "Too many requests. Please wait a moment and try again." };
      } else if (requestError instanceof ApiError && requestError.code === "network") {
        return { errorMessage: "We couldn't connect to FarmEZE. Check your connection and try again." };
      }
      return { errorMessage: "We couldn't save your listing. Please check the details and try again." };
    } finally {
      setSaving(false);
      setUploadStatus("");
    }
  }

  return (
    <div className="customer-dashboard">
      <Container>
        <div className="dashboard-page-heading">
          <div>
            <p className="dashboard-eyebrow">Marketplace</p>
            <h1>Create a listing</h1>
            <p>Add the details buyers need to discover your produce or purchase request.</p>
          </div>
          <Link className="dashboard-text-link" to="/account/listings/">Back to My Listings</Link>
        </div>
        <ListingForm
          mode="create"
          onSubmit={save}
          saving={saving}
          uploadStatus={uploadStatus}
          submitLabel="Create listing"
          initial={{
            listingType: "SELL",
            cropName: "",
            category: "",
            variety: "",
            quantity: "",
            unit: "KG",
            expectedPrice: "",
            priceUnit: "KG",
            harvestDate: "",
            district: profile?.district ?? "",
            description: "",
            state: profile?.state ?? "",
            latitude: "",
            longitude: "",
          }}
        />
      </Container>
    </div>
  );
}

export default function CreateListingPage() {
  return <AuthGuard><CreateListingContent /></AuthGuard>;
}
