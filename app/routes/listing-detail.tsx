import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Container } from "../components/common/Container";
import { ListingImageGallery } from "../components/marketplace/ListingImages";
import {
  ApiError,
  getListingDetail,
  getListingImages,
  type ListingDetail,
  type ListingImage,
} from "../lib/auth/api";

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

export default function ListingDetailPage() {
  const { id } = useParams();
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [images, setImages] = useState<ListingImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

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

  const sellerName = listing.seller.sellerName || listing.seller.businessName;
  const createdDate = formattedDate(listing.createdAt);
  const location = [listing.district, listing.state].filter(Boolean).join(", ");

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
                {listing.listingType === "SELL" ? "For sale" : "Buying"}
              </span>
              <span className={`listing-status listing-status--${listing.status.toLowerCase()}`}>
                {listing.status}
              </span>
            </div>
            <h1>{listing.cropName}</h1>
            {listing.category && <p className="listing-detail__category">{listing.category}</p>}
            <dl className="listing-detail__facts">
              <div>
                <dt>Quantity</dt>
                <dd>{listing.quantity} {listing.unit.toLowerCase()}</dd>
              </div>
              <div>
                <dt>Price</dt>
                <dd>
                  {listing.expectedPrice == null
                    ? "Not specified"
                    : `₹${listing.expectedPrice} / ${listing.priceUnit ?? listing.unit}`}
                </dd>
              </div>
              {location && (
                <div>
                  <dt>Location</dt>
                  <dd>{location}</dd>
                </div>
              )}
              {listing.harvestDate && (
                <div>
                  <dt>Harvest date</dt>
                  <dd>{formattedDate(listing.harvestDate) ?? listing.harvestDate}</dd>
                </div>
              )}
              {createdDate && (
                <div>
                  <dt>Listed</dt>
                  <dd>{createdDate}</dd>
                </div>
              )}
            </dl>
            {listing.description && (
              <section className="listing-detail__description">
                <h2>Description</h2>
                <p>{listing.description}</p>
              </section>
            )}
            {(sellerName || listing.seller.location) && (
              <section className="listing-detail__seller">
                <h2>Seller</h2>
                {sellerName && <p>{sellerName}</p>}
                {listing.seller.location && <p>{listing.seller.location}</p>}
              </section>
            )}
          </div>
        </article>
      </Container>
    </div>
  );
}
