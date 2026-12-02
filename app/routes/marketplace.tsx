import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { Container } from "../components/common/Container";
import { ListingCardImage } from "../components/marketplace/ListingImages";
import { ApiError, getMarketplaceListings, type ListingPage } from "../lib/auth/api";

export function meta() {
  return [
    { title: "Browse Marketplace | FarmEZE" },
    { name: "description", content: "Browse active produce listings on the FarmEZE marketplace." },
  ];
}

function marketplaceError(error: unknown) {
  if (error instanceof ApiError && error.code === "network") {
    return "We couldn't connect to FarmEZE. Check your connection and try again.";
  }
  if (error instanceof ApiError && error.status === 429) {
    return "Too many requests. Please wait a moment and try again.";
  }
  return "We couldn't load marketplace listings. Please try again.";
}

export default function MarketplacePage() {
  const [page, setPage] = useState<ListingPage | null>(null);
  const [pageNumber, setPageNumber] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPage = useCallback(async (requestedPage = 0) => {
    setLoading(true);
    setError("");
    try {
      setPage(await getMarketplaceListings(requestedPage));
      setPageNumber(requestedPage);
    } catch (requestError) {
      setError(marketplaceError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMarketplaceListings(0)
      .then((result) => {
        if (active) {
          setPage(result);
          setPageNumber(0);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(marketplaceError(requestError));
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
  }, []);

  return (
    <div className="customer-dashboard">
      <Container>
        <div className="dashboard-page-heading">
          <div>
            <p className="dashboard-eyebrow">FarmEZE Marketplace</p>
            <h1>Browse produce listings</h1>
            <p>Current active listings shared through the FarmEZE marketplace.</p>
          </div>
          <Link className="button button--primary button--medium" to="/account/listings/new/">Create listing</Link>
        </div>

        {loading ? (
          <div aria-label="Loading marketplace" className="dashboard-skeleton-list dashboard-skeleton-list--cards" role="status">
            <span /><span /><span />
          </div>
        ) : error ? (
          <div className="dashboard-panel dashboard-inline-error" role="alert">
            <p>{error}</p>
            <button className="button button--outline button--small" onClick={() => void loadPage(pageNumber)} type="button">Try again</button>
          </div>
        ) : page?.empty ? (
          <section className="dashboard-panel dashboard-empty">
            <h2>No active listings are available</h2>
            <p>There are no marketplace listings to show right now.</p>
          </section>
        ) : (
          <>
            <p className="dashboard-listing-total">
              {page?.totalElements ?? 0} active listing{page?.totalElements === 1 ? "" : "s"}
            </p>
            <div className="my-listings-grid">
              {page?.content.map((listing) => (
                <Link
                  aria-label={`View listing details for ${listing.cropName}`}
                  className="marketplace-listing-card-link"
                  key={listing.id}
                  to={`/marketplace/${encodeURIComponent(listing.id)}/`}
                >
                  <article className="dashboard-panel my-listing-card marketplace-listing-card">
                    <ListingCardImage listingId={listing.id} title={listing.cropName} />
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
                    </dl>
                  </article>
                </Link>
              ))}
            </div>
            {page && page.totalPages > 1 && (
              <nav aria-label="Marketplace pages" className="dashboard-pagination">
                <button className="button button--outline button--small" disabled={page.first ?? page.number === 0} onClick={() => void loadPage(Math.max(0, pageNumber - 1))} type="button">Previous</button>
                <span>Page {page.number + 1} of {page.totalPages}</span>
                <button className="button button--outline button--small" disabled={page.last} onClick={() => void loadPage(pageNumber + 1)} type="button">Next</button>
              </nav>
            )}
          </>
        )}
      </Container>
    </div>
  );
}
