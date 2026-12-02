import { AuthGuard } from "../components/auth/AuthGuard";
import { useAuth } from "../lib/auth/AuthProvider";

export function meta() {
  return [
    { title: "Administration | FarmEZE" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function AdminContent() {
  const { profile } = useAuth();

  return (
    <section className="auth-page">
      <div className="auth-card">
        <p className="section-heading__eyebrow">Administration</p>
        <h1>Admin access</h1>
        <p>Signed in as {profile?.phoneNumber}.</p>
      </div>
    </section>
  );
}

export default function AdminPage() {
  return (
    <AuthGuard adminOnly>
      <AdminContent />
    </AuthGuard>
  );
}
