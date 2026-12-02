import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { AuthGuard } from "../components/auth/AuthGuard";
import { Container } from "../components/common/Container";
import { useAuth } from "../lib/auth/AuthProvider";
import { ApiError, updateUserProfile } from "../lib/auth/api";

export function meta() {
  return [
    { title: "Edit profile | FarmEZE" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

function ProfileForm() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firebaseUser || saving) {
      return;
    }
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await updateUserProfile(firebaseUser, {
        fullName: value(form, "fullName"),
        businessName: value(form, "businessName"),
        village: value(form, "village"),
        mandal: value(form, "mandal"),
        district: value(form, "district"),
        state: value(form, "state"),
        pincode: value(form, "pincode"),
        profileImageUrl: profile?.profileImageUrl ?? null,
        sharePhoneNumberOnListings: profile?.sharePhoneNumberOnListings ?? false,
      });
      await refreshProfile();
      setSaved(true);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 403) {
        setError("Your account cannot update this profile right now.");
      } else if (requestError instanceof ApiError && requestError.code === "network") {
        setError("We couldn't connect to FarmEZE. Check your connection and try again.");
      } else {
        setError("We couldn't save your profile. Please review the information and try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="customer-dashboard">
      <Container>
        <div className="dashboard-page-heading">
          <div>
            <p className="dashboard-eyebrow">Account</p>
            <h1>Edit your profile</h1>
            <p>Update the information attached to your FarmEZE account.</p>
          </div>
          <Link className="dashboard-text-link" to="/account/">Back to dashboard</Link>
        </div>
        <form className="dashboard-panel dashboard-form" onSubmit={(event) => void submit(event)}>
          {error && <p className="dashboard-inline-error" role="alert">{error}</p>}
          {saved && <p className="dashboard-success" role="status">Your profile was updated.</p>}
          <div className="dashboard-form-grid">
            <label>Full name<input autoComplete="name" name="fullName" defaultValue={profile?.fullName ?? ""} /></label>
            <label>Business name<input name="businessName" defaultValue={profile?.businessName ?? ""} /></label>
            <label>Village<input name="village" defaultValue={profile?.village ?? ""} /></label>
            <label>Mandal<input name="mandal" defaultValue={profile?.mandal ?? ""} /></label>
            <label>District<input name="district" defaultValue={profile?.district ?? ""} /></label>
            <label>State<input name="state" defaultValue={profile?.state ?? ""} /></label>
            <label>PIN code<input autoComplete="postal-code" inputMode="numeric" name="pincode" defaultValue={profile?.pincode ?? ""} /></label>
          </div>
          <p className="dashboard-form-note">
            Phone number and verification status are managed by your sign-in account.
          </p>
          <button className="button button--primary button--medium" disabled={saving} type="submit">
            {saving ? "Saving…" : "Save profile"}
          </button>
        </form>
      </Container>
    </div>
  );
}

function value(form: FormData, name: string) {
  const text = String(form.get(name) ?? "").trim();
  return text || null;
}

export default function ProfilePage() {
  return <AuthGuard><ProfileForm /></AuthGuard>;
}
