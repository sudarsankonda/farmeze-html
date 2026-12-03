import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { AuthGuard } from "../components/auth/AuthGuard";
import { Container } from "../components/common/Container";
import {
  ListingForm,
  listingDraft,
  type ListingImageChanges,
  type ListingMutationResult,
} from "../components/marketplace/ListingForm";
import type {
  Listing,
  ListingDetail,
  ListingImage,
  ListingPage,
  ProduceListingUpdate,
} from "../lib/auth/api";
import {
  ApiError,
  changeProduceListingStatus,
  deleteListingImage,
  getListingDetail,
  getListingImages,
  getMyListings,
  updateProduceListing,
  uploadListingImage,
} from "../lib/auth/api";
import { listingImageErrorMessage } from "../components/marketplace/imageErrors";
import { useAuth } from "../lib/auth/AuthProvider";

export function meta() {
  return [
    { title: "My Listings | FarmEZE" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function requestMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 403) {
    return "Your account cannot manage listings right now. Please contact support if you think this is a mistake.";
  }
  if (error instanceof ApiError && error.status === 401) {
    return "Your session has expired. Sign in again to manage your listings.";
  }
  if (error instanceof ApiError && error.code === "network") {
    return "We couldn't connect to FarmEZE. Check your connection and try again.";
  }
  return "We couldn't load your listings. Please try again.";
}

function statusActionMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 400) return "The listing status change was not accepted. Refresh and try again.";
    if (error.status === 401) return "Your session has expired. Sign in again to change the status.";
    if (error.status === 403) return "Only the listing owner can change this listing status.";
    if (error.status === 404) return "This listing no longer exists.";
    if (error.status === 429) return "Too many requests. Please wait a moment and try again.";
  }
  if (error instanceof ApiError && error.code === "network") {
    return "We couldn't connect to FarmEZE. Check your connection and try again.";
  }
  return "We couldn't change the listing status. Please try again.";
}

function formattedDate(value: string) {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function MyListingsContent() {
  const { firebaseUser } = useAuth();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;
  const [page, setPage] = useState<ListingPage | null>(null);
  const [pageNumber, setPageNumber] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [noticeText, setNoticeText] = useState(
    notice === "created" ? "Your listing was created." : "",
  );
  const [editing, setEditing] = useState<Listing | null>(null);
  const [editDetails, setEditDetails] = useState<ListingDetail | null>(null);
  const [editImages, setEditImages] = useState<ListingImage[]>([]);
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [statusConfirmation, setStatusConfirmation] = useState<{ listing: Listing; status: Listing["status"] } | null>(null);
  const [statusChanging, setStatusChanging] = useState(false);
  const [statusError, setStatusError] = useState("");
  const statusSubmissionInFlight = useRef(false);

  const loadPage = useCallback(async (requestedPage = 0) => {
    if (!firebaseUser) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      setPage(await getMyListings(firebaseUser, requestedPage));
      setPageNumber(requestedPage);
    } catch (requestError) {
      setError(requestMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) {
      return;
    }
    let active = true;
    getMyListings(firebaseUser, 0)
      .then((result) => {
        if (active) {
          setPage(result);
          setPageNumber(0);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestMessage(requestError));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  async function beginEdit(listing: Listing) {
    setEditing(listing);
    setEditDetails(null);
    setEditImages([]);
    setEditError("");
    try {
      const [detailResult, imageResult] = await Promise.allSettled([
        getListingDetail(listing.id),
        getListingImages(listing.id, firebaseUser ?? undefined),
      ]);
      const detail = detailResult.status === "fulfilled"
        ? detailResult.value
        : {
            ...listing,
            category: null,
            seller: {
              sellerId: listing.farmerId ?? "",
              sellerName: null,
              businessName: null,
              profilePhotoUrl: null,
              mobileNumber: null,
              location: null,
            },
          };
      setEditDetails(detail);
      if (imageResult.status === "fulfilled") {
        setEditImages(imageResult.value);
      } else {
        setEditError("Existing images could not be loaded. Listing text can still be edited.");
      }
    } catch (requestError) {
      setEditing(null);
      setEditError(requestMessage(requestError));
    }
  }

  async function saveEdit(
    listing: ProduceListingUpdate,
    imageChanges: ListingImageChanges,
  ): Promise<ListingMutationResult> {
    if (!firebaseUser || !editing || saving) {
      return { errorMessage: "Please sign in again before saving this listing." };
    }
    setSaving(true);
    setUploadStatus("Saving listing…");
    setEditError("");
    try {
      await updateProduceListing(firebaseUser, editing.id, listing);
      const deletedImageIds: string[] = [];
      const uploadedFiles: File[] = [];
      const uploadedImages: ListingImage[] = [];
      const imageErrors: string[] = [];

      for (const imageId of imageChanges.removeImageIds) {
        setUploadStatus("Removing an image…");
        try {
          await deleteListingImage(firebaseUser, editing.id, imageId);
          deletedImageIds.push(imageId);
        } catch (requestError) {
          imageErrors.push(listingImageErrorMessage(requestError));
        }
      }
      for (let index = 0; index < imageChanges.images.length; index += 1) {
        const image = imageChanges.images[index];
        setUploadStatus(`Uploading ${image.name} (${index + 1} of ${imageChanges.images.length})…`);
        try {
          uploadedImages.push(await uploadListingImage(firebaseUser, editing.id, image));
          uploadedFiles.push(image);
        } catch (requestError) {
          imageErrors.push(listingImageErrorMessage(requestError));
        }
      }

      await loadPage(pageNumber);
      if (imageErrors.length > 0) {
        setNoticeText("Your listing details were updated. Some image changes need attention.");
        return {
          deletedImageIds,
          uploadedFiles,
          uploadedImages,
          errorMessage: [...new Set(imageErrors)].join(" "),
        };
      }

      setEditing(null);
      setEditDetails(null);
      setNoticeText("Your listing was updated.");
      return { deletedImageIds, uploadedFiles, uploadedImages };
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        return { errorMessage: "Your session has expired. Sign in again and retry." };
      }
      if (requestError instanceof ApiError && requestError.status === 429) {
        return { errorMessage: "Too many requests. Please wait a moment and try again." };
      }
      return { errorMessage: requestMessage(requestError) };
    } finally {
      setSaving(false);
      setUploadStatus("");
    }
  }

  async function confirmStatusChange() {
    if (!firebaseUser || !statusConfirmation || statusSubmissionInFlight.current) return;
    statusSubmissionInFlight.current = true;
    setStatusChanging(true);
    setStatusError("");
    try {
      await changeProduceListingStatus(
        firebaseUser,
        statusConfirmation.listing.id,
        statusConfirmation.status,
      );
      await loadPage(pageNumber);
      setStatusConfirmation(null);
      setNoticeText(
        `Listing status changed to ${statusConfirmation.status}.`,
      );
    } catch (requestError) {
      setStatusError(statusActionMessage(requestError));
    } finally {
      statusSubmissionInFlight.current = false;
      setStatusChanging(false);
    }
  }

  const editDraft = editing && editDetails
    ? listingDraft({
        ...editing,
        category: editDetails.category,
      })
    : undefined;

  return (
    <div className="customer-dashboard">
      <Container>
        <div className="dashboard-page-heading">
          <div>
            <p className="dashboard-eyebrow">Marketplace</p>
            <h1>My Listings</h1>
            <p>Review and update the listings connected to your account.</p>
          </div>
          <div className="dashboard-heading-actions">
            <Link className="button button--outline button--medium" to="/account/">Dashboard</Link>
            <Link className="button button--primary button--medium" to="/account/listings/new/">Create listing</Link>
          </div>
        </div>

        {noticeText && <p className="dashboard-success" role="status">{noticeText}</p>}
        {editError && <p className="dashboard-inline-error" role="alert">{editError}</p>}

        {statusConfirmation && (
          <section className="dashboard-panel listing-status-confirmation" aria-labelledby="status-confirmation-title">
            <h2 id="status-confirmation-title">Change listing status</h2>
            <p>
              Change <strong>{statusConfirmation.listing.cropName}</strong> from{" "}
              <strong>{statusConfirmation.listing.status}</strong> to{" "}
              <strong>{statusConfirmation.status}</strong>?
              {statusConfirmation.status !== "ACTIVE"
                ? " This will remove it from the public marketplace and prevent new enquiries."
                : " This will make it available in the public marketplace again."}
            </p>
            {statusError && <p className="dashboard-inline-error" role="alert">{statusError}</p>}
            <div className="listing-status-confirmation__actions">
              <button
                className="button button--primary button--small"
                disabled={statusChanging}
                onClick={() => void confirmStatusChange()}
                type="button"
              >
                {statusChanging ? "Changing status…" : `Change to ${statusConfirmation.status}`}
              </button>
              <button
                className="button button--outline button--small"
                disabled={statusChanging}
                onClick={() => {
                  setStatusConfirmation(null);
                  setStatusError("");
                }}
                type="button"
              >
                Cancel
              </button>
            </div>
          </section>
        )}

        {editing && editDetails && editDraft && (
          <section aria-labelledby="edit-listing-title" className="dashboard-edit-panel">
            <div className="dashboard-panel__heading">
              <h2 id="edit-listing-title">Edit {editing.cropName}</h2>
              <button className="button button--text" onClick={() => setEditing(null)} type="button">Cancel</button>
            </div>
            {editError && <p className="dashboard-inline-error" role="alert">{editError}</p>}
            <ListingForm
              initial={editDraft}
              initialImages={editImages}
              mode="edit"
              onSubmit={saveEdit}
              saving={saving}
              uploadStatus={uploadStatus}
              submitLabel="Save changes"
            />
          </section>
        )}

        {loading ? (
          <div aria-label="Loading your listings" className="dashboard-skeleton-list dashboard-skeleton-list--cards" role="status">
            <span /><span /><span />
          </div>
        ) : error ? (
          <div className="dashboard-panel dashboard-inline-error" role="alert">
            <p>{error}</p>
            <button className="button button--outline button--small" onClick={() => void loadPage(pageNumber)} type="button">Try again</button>
          </div>
        ) : page?.empty ? (
          <section className="dashboard-panel dashboard-empty">
            <h2>No listings yet</h2>
            <p>When you create a marketplace listing, it will appear here.</p>
            <Link className="button button--primary button--medium" to="/account/listings/new/">Create your first listing</Link>
          </section>
        ) : (
          <>
            <p className="dashboard-listing-total">
              {page?.totalElements ?? 0} listing{page?.totalElements === 1 ? "" : "s"}
            </p>
            <div className="my-listings-grid">
              {page?.content.map((listing) => (
                <article className="dashboard-panel my-listing-card" key={listing.id}>
                  <div className="my-listing-card__top">
                    <span className="listing-type">{listing.listingType === "SELL" ? "For sale" : "Buying"}</span>
                    <span className={`listing-status listing-status--${listing.status.toLowerCase()}`}>{listing.status}</span>
                  </div>
                  <h2>{listing.cropName}</h2>
                  {listing.variety && <p className="my-listing-card__variety">{listing.variety}</p>}
                  <dl className="my-listing-details">
                    <div><dt>Quantity</dt><dd>{listing.quantity} {listing.unit.toLowerCase()}</dd></div>
                    <div><dt>Price</dt><dd>{listing.expectedPrice == null ? "Not specified" : `₹${listing.expectedPrice} / ${listing.priceUnit ?? listing.unit}`}</dd></div>
                    <div><dt>Location</dt><dd>{[listing.district, listing.state].filter(Boolean).join(", ")}</dd></div>
                    <div><dt>Harvest date</dt><dd>{listing.harvestDate}</dd></div>
                    <div><dt>Created</dt><dd>{formattedDate(listing.createdAt) ?? listing.createdAt}</dd></div>
                  </dl>
                  {listing.description && <p className="my-listing-description">{listing.description}</p>}
                  <div className="my-listing-card__actions">
                    <button className="button button--outline button--small" onClick={() => void beginEdit(listing)} type="button">
                      Edit listing
                    </button>
                    {(["ACTIVE", "SOLD", "INACTIVE"] as Listing["status"][])
                      .filter((status) => status !== listing.status)
                      .map((status) => (
                        <button
                          className="button button--text button--small"
                          key={status}
                          onClick={() => {
                            setStatusError("");
                            setStatusConfirmation({ listing, status });
                          }}
                          type="button"
                        >
                          Mark {status.charAt(0) + status.slice(1).toLowerCase()}
                        </button>
                      ))}
                  </div>
                </article>
              ))}
            </div>
            {page && page.totalPages > 1 && (
              <nav aria-label="My listings pages" className="dashboard-pagination">
                <button
                  className="button button--outline button--small"
                  disabled={page.first ?? page.number === 0}
                  onClick={() => void loadPage(Math.max(0, pageNumber - 1))}
                  type="button"
                >
                  Previous
                </button>
                <span>Page {page.number + 1} of {page.totalPages}</span>
                <button
                  className="button button--outline button--small"
                  disabled={page.last}
                  onClick={() => void loadPage(pageNumber + 1)}
                  type="button"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
        <p className="dashboard-form-note">
          Listing deletion is not available because the backend does not provide a delete operation.
        </p>
      </Container>
    </div>
  );
}

export default function MyListingsPage() {
  return <AuthGuard><MyListingsContent /></AuthGuard>;
}
