import { ArrowRight, BookOpen, CloudSun, Leaf, MessageCircle, Plus, ScanSearch, Store, UserRound } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { AuthGuard } from "../components/auth/AuthGuard";
import { Container } from "../components/common/Container";
import { useAuth } from "../lib/auth/AuthProvider";
import { ApiError, getMyListings, type ListingPage } from "../lib/auth/api";

export function meta() {
  return [
    { title: "Customer dashboard | FarmEZE" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function listingError(error: unknown) {
  if (error instanceof ApiError && error.status === 403) {
    return "Your account cannot access listings right now. Please contact support if you think this is a mistake.";
  }
  if (error instanceof ApiError && error.status === 401) {
    return "Your session has expired. Sign in again to view your listings.";
  }
  if (error instanceof ApiError && error.code === "network") {
    return "We couldn't connect to FarmEZE. Check your connection and try again.";
  }
  return "We couldn't load your listings. Please try again.";
}

function DashboardContent() {
  const { firebaseUser, profile } = useAuth();
  const [listings, setListings] = useState<ListingPage | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadListings = useCallback(async () => {
    if (!firebaseUser) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      setListings(await getMyListings(firebaseUser, 0, 3));
    } catch (requestError) {
      setError(listingError(requestError));
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) {
      return;
    }
    let active = true;
    getMyListings(firebaseUser, 0, 3)
      .then((result) => {
        if (active) {
          setListings(result);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(listingError(requestError));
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

  const name = profile?.fullName?.trim() || "there";
  const location = [profile?.village, profile?.district, profile?.state]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(", ");

  return (
    <div className="customer-dashboard">
      <Container>
        <section aria-labelledby="dashboard-title" className="dashboard-welcome">
          <div>
            <p className="dashboard-eyebrow">Your FarmEZE dashboard</p>
            <h1 id="dashboard-title">Welcome, {name}</h1>
            <p>
              Keep your account up to date and manage your marketplace activity
              from one place.
            </p>
          </div>
          <span className="dashboard-account-status">
            <span aria-hidden="true" className="dashboard-status-dot" />
            Active account
          </span>
        </section>

        <nav aria-label="Customer shortcuts" className="dashboard-shortcuts">
          <Link className="dashboard-shortcut" to="/marketplace/">
            <span className="dashboard-shortcut__icon"><Store aria-hidden="true" /></span>
            <span><strong>Browse Marketplace</strong><small>Explore current listings</small></span>
            <ArrowRight aria-hidden="true" className="dashboard-shortcut__arrow" size={18} />
          </Link>
          <Link className="dashboard-shortcut" to="/account/listings/">
            <span className="dashboard-shortcut__icon"><Leaf aria-hidden="true" /></span>
            <span><strong>My Listings</strong><small>View and manage your listings</small></span>
            <ArrowRight aria-hidden="true" className="dashboard-shortcut__arrow" size={18} />
          </Link>
          <Link className="dashboard-shortcut" to="/account/listings/new/">
            <span className="dashboard-shortcut__icon"><Plus aria-hidden="true" /></span>
            <span><strong>Create Listing</strong><small>Share produce with the marketplace</small></span>
            <ArrowRight aria-hidden="true" className="dashboard-shortcut__arrow" size={18} />
          </Link>
          <Link className="dashboard-shortcut" to="/account/enquiries/">
            <span className="dashboard-shortcut__icon"><MessageCircle aria-hidden="true" /></span>
            <span><strong>My Enquiries</strong><small>Track enquiries you have sent</small></span>
            <ArrowRight aria-hidden="true" className="dashboard-shortcut__arrow" size={18} />
          </Link>
          <Link className="dashboard-shortcut" to="/account/enquiries/?view=received">
            <span className="dashboard-shortcut__icon"><MessageCircle aria-hidden="true" /></span>
            <span><strong>Received Enquiries</strong><small>Review enquiries on your listings</small></span>
            <ArrowRight aria-hidden="true" className="dashboard-shortcut__arrow" size={18} />
          </Link>
          <Link className="dashboard-shortcut" to="/account/profile/">
            <span className="dashboard-shortcut__icon"><UserRound aria-hidden="true" /></span>
            <span><strong>Edit Profile</strong><small>Update your account information</small></span>
            <ArrowRight aria-hidden="true" className="dashboard-shortcut__arrow" size={18} />
          </Link>
        </nav>

        <div className="dashboard-content-grid">
          <section aria-labelledby="recent-listings-title" className="dashboard-panel">
            <div className="dashboard-panel__heading">
              <div>
                <p className="dashboard-eyebrow">Marketplace</p>
                <h2 id="recent-listings-title">Your recent listings</h2>
              </div>
              <Link className="dashboard-text-link" to="/account/listings/">
                View all <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </div>

            {loading ? (
              <div aria-label="Loading your listings" className="dashboard-skeleton-list" role="status">
                <span /><span /><span />
              </div>
            ) : error ? (
              <div className="dashboard-inline-error" role="alert">
                <p>{error}</p>
                <button className="button button--outline button--small" onClick={() => void loadListings()} type="button">
                  Try again
                </button>
              </div>
            ) : listings?.empty ? (
              <div className="dashboard-empty">
                <p>You haven’t created any listings yet.</p>
                <Link className="dashboard-text-link" to="/account/listings/new/">
                  Create your first listing <ArrowRight aria-hidden="true" size={16} />
                </Link>
              </div>
            ) : (
              <>
                <p className="dashboard-listing-total">
                  {listings?.totalElements ?? 0} total listing{listings?.totalElements === 1 ? "" : "s"}
                </p>
                <div className="dashboard-recent-list">
                  {listings?.content.map((listing) => (
                    <article className="dashboard-recent-item" key={listing.id}>
                      <div>
                        <h3>{listing.cropName}</h3>
                        <p>{listing.quantity} {listing.unit.toLowerCase()} · {listing.district}</p>
                      </div>
                      <span className={`listing-status listing-status--${listing.status.toLowerCase()}`}>
                        {listing.status}
                      </span>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>

          <section aria-labelledby="account-information-title" className="dashboard-panel">
            <div className="dashboard-panel__heading">
              <div>
                <p className="dashboard-eyebrow">Account</p>
                <h2 id="account-information-title">Your information</h2>
              </div>
              <Link aria-label="Edit profile" className="dashboard-icon-link" to="/account/profile/">
                <UserRound aria-hidden="true" size={18} />
              </Link>
            </div>
            <dl className="dashboard-profile">
              <div><dt>Name</dt><dd>{profile?.fullName?.trim() || "Not provided"}</dd></div>
              <div><dt>Phone</dt><dd>{profile?.phoneNumber || "Not available"}</dd></div>
              {profile?.businessName && <div><dt>Business</dt><dd>{profile.businessName}</dd></div>}
              <div><dt>Location</dt><dd>{location || "Not provided"}</dd></div>
              <div><dt>Account status</dt><dd>{profile?.status === "ACTIVE" ? "Active" : "Unavailable"}</dd></div>
            </dl>
            <Link className="dashboard-text-link" to="/account/profile/">
              Manage account information <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </section>
        </div>

        <section aria-labelledby="farm-features-title" className="dashboard-features">
          <div className="dashboard-panel__heading">
            <div>
              <p className="dashboard-eyebrow">More from FarmEZE</p>
              <h2 id="farm-features-title">Explore farming resources</h2>
            </div>
            <Link className="dashboard-text-link" to="/features/">
              All features <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
          <div className="dashboard-feature-links">
            <Link to="/features/"><ScanSearch aria-hidden="true" /><span><strong>Crop Doctor</strong><small>Crop guidance information</small></span></Link>
            <Link to="/features/"><CloudSun aria-hidden="true" /><span><strong>Weather</strong><small>Weather information for planning</small></span></Link>
            <Link to="/features/"><BookOpen aria-hidden="true" /><span><strong>Learn</strong><small>Agricultural information</small></span></Link>
            <Link to="/contact/"><Store aria-hidden="true" /><span><strong>Farm Services</strong><small>Get in touch with FarmEZE</small></span></Link>
          </div>
        </section>
      </Container>
    </div>
  );
}

export default function AccountPage() {
  return (
    <AuthGuard>
      <DashboardContent />
    </AuthGuard>
  );
}
