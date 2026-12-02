import { AuthGuard } from "../components/auth/AuthGuard";
import { useAuth } from "../lib/auth/AuthProvider";
import { useLocation } from "react-router";

export function meta() {
  return [
    { title: "Your account | FarmEZE" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function AccountContent() {
  const { profile } = useAuth();
  const location = useLocation();
  const locationState = location.state as { notice?: string } | null;

  return (
    <section className="auth-page">
      <div className="auth-card">
        {locationState?.notice === "admin-required" && (
          <p className="auth-message" role="status">
            An active admin account is required for that page.
          </p>
        )}
        <p className="section-heading__eyebrow">Your account</p>
        <h1>{profile?.fullName || "Welcome to FarmEZE"}</h1>
        <p>{profile?.phoneNumber}</p>
        {profile?.businessName && <p>{profile.businessName}</p>}
        <p className="auth-card__footer">
          Account status: <strong>{profile?.status}</strong>
        </p>
      </div>
    </section>
  );
}

export default function AccountPage() {
  return (
    <AuthGuard>
      <AccountContent />
    </AuthGuard>
  );
}
