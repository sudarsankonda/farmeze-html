import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { Container } from "../components/common/Container";
import { ListingImageGallery } from "../components/marketplace/ListingImages";
import { useAuth } from "../lib/auth/AuthProvider";
import {
  ApiError,
  createProduceEnquiry,
  getListingDetail,
  getListingImages,
  type ListingDetail,
  type ListingImage,
} from "../lib/auth/api";
import {
  beginPendingSubmission,
  clearPendingSubmission,
  enquiryPayloadFingerprint,
  IdempotencyConflictError,
} from "../lib/idempotency";

export function meta() {
  return [
    { title: "Listing details | FarmEZE" },
    { name: "description", content: "View details for a FarmEZE marketplace listing." },
  ];
}

function requestMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 404) {
    return "This listing is no longer available.";
  }
  if (error instanceof ApiError && error.status === 429) {
    return "Too many requests. Please wait a moment and try again.";
  }
  if (error instanceof ApiError && error.code === "network") {
    return "We couldn't connect to FarmEZE. Check your connection and try again.";
  }
  return "We couldn't load this listing. Please try again.";
}

function formattedDate(value: string) {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
}

function enquiryError(error: unknown) {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          return "This enquiry conflicts with an earlier request. Review the details; do not resubmit blindly.";
        }
        if (error.status === 400) {
          return "Check the requested quantity and message, then try again.";
        }
        if (error.status === 401) {
          return "Your session has expired. Sign in again to contact this seller.";
        }
        if (error.status === 403) {
          return "You’re not allowed to enquire about this listing.";
        }
        if (error.status === 404) {
          return "This listing is no longer available for enquiries.";
        }
        if (error.status === 429) {
          return "Too many requests. Please wait a moment and try again.";
        }
        if (error.code === "network") {
          return "We couldn’t connect to FarmEZE. Check your connection and try again.";
        }
      }
      return "We couldn’t send your enquiry. Please try again.";
}

const unitFactors = { KG: 1, QUINTAL: 100, TONNE: 1000 } as const;

export default function ListingDetailPage() {
  const { id } = useParams();
      const { firebaseUser, isAuthenticated, profile } = useAuth();
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [images, setImages] = useState<ListingImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);
      const [showEnquiryForm, setShowEnquiryForm] = useState(false);
      const [requestedQuantity, setRequestedQuantity] = useState("");
      const [enquiryUnit, setEnquiryUnit] = useState<ListingDetail["unit"]>("KG");
      const [enquiryMessage, setEnquiryMessage] = useState("");
      const [enquiryErrorMessage, setEnquiryErrorMessage] = useState("");
      const [enquirySuccess, setEnquirySuccess] = useState(false);
      const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
      const submissionInFlight = useRef(false);

  const loadListing = useCallback(async (isActive: () => boolean = () => true) => {
    setLoading(true);
    setError("");
    setImageError(false);
    setListing(null);
    setImages([]);
    if (!id) {
      if (isActive()) {
        setError("This listing is no longer available.");
        setLoading(false);
      }
      return;
    }

    const [listingResult, imagesResult] = await Promise.allSettled([
      getListingDetail(id),
      getListingImages(id),
    ]);

    if (!isActive()) {
      return;
    }
    if (listingResult.status === "fulfilled") {
      setListing(listingResult.value);
    } else {
      setError(requestMessage(listingResult.reason));
    }
    if (imagesResult.status === "fulfilled") {
      setImages(imagesResult.value);
    } else {
      setImageError(true);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => loadListing(() => active));
    return () => {
      active = false;
    };
  }, [loadListing]);

  if (loading) {
    return (
      <div className="customer-dashboard">
        <Container>
          <div aria-label="Loading listing details" className="dashboard-panel" role="status">
            Loading listing details…
          </div>
        </Container>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="customer-dashboard">
        <Container>
          <section aria-labelledby="listing-unavailable-title" className="dashboard-panel dashboard-empty">
            <h1 id="listing-unavailable-title">Listing unavailable</h1>
            <p role="alert">{error || "This listing is no longer available."}</p>
            {error && error !== "This listing is no longer available." && (
              <button
                className="button button--outline button--small"
                onClick={() => void loadListing()}
                type="button"
              >
                Try again
              </button>
            )}
            <Link className="dashboard-text-link" to="/marketplace/">Back to Marketplace</Link>
          </section>
        </Container>
      </div>
    );
  }

  if (listing.status !== "ACTIVE") {
    return (
      <div className="customer-dashboard">
        <Container>
          <section aria-labelledby="listing-unavailable-title" className="dashboard-panel dashboard-empty">
            <h1 id="listing-unavailable-title">Listing unavailable</h1>
            <p role="alert">
              This listing is currently <strong>{listing.status}</strong> and cannot receive enquiries.
            </p>
            <Link className="dashboard-text-link" to="/account/listings/">Back to My Listings</Link>
            <Link className="dashboard-text-link" to="/marketplace/">Back to Marketplace</Link>
          </section>
        </Container>
      </div>
    );
  }

  const currentListing = listing;
  const sellerName = currentListing.seller.sellerName || currentListing.seller.businessName;
  const createdDate = formattedDate(currentListing.createdAt);
  const location = [currentListing.district, currentListing.state].filter(Boolean).join(", ");
  const canEnquire =
    isAuthenticated &&
    profile?.status === "ACTIVE" &&
    currentListing.listingType === "SELL" &&
    currentListing.status === "ACTIVE" &&
    currentListing.farmerId !== profile.id;

  function openEnquiryForm() {
    setRequestedQuantity(String(currentListing.quantity));
    setEnquiryUnit(currentListing.unit);
    setEnquiryMessage("");
    setEnquiryErrorMessage("");
    setShowEnquiryForm(true);
  }

  async function submitEnquiry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firebaseUser || !canEnquire || submissionInFlight.current) {
      return;
    }
    const quantity = Number(requestedQuantity);
    const message = enquiryMessage.trim();
    if (
      !/^\d{1,9}(\.\d{1,3})?$/.test(requestedQuantity) ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      quantity * unitFactors[enquiryUnit] > currentListing.quantity * unitFactors[currentListing.unit]
    ) {
      setEnquiryErrorMessage("Enter a quantity within the available listing amount (up to 3 decimal places).");
      return;
    }
    if (!message || message.length > 2000) {
      setEnquiryErrorMessage("Enter a message of 1 to 2000 characters.");
      return;
    }

    submissionInFlight.current = true;
    setSubmittingEnquiry(true);
    setEnquiryErrorMessage("");
    try {
      const payload = {
        listingId: currentListing.id,
        requestedQuantity: quantity,
        unit: enquiryUnit,
        message,
      };
      const enquiryFingerprint = enquiryPayloadFingerprint(payload);
      let pending;
      try {
        pending = beginPendingSubmission(
          firebaseUser.uid,
          `enquiry-create:${currentListing.id}`,
          JSON.parse(enquiryFingerprint),
        );
      } catch (requestError) {
        if (requestError instanceof IdempotencyConflictError) {
          setEnquiryErrorMessage("The enquiry details changed from an earlier pending request. Review or cancel this form before starting a new enquiry.");
          return;
        } else {
          throw requestError;
        }
      }
      await createProduceEnquiry(firebaseUser, payload, pending.key);
      clearPendingSubmission(firebaseUser.uid, `enquiry-create:${currentListing.id}`);
      setShowEnquiryForm(false);
      setEnquirySuccess(true);
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        (requestError.status === 400 || requestError.status === 404)
      ) {
        clearPendingSubmission(firebaseUser.uid, `enquiry-create:${currentListing.id}`);
      }
      setEnquiryErrorMessage(enquiryError(requestError));
    } finally {
      submissionInFlight.current = false;
      setSubmittingEnquiry(false);
    }
  }

  return (
    <div className="customer-dashboard">
      <Container>
        <Link className="dashboard-text-link listing-detail__back" to="/marketplace/">
          Back to Marketplace
        </Link>
        <article className="listing-detail dashboard-panel">
          <ListingImageGallery
            images={images}
            listingId={listing.id}
            title={listing.cropName}
          />
          {imageError && (
            <p className="dashboard-inline-error" role="alert">
              Listing images couldn’t be loaded. The listing details are still available.
            </p>
          )}
          <div className="listing-detail__content">
            <div className="my-listing-card__top">
              <span className="listing-type">
                {currentListing.listingType === "SELL" ? "For sale" : "Buying"}
              </span>
              <span className={`listing-status listing-status--${currentListing.status.toLowerCase()}`}>
                {currentListing.status}
              </span>
            </div>
            <h1>{currentListing.cropName}</h1>
            {currentListing.category && <p className="listing-detail__category">{currentListing.category}</p>}
            <dl className="listing-detail__facts">
              <div>
                <dt>Quantity</dt>
                <dd>{currentListing.quantity} {currentListing.unit.toLowerCase()}</dd>
              </div>
              <div>
                <dt>Price</dt>
                <dd>
                  {currentListing.expectedPrice == null
                    ? "Not specified"
                    : `₹${currentListing.expectedPrice} / ${currentListing.priceUnit ?? currentListing.unit}`}
                </dd>
              </div>
              {location && (
                <div>
                  <dt>Location</dt>
                  <dd>{location}</dd>
                </div>
              )}
              {currentListing.harvestDate && (
                <div>
                  <dt>Harvest date</dt>
                  <dd>{formattedDate(currentListing.harvestDate) ?? currentListing.harvestDate}</dd>
                </div>
              )}
              {createdDate && (
                <div>
                  <dt>Listed</dt>
                  <dd>{createdDate}</dd>
                </div>
              )}
            </dl>
            {currentListing.description && (
              <section className="listing-detail__description">
                <h2>Description</h2>
                <p>{currentListing.description}</p>
              </section>
            )}
            {(sellerName || currentListing.seller.location) && (
              <section className="listing-detail__seller">
                <h2>Seller</h2>
                {sellerName && <p>{sellerName}</p>}
                {currentListing.seller.location && <p>{currentListing.seller.location}</p>}
              </section>
            )}
            {canEnquire && (
              <section aria-labelledby="contact-seller-heading" className="listing-enquiry">
                <h2 id="contact-seller-heading">Contact Seller</h2>
                <p>Send an enquiry about {currentListing.cropName}. Seller phone numbers are not shared here.</p>
                {enquirySuccess && (
                  <p className="dashboard-success" role="status">
                    Your enquiry was sent successfully.
                  </p>
                )}
                {!showEnquiryForm ? (
                  <button
                    className="button button--primary button--medium"
                    onClick={openEnquiryForm}
                    type="button"
                  >
                    Contact Seller
                  </button>
                ) : (
                  <form className="listing-enquiry__form" onSubmit={(event) => void submitEnquiry(event)}>
                    <p className="listing-enquiry__context">
                      <strong>{currentListing.cropName}</strong>
                      {currentListing.variety && ` · ${currentListing.variety}`}
                      <span>
                        Available: {currentListing.quantity} {currentListing.unit.toLowerCase()}
                      </span>
                    </p>
                    <label htmlFor="enquiry-quantity">Requested quantity</label>
                    <div className="listing-enquiry__quantity">
                      <input
                        autoComplete="off"
                        id="enquiry-quantity"
                        inputMode="decimal"
                        max="999999999"
                        min="0.001"
                        onChange={(event) => setRequestedQuantity(event.target.value)}
                        required
                        step="0.001"
                        type="number"
                        value={requestedQuantity}
                      />
                      <select
                        aria-label="Quantity unit"
                        onChange={(event) => setEnquiryUnit(event.target.value as ListingDetail["unit"])}
                        value={enquiryUnit}
                      >
                        <option value="KG">KG</option>
                        <option value="QUINTAL">QUINTAL</option>
                        <option value="TONNE">TONNE</option>
                      </select>
                    </div>
                    <label htmlFor="enquiry-message">Message</label>
                    <textarea
                      id="enquiry-message"
                      maxLength={2000}
                      onChange={(event) => setEnquiryMessage(event.target.value)}
                      required
                      rows={4}
                      value={enquiryMessage}
                    />
                    <p className="listing-enquiry__count">{enquiryMessage.length}/2000 characters</p>
                    {enquiryErrorMessage && <p className="dashboard-inline-error" role="alert">{enquiryErrorMessage}</p>}
                    <div className="listing-enquiry__actions">
                      <button
                        className="button button--primary button--medium"
                        disabled={submittingEnquiry}
                        type="submit"
                      >
                        {submittingEnquiry ? "Sending enquiry…" : "Send enquiry"}
                      </button>
                      <button
                        className="button button--outline button--medium"
                        disabled={submittingEnquiry}
                        onClick={() => {
                          if (firebaseUser) {
                            clearPendingSubmission(firebaseUser.uid, `enquiry-create:${currentListing.id}`);
                          }
                          setShowEnquiryForm(false);
                        }}
                        type="button"
                      >
                        Cancel
                      </button>
                    </div>
                    {submittingEnquiry && <p aria-live="polite" role="status">Sending your enquiry…</p>}
                  </form>
                )}
              </section>
            )}
          </div>
        </article>
      </Container>
    </div>
  );
}
