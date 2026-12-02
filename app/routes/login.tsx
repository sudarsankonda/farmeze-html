import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "../lib/auth/AuthProvider";
import { ApiError } from "../lib/auth/api";

export function meta() {
  return [
    { title: "Sign in | FarmEZE" },
    { name: "robots", content: "noindex, nofollow" },
  ];
}

interface LoginLocationState {
  from?: string;
  notice?: "blocked" | "admin-required";
}

function safeDestination(value: unknown): string {
  if (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    value !== "/admin" &&
    value !== "/admin/" &&
    !value.startsWith("/admin/")
  ) {
    return value;
  }
  return "/account/";
}

function errorMessage(error: unknown, isExpired: boolean) {
  if (isExpired) {
    return "That code has expired. Request a new code to continue.";
  }
  if (!(error instanceof ApiError)) {
    return "We couldn't sign you in. Please try again.";
  }
  if (error.status === 400) {
    return "That code is incorrect. Check it and try again.";
  }
  if (error.status === 403) {
    return "This account is blocked. Please contact FarmEZE support.";
  }
  if (error.status === 404) {
    return "This code has expired. Request a new code to continue.";
  }
  if (error.status === 429) {
    return `Too many attempts. Please wait${error.retryAfterSeconds ? ` ${error.retryAfterSeconds} seconds` : ""} before trying again.`;
  }
  if (error.status === 503 || error.code === "network") {
    return "We couldn't connect. Check your internet connection and try again.";
  }
  if (error.code === "configuration") {
    return "Sign-in is temporarily unavailable. Please try again later.";
  }
  return "We couldn't sign you in. Please try again.";
}

export default function LoginPage() {
  const { authIssue, isAuthenticated, loading, loginWithOtp, requestOtp } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = location.state as LoginLocationState | null;
  const destination = safeDestination(locationState?.from);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(null);
  const [verifyAvailableAt, setVerifyAvailableAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [busyAction, setBusyAction] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!expiresAt && !resendAvailableAt) {
      return;
    }
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, resendAvailableAt]);

  if (!loading && isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  const isExpired = expiresAt !== null && now >= expiresAt;
  const resendSeconds = resendAvailableAt
    ? Math.max(0, Math.ceil((resendAvailableAt - now) / 1000))
    : 0;
  const verifyWaitSeconds = verifyAvailableAt
    ? Math.max(0, Math.ceil((verifyAvailableAt - now) / 1000))
    : 0;
  const authNotice =
    authIssue === "blocked"
      ? "This account is blocked. Please contact FarmEZE support."
      : authIssue === "configuration"
        ? "Sign-in is temporarily unavailable. Please try again later."
        : authIssue === "unavailable"
          ? "We couldn't restore your session. Please try signing in again."
          : "";
  const formattedPhone = `+91${phone}`;

  async function sendCode(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone) || busyAction) {
      return;
    }
    setBusyAction("send");
    setError("");
    setNotice("");
    try {
      const challenge = await requestOtp(formattedPhone);
      const expiration = Date.parse(challenge.expiresAt);
      const resendAt = Date.parse(challenge.resendAvailableAt);
      if (!Number.isFinite(expiration) || !Number.isFinite(resendAt)) {
        throw new ApiError(0, "invalid-response");
      }
      setOtp("");
      setExpiresAt(expiration);
      setResendAvailableAt(resendAt);
      setVerifyAvailableAt(null);
      setNow(Date.now());
      setNotice("A verification code has been sent to your phone.");
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 400) {
        setError("Please wait before requesting another code.");
      } else if (requestError instanceof ApiError && requestError.status === 429) {
        const wait = requestError.retryAfterSeconds ?? 60;
        setResendAvailableAt(Date.now() + wait * 1000);
        setError(`Too many requests. Please wait ${wait} seconds before trying again.`);
      } else {
        setError(errorMessage(requestError, false));
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp) || busyAction || isExpired || verifyWaitSeconds > 0) {
      return;
    }
    setBusyAction("verify");
    setError("");
    setNotice("");
    try {
      await loginWithOtp(formattedPhone, otp);
      navigate(destination, { replace: true });
    } catch (verificationError) {
      if (verificationError instanceof ApiError && verificationError.status === 429) {
        const wait = verificationError.retryAfterSeconds ?? 60;
        setVerifyAvailableAt(Date.now() + wait * 1000);
        setNow(Date.now());
      }
      setError(errorMessage(verificationError, isExpired));
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <p className="section-heading__eyebrow">FarmEZE account</p>
        <h1>Sign in with your phone</h1>
        <p className="auth-card__intro">
          We’ll send a one-time verification code to your Indian mobile number.
        </p>

        {locationState?.notice === "blocked" && (
          <p className="auth-message auth-message--error" role="alert">
            This account is blocked. Please contact FarmEZE support.
          </p>
        )}
        {locationState?.notice === "admin-required" && (
          <p className="auth-message" role="status">
            An active admin account is required for that page.
          </p>
        )}
        {(error || notice || authNotice) && (
          <p
            className={`auth-message${error ? " auth-message--error" : ""}`}
            role={error ? "alert" : "status"}
          >
            {error || notice || authNotice}
          </p>
        )}

        <form className="auth-form" onSubmit={sendCode}>
          <label htmlFor="phone-number">Phone number</label>
          <div className="auth-phone-input">
            <span aria-hidden="true">+91</span>
            <input
              autoComplete="tel-national"
              id="phone-number"
              inputMode="numeric"
              maxLength={10}
              onChange={(event) =>
                setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
              }
              pattern="[6-9][0-9]{9}"
              placeholder="10-digit mobile number"
              required
              value={phone}
            />
          </div>
          <button
            className="button button--primary button--medium"
            disabled={
              busyAction !== null ||
              !/^[6-9]\d{9}$/.test(phone) ||
              resendSeconds > 0
            }
            type="submit"
          >
            {busyAction === "send" ? "Sending…" : "Send OTP"}
          </button>
        </form>

        {expiresAt !== null && (
          <form className="auth-form auth-form--otp" onSubmit={verifyCode}>
            <label htmlFor="otp-code">Six-digit verification code</label>
            <input
              autoComplete="one-time-code"
              id="otp-code"
              inputMode="numeric"
              maxLength={6}
              onChange={(event) =>
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              pattern="[0-9]{6}"
              required
              value={otp}
            />
            {isExpired && (
              <p className="auth-message auth-message--error" role="alert">
                This code has expired. Request a new code to continue.
              </p>
            )}
            <button
              className="button button--primary button--medium"
              disabled={
                busyAction !== null ||
                otp.length !== 6 ||
                isExpired ||
                verifyWaitSeconds > 0
              }
              type="submit"
            >
              {busyAction === "verify" ? "Verifying…" : "Verify OTP"}
            </button>
            <button
              className="button button--text"
              disabled={busyAction !== null || resendSeconds > 0}
              onClick={() => void sendCode()}
              type="button"
            >
              {resendSeconds > 0 ? `Resend code in ${resendSeconds}s` : "Resend code"}
            </button>
          </form>
        )}

        <p className="auth-card__footer">
          <Link to="/">Return to FarmEZE</Link>
        </p>
      </div>
    </section>
  );
}
