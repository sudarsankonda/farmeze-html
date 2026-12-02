import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AuthGuard } from "../components/auth/AuthGuard";
import { Container } from "../components/common/Container";
import { useAuth } from "../lib/auth/AuthProvider";
import {
  ApiError,
  getMyEnquiries,
  getReceivedEnquiries,
  type ProduceEnquiry,
  type ProduceEnquiryPage,
} from "../lib/auth/api";

export function meta() {
  return [
    { title: "My Enquiries | FarmEZE" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function requestMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    return "Your session has expired. Sign in again to view enquiries.";
  }
  if (error instanceof ApiError && error.status === 403) {
    return "Your account cannot access these enquiries.";
  }
  if (error instanceof ApiError && error.status === 429) {
    return "Too many requests. Please wait a moment and try again.";
  }
  if (error instanceof ApiError && error.code === "network") {
    return "We couldn't connect to FarmEZE. Check your connection and try again.";
  }
  return "We couldn't load enquiries. Please try again.";
}

function displayDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
}

function EnquiryCard({
  enquiry,
  received,
}: {
  enquiry: ProduceEnquiry;
  received: boolean;
}) {
  return (
    <article className="enquiry-card">
      <div className="enquiry-card__heading">
        <div>
          <h2>
            <Link to={`/account/enquiries/${encodeURIComponent(enquiry.id)}/`}>
              {enquiry.cropName}
            </Link>
          </h2>
          {enquiry.variety && <p>{enquiry.variety}</p>}
        </div>
        <span className={`enquiry-status enquiry-status--${enquiry.status.toLowerCase()}`}>
          {enquiry.status}
        </span>
      </div>
      <dl className="enquiry-card__facts">
        <div>
          <dt>{received ? "Buyer" : "Seller"}</dt>
          <dd>
            {received
              ? enquiry.buyerDisplayName || "Buyer details unavailable"
              : "Seller details are not included with enquiries"}
          </dd>
        </div>
        <div>
          <dt>Quantity</dt>
          <dd>{enquiry.requestedQuantity} {enquiry.unit.toLowerCase()}</dd>
        </div>
        <div>
          <dt>Submitted</dt>
          <dd>{displayDate(enquiry.createdAt)}</dd>
        </div>
      </dl>
      {received && enquiry.message && (
        <p className="enquiry-card__message">{enquiry.message}</p>
      )}
      <Link
        className="dashboard-text-link"
        to={`/account/enquiries/${encodeURIComponent(enquiry.id)}/`}
      >
        View enquiry
      </Link>
    </article>
  );
}

function EnquiriesContent() {
  const { firebaseUser } = useAuth();
  const [searchParams] = useSearchParams();
  const received = searchParams.get("view") === "received";
  const [page, setPage] = useState<ProduceEnquiryPage | null>(null);
  const [pageNumber, setPageNumber] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPage = useCallback(async (
    requestedPage = 0,
    isActive: () => boolean = () => true,
  ) => {
    if (!firebaseUser) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = received
        ? await getReceivedEnquiries(firebaseUser, requestedPage)
        : await getMyEnquiries(firebaseUser, requestedPage);
      if (isActive()) {
        setPage(result);
        setPageNumber(result.number);
      }
    } catch (requestError) {
      if (isActive()) {
        setError(requestMessage(requestError));
      }
    } finally {
      if (isActive()) {
        setLoading(false);
      }
    }
  }, [firebaseUser, received]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadPage(0, () => active);
      }
    });
    return () => {
      active = false;
    };
  }, [loadPage]);

  const title = received ? "Received Enquiries" : "My Enquiries";

  return (
    <div className="customer-dashboard">
      <Container>
        <section aria-labelledby="enquiries-title" className="dashboard-panel enquiries-page">
          <div className="dashboard-panel__heading">
            <div>
              <p className="dashboard-eyebrow">Marketplace</p>
              <h1 id="enquiries-title">{title}</h1>
              <p className="enquiries-page__description">
                {received
                  ? "Enquiries about listings you own."
                  : "Enquiries you have sent to listing owners."}
              </p>
            </div>
          </div>
          <nav aria-label="Enquiry lists" className="enquiry-tabs">
            <Link
              aria-current={!received ? "page" : undefined}
              className={!received ? "enquiry-tabs__link enquiry-tabs__link--active" : "enquiry-tabs__link"}
              to="/account/enquiries/"
            >
              My Enquiries
            </Link>
            <Link
              aria-current={received ? "page" : undefined}
              className={received ? "enquiry-tabs__link enquiry-tabs__link--active" : "enquiry-tabs__link"}
              to="/account/enquiries/?view=received"
            >
              Received Enquiries
            </Link>
          </nav>

          {loading ? (
            <div aria-label={`Loading ${title.toLowerCase()}`} className="dashboard-panel__loading" role="status">
              Loading enquiries…
            </div>
          ) : error ? (
            <div className="dashboard-inline-error" role="alert">
              <p>{error}</p>
              <button
                className="button button--outline button--small"
                onClick={() => void loadPage(pageNumber)}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : !page?.content.length ? (
            <div className="dashboard-empty">
              <p>{received ? "There are no received enquiries yet." : "You haven't sent any enquiries yet."}</p>
              {!received && <Link className="dashboard-text-link" to="/marketplace/">Browse Marketplace</Link>}
            </div>
          ) : (
            <>
              <div className="enquiry-card-list">
                {page.content.map((enquiry) => (
                  <EnquiryCard enquiry={enquiry} key={enquiry.id} received={received} />
                ))}
              </div>
              <div aria-label="Enquiry pages" className="enquiry-pagination">
                <button
                  className="button button--outline button--small"
                  disabled={page.first ?? page.number <= 0}
                  onClick={() => void loadPage(Math.max(0, page.number - 1))}
                  type="button"
                >
                  Previous
                </button>
                <span>Page {page.number + 1} of {Math.max(page.totalPages, 1)}</span>
                <button
                  className="button button--outline button--small"
                  disabled={page.last}
                  onClick={() => void loadPage(page.number + 1)}
                  type="button"
                >
                  Next
                </button>
              </div>
            </>
          )}
        </section>
      </Container>
    </div>
  );
}

export default function EnquiriesPage() {
  return (
    <AuthGuard>
      <EnquiriesContent />
    </AuthGuard>
  );
}
