import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { AuthGuard } from "../components/auth/AuthGuard";
import { Container } from "../components/common/Container";
import { useAuth } from "../lib/auth/AuthProvider";
import {
  ApiError,
  getProduceEnquiry,
  updateProduceEnquiryStatus,
  type ProduceEnquiry,
  type ProduceEnquiryStatus,
} from "../lib/auth/api";

export function meta() {
  return [
    { title: "Enquiry details | FarmEZE" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function requestMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    return "Your session has expired. Sign in again to view this enquiry.";
  }
  if (error instanceof ApiError && error.status === 403) {
    return "You’re not authorized to view or update this enquiry.";
  }
  if (error instanceof ApiError && error.status === 404) {
    return "This enquiry could not be found.";
  }
  if (error instanceof ApiError && error.status === 429) {
    return "Too many requests. Please wait a moment and try again.";
  }
  if (error instanceof ApiError && error.code === "network") {
    return "We couldn't connect to FarmEZE. Check your connection and try again.";
  }
  return "We couldn't load this enquiry. Please try again.";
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

function allowedStatusActions(status: ProduceEnquiryStatus): ProduceEnquiryStatus[] {
  if (status === "PENDING") {
    return ["ACCEPTED", "REJECTED"];
  }
  if (status === "ACCEPTED") {
    return ["CLOSED"];
  }
  return [];
}

function EnquiryDetailContent() {
  const { id } = useParams();
  const { firebaseUser, profile } = useAuth();
  const [enquiry, setEnquiry] = useState<ProduceEnquiry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [refreshWarning, setRefreshWarning] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadEnquiry = useCallback(async (isActive: () => boolean = () => true) => {
    if (!firebaseUser || !id) {
      if (isActive()) {
        setError("This enquiry could not be found.");
        setLoading(false);
      }
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await getProduceEnquiry(firebaseUser, id);
      if (isActive()) {
        setEnquiry(result);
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
  }, [firebaseUser, id]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadEnquiry(() => active);
      }
    });
    return () => {
      active = false;
    };
  }, [loadEnquiry]);

  async function changeStatus(status: ProduceEnquiryStatus) {
    if (!firebaseUser || !enquiry || updating) {
      return;
    }
    const action = status.toLowerCase();
    if (!window.confirm(`Are you sure you want to ${action} this enquiry?`)) {
      return;
    }
    setUpdating(true);
    setActionError("");
    setRefreshWarning("");
    try {
      const updated = await updateProduceEnquiryStatus(firebaseUser, enquiry.id, status);
      setEnquiry(updated);
      try {
        setEnquiry(await getProduceEnquiry(firebaseUser, enquiry.id));
      } catch {
        setRefreshWarning("The status was updated, but we couldn't refresh the enquiry details.");
      }
    } catch (requestError) {
      setActionError(requestMessage(requestError));
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="customer-dashboard">
        <Container>
          <div aria-label="Loading enquiry details" className="dashboard-panel" role="status">
            Loading enquiry details…
          </div>
        </Container>
      </div>
    );
  }

  if (error || !enquiry) {
    return (
      <div className="customer-dashboard">
        <Container>
          <section aria-labelledby="enquiry-unavailable-title" className="dashboard-panel dashboard-empty">
            <h1 id="enquiry-unavailable-title">Enquiry unavailable</h1>
            <p role="alert">{error || "This enquiry could not be found."}</p>
            <button
              className="button button--outline button--small"
              onClick={() => void loadEnquiry()}
              type="button"
            >
              Try again
            </button>
            <Link className="dashboard-text-link" to="/account/enquiries/">Back to enquiries</Link>
          </section>
        </Container>
      </div>
    );
  }

  const isOwner = profile?.id === enquiry.farmerId;
  const actions = isOwner ? allowedStatusActions(enquiry.status) : [];
  const backToList = isOwner
    ? "/account/enquiries/?view=received"
    : "/account/enquiries/";

  return (
    <div className="customer-dashboard">
      <Container>
        <Link className="dashboard-text-link listing-detail__back" to={backToList}>
          Back to enquiries
        </Link>
        <article className="dashboard-panel enquiry-detail">
          <div className="dashboard-panel__heading">
            <div>
              <p className="dashboard-eyebrow">Marketplace enquiry</p>
              <h1>{enquiry.cropName}{enquiry.variety ? ` · ${enquiry.variety}` : ""}</h1>
            </div>
            <span className={`enquiry-status enquiry-status--${enquiry.status.toLowerCase()}`}>
              {enquiry.status}
            </span>
          </div>
          <dl className="enquiry-detail__facts">
            <div>
              <dt>Requested quantity</dt>
              <dd>{enquiry.requestedQuantity} {enquiry.unit.toLowerCase()}</dd>
            </div>
            <div>
              <dt>Submitted</dt>
              <dd>{displayDate(enquiry.createdAt)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{displayDate(enquiry.updatedAt)}</dd>
            </div>
            <div>
              <dt>{isOwner ? "Buyer" : "Seller"}</dt>
              <dd>
                {isOwner
                  ? enquiry.buyerDisplayName || "Buyer details are not provided by the enquiry API."
                  : "Seller contact details are not provided by the enquiry API."}
              </dd>
            </div>
          </dl>
          <section className="enquiry-detail__message">
            <h2>Message</h2>
            <p>{enquiry.message || "No message was included."}</p>
          </section>
          <Link className="dashboard-text-link" to={`/marketplace/${encodeURIComponent(enquiry.listingId)}/`}>
            View related listing
          </Link>

          {isOwner && (
            <section aria-labelledby="enquiry-actions-title" className="enquiry-detail__actions">
              <h2 id="enquiry-actions-title">Manage enquiry</h2>
              {actions.length ? (
                <div className="listing-enquiry__actions">
                  {actions.map((status) => (
                    <button
                      className={status === "REJECTED" ? "button button--outline button--medium" : "button button--primary button--medium"}
                      disabled={updating}
                      key={status}
                      onClick={() => void changeStatus(status)}
                      type="button"
                    >
                      {updating ? "Updating…" : status === "CLOSED" ? "Close enquiry" : status === "ACCEPTED" ? "Accept enquiry" : "Reject enquiry"}
                    </button>
                  ))}
                </div>
              ) : (
                <p>No status actions are available for this enquiry.</p>
              )}
              {updating && <p aria-live="polite" role="status">Updating enquiry status…</p>}
              {actionError && <p className="dashboard-inline-error" role="alert">{actionError}</p>}
              {refreshWarning && <p className="dashboard-inline-error" role="alert">{refreshWarning}</p>}
            </section>
          )}
          {!isOwner && (
            <p className="enquiry-detail__notice">
              Responses and messaging are not supported by the enquiry API.
            </p>
          )}
        </article>
      </Container>
    </div>
  );
}

export default function EnquiryDetailPage() {
  return (
    <AuthGuard>
      <EnquiryDetailContent />
    </AuthGuard>
  );
}
