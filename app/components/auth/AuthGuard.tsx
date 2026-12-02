import { Navigate, useLocation } from "react-router";
import { useAuth } from "../../lib/auth/AuthProvider";

interface AuthGuardProps {
  children: React.ReactNode;
  adminOnly?: boolean;
}

export function AuthGuard({
  children,
  adminOnly = false,
}: AuthGuardProps) {
  const { authIssue, firebaseUser, loading, profile, refreshProfile } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <section className="auth-page" aria-live="polite">
        <p>Restoring your FarmEZE session…</p>
      </section>
    );
  }

  if (!firebaseUser) {
    return (
      <Navigate
        to="/login/"
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    );
  }

  if (!profile) {
    const message =
      authIssue === "blocked"
        ? "This account cannot access FarmEZE. Please contact support."
        : authIssue === "configuration"
          ? "Sign-in is not configured. Please try again later."
          : "We couldn't load your account. Check your connection and try again.";
    return (
      <section className="auth-page">
        <div className="auth-card">
          <p role="alert">{message}</p>
          {authIssue !== "blocked" && (
            <button
              className="button button--primary button--medium"
              onClick={() => void refreshProfile().catch(() => undefined)}
              type="button"
            >
              Try again
            </button>
          )}
        </div>
      </section>
    );
  }

  if (adminOnly && profile.role !== "ADMIN") {
    return <Navigate to="/account/" replace state={{ notice: "admin-required" }} />;
  }

  if (profile.status !== "ACTIVE") {
    return <Navigate to="/login" replace state={{ notice: "blocked" }} />;
  }

  return children;
}
