# FarmEZE Web Authentication Architecture

## Purpose and evidence labels

This document designs (but does not implement) authentication for the FarmEZE React website. **Confirmed** statements below come from the inspected source; **Recommendation** statements describe a proposed web design. The API worktree already contained unrelated uncommitted changes during this inspection; no API or Android files were changed.

## 1. Current architecture assessment

### Confirmed website structure

- The website is React 19, TypeScript, Vite 8, React Router Framework Mode 7, and Tailwind CSS 4.
- `app/root.tsx` provides the document shell and shared `MainLayout`; `app/routes.ts` declares the routes. Existing routes are `/`, `/features`, `/about`, `/contact`, `/privacy-policy`, and `/terms`.
- `react-router.config.ts` disables SSR and prerenders those six public routes. Production output is static under `build/client`.
- The shared header currently contains public navigation and a “Get the App” link to `/contact/`. There is no login/account UI.
- `package.json` has no Firebase SDK, API client, or state-management dependency. No Firebase initialization, API service layer, or Vite API/Firebase environment variables were found.
- No website route, style, or deployment behavior needs to change for this design. Authentication can be introduced as a separate route subtree/provider while leaving public route content intact.

### Recommendation

Keep all existing public routes public. Add the auth provider above the routes that need auth state (and above shared navigation only if the header later needs a signed-in state). Initialize Firebase only in the browser after the app mounts; do not initialize browser Auth during static prerendering. Add login and authenticated routes in a later implementation task, with route protection as a user-experience boundary rather than a security boundary.

Because output is statically prerendered, any new direct-entry URL must be emitted or otherwise supported by the existing static host. Include new routes in the static route configuration as appropriate; verify direct navigation and refresh in the eventual implementation. This task does not change that configuration.

## 2. Confirmed backend authentication contracts

Routes are relative to the configured backend base URL.

### Request and success contracts

| Endpoint | Request JSON | Success |
|---|---|---|
| `POST /api/v1/auth/send-otp` | `{"phoneNumber":"<Indian mobile number>"}` | HTTP 200; standard success envelope with `data.expiresAt` and `data.resendAvailableAt` (ISO instants). |
| `POST /api/v1/auth/verify-otp` | `{"phoneNumber":"<Indian mobile number>","otp":"<six digits>","role":"USER"}` | HTTP 200; standard success envelope with `data.customToken`, `data.userId`, `data.phoneNumber`, `data.role`, and `data.status`. `role` is optional and, if supplied, accepts `USER` or `ADMIN`. Web should omit it; it cannot grant an existing account a new role. |
| `GET /api/v1/users/me` | No body; Firebase ID token in `Authorization: Bearer <token>` | HTTP 200; standard success envelope with `data` equal to the current user profile. |

Both successful endpoints wrap data as `{success, message, data, timestamp}`. The profile data fields are `id`, `phoneNumber`, `fullName`, `businessName`, `village`, `mandal`, `district`, `state`, `pincode`, `profileImageUrl`, `sharePhoneNumberOnListings`, `phoneVerified`, `role`, and `status`.

The phone-number request validation accepts a ten-digit Indian mobile number, optionally prefixed by `+91`; OTP is six digits. Do not rely on arbitrary formatting being accepted: controller validation runs before service normalization.

### Errors and status codes

Backend error bodies use `{timestamp, status, error, message, path}`.

| Situation | Confirmed result |
|---|---|
| Invalid/malformed request, invalid OTP, expired/already-used OTP, or resend attempted before cooldown | HTTP 400. These validation/argument failures are generally mapped to the generic message `Invalid request`; the client cannot reliably distinguish invalid from expired OTP using the response alone. A resend cooldown failure is also currently a 400, not a 429, and does not include `Retry-After`. |
| No OTP challenge found for verification | HTTP 404. |
| Blocked user verifies OTP | HTTP 403, with a customer-safe account-blocked message; no custom token is returned. |
| OTP rate limit or five failed attempts for the active challenge | HTTP 429 with `Retry-After` seconds. |
| SMS provider unavailable | HTTP 503. |
| Missing, invalid, expired, or revoked Firebase ID token on a protected endpoint | HTTP 401 with the generic message `Authentication required`. |
| Authenticated but blocked or unauthorized for the requested resource | HTTP 403. The filter returns 403 for blocked accounts; authorization failures also return 403. |
| Unhandled server error | HTTP 500 with a generic message. |

The configured OTP lifetime is five minutes and resend cooldown is 60 seconds. Successful `send-otp` returns both server timestamps so the UI can display expiry and a resend countdown. Rate-limiter defaults in source are 10 sends per phone per hour, 20 sends per IP per hour, 10 failed verifications per phone per hour, 30 verification requests per IP per ten minutes, and 100 sends globally per minute; deployment properties can override these defaults. Per-challenge failures are limited to five. The 429 handler supplies `Retry-After`.

### Identity, roles, and profile

- A new OTP account is created only after successful verification, with role `USER` and status `ACTIVE`. An existing account is found by phone number and reused; its stored role/status are authoritative. OTP cannot create a new `ADMIN` account.
- For OTP accounts, the API issues a Firebase custom token whose Firebase UID is the FarmEZE user UUID string. The Firebase authentication filter parses the UID as a UUID and loads that user by ID.
- The role enum is `USER` and `ADMIN` (there is no `FARMER` role). The status enum is `ACTIVE` and `BLOCKED`.
- `GET /api/v1/users/me` is the existing current-user profile endpoint; no additional profile API is needed. Protected endpoints require an active account. Admin endpoints require the active-admin authority.
- The backend recognizes Firebase Google-provider ID tokens, requires a verified Google email, and maps the FarmEZE account by normalized email. This is a different mapping from OTP UID-to-user-UUID mapping. The inspected Android auth package contains no Google sign-in flow, and the API auth controller exposes OTP endpoints only; Google identity linking/provisioning UX is therefore not established by this task.

### Android comparison

The Android `AuthRepository` uses the same API sequence: request OTP, verify OTP, call Firebase `signInWithCustomToken`, check Firebase UID against the returned `userId`, then load `/api/v1/users/me` and check its ID. On restore it obtains a Firebase ID token and reloads the profile. Its API interceptor obtains tokens from Firebase, adds the Bearer header, and bounds a forced refresh/retry after 401. The web design should reuse the same backend identity and API contracts.

## 3. Firebase Web integration

### Recommendation

Use the Firebase Web SDK in the website with the **same Firebase project** configured for Android and the backend. On OTP success, pass `data.customToken` directly to Firebase `signInWithCustomToken`. Never generate custom tokens in the browser; backend OTP verification remains the only issuance authority.

After sign-in:

1. Read the Firebase `User` returned by the SDK.
2. For OTP accounts, require `firebaseUser.uid === data.userId`.
3. Fetch `/api/v1/users/me` and require `profile.id === firebaseUser.uid` for OTP identity.
4. If either identity check fails, sign out locally, discard the response, and show a generic sign-in failure. Do not continue with a mismatched identity.

The Firebase Web configuration is public client configuration, not a secret. Required Vite variables for the Auth flow:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_APP_ID
VITE_API_BASE_URL
```

`VITE_API_BASE_URL` is required and points to the backend origin/base URL. The local example uses `http://localhost:9000`, matching the API's configured local port. Set the deployed value from the actual backend deployment; the source default `https://api.farmeze.in` is not proof that this is the live API origin. Optional Firebase config values such as `VITE_FIREBASE_MESSAGING_SENDER_ID` or `VITE_FIREBASE_STORAGE_BUCKET` are only needed if corresponding Firebase products are used. Do not put Firebase Admin service-account credentials, service-account files, or other server secrets in Vite variables, source, or the generated site. Vite `VITE_*` values are shipped to browsers. Restrict the Firebase API key to the intended APIs/domains and register `farmeze.in` and `localhost` in the matching Firebase Authentication project's authorized domains.

## 4. Browser session persistence

### Compared approaches

| | A. Firebase SDK-managed persistence + ID-token Bearer API | B. Backend-managed HttpOnly session cookie |
|---|---|---|
| Compatibility | Directly matches the Android and current backend contract. The browser obtains Firebase ID tokens; the existing filter verifies them. | Not supported by the current API filter, which expects a Bearer ID token; Spring is stateless and CSRF is disabled. Requires backend work. |
| Security | Firebase SDK manages the session and refresh token; application code does not copy ID tokens into storage. Bearer tokens are attached explicitly, not ambiently sent by the browser. XSS can still act as the signed-in user, so CSP/XSS prevention remains important. | HttpOnly reduces direct JavaScript reads of the session cookie, but cookies are ambient credentials and require CSRF protections. Requires secure cookie attributes and careful origin policy. |
| Complexity | Low; SDK handles persistence and token refresh. | High; requires token-to-session exchange, cookie issuance/validation/expiry/revocation, CSRF token strategy, credentialed CORS, and logout/session invalidation behavior. |
| Logout | Firebase `signOut` clears the current browser’s Firebase session; it does not sign out other devices. | Backend must clear/revoke the cookie-backed session; other sessions still need an explicit global-revocation policy. |

**Recommendation: A**, because it uses the existing Android-compatible identity and the API’s current stateless Bearer authentication. Do not enable credentialed CORS.

Use Firebase SDK persistence APIs (for example `setPersistence`) rather than manually writing tokens to `localStorage` or `sessionStorage`.

- `browserSessionPersistence` is the recommended initial policy for the website’s authenticated and admin features: it survives refreshes in the browser session but is cleared when that session ends; it does not provide the same cross-tab/browser-restart continuity as local persistence.
- `browserLocalPersistence` survives browser restarts and shares auth state across tabs, which is more convenient on a personal device but persists on shared devices. Consider it later only if the product explicitly needs a “remember me” choice.
- Firebase persistence storage is SDK-managed; application code must not duplicate ID tokens in app state, web storage, URLs, or logs.

On startup, show a restoring/loading state until Firebase’s auth-state observer emits its initial state. If signed in, load the profile before rendering authenticated routes. A refresh should restore the Firebase user from the selected SDK persistence and then revalidate the FarmEZE profile through `/api/v1/users/me`.

Firebase `getIdToken()` returns a valid ID token and refreshes it through the SDK when needed. Use it at request time, not an ID-token copy held in React state. A 401 may trigger one forced SDK refresh and one retry for an eligible request; do not retry again. If refresh fails or the retry is still 401, clear the local session and return to login. Never interpret 403 as an expired token.

## 5. Centralized API client design

Create one typed `fetch`-based API module using `VITE_API_BASE_URL` and the existing API envelope/error formats.

- Keep public API operations unauthenticated; do not attach a token when the endpoint does not require one.
- For protected operations, obtain the current Firebase user from the SDK and call `getIdToken()` immediately before sending. Add `Authorization: Bearer <ID_TOKEN>`.
- Do not persist a second copy of the token in React state or browser storage, and never log Authorization headers or token values.
- Parse successful `ApiResponse.data` consistently. Convert non-2xx `ErrorResponse` into a typed API error carrying status and safe fields; customer-facing messages should be mapped in UI, not rendered from arbitrary exception text.
- On 401, allow at most one forced refresh and retry. A second 401 ends the local authenticated flow; do not make a retry loop or retry mutations automatically without an idempotency policy.
- On 403, preserve authentication state and show an access/account-status outcome. Do not force-refresh or redirect as though the token expired.
- On 429, parse `Retry-After` when the browser can read it and wait/disable the relevant action; do not automatically repeat OTP sends.
- Use normal cross-origin fetch without `credentials: "include"` for the recommended Bearer-token architecture.

## 6. Authentication state and routes

### Recommended boundaries

- **Firebase initialization:** one browser-only singleton; fail visibly with a configuration error if required public config is missing.
- **Auth provider/context:** subscribe to Firebase `onIdTokenChanged` (or equivalent SDK state observer), expose `initializing`/`signed-out`/`signed-in` state, and clean up the observer. Keep the Firebase `User` reference, not a copied ID token.
- **Profile state:** separate from Firebase identity. Load through `/api/v1/users/me` after restore/sign-in; retain explicit loading/error states.
- **Login:** phone input and OTP entry; keep request/verification pending, countdown, and safe error states local to the login flow. Do not treat successful OTP request as an authenticated account.
- **Protected route:** wait during restore/profile loading; preserve the intended destination and redirect unauthenticated users to login; render only after profile load succeeds.
- **Admin route:** require loaded profile `status === ACTIVE` and `role === ADMIN` for client-side navigation. This is UX only; backend authorities remain the actual enforcement.
- **Logout:** call Firebase SDK `signOut`, clear in-memory profile and OTP UI state, and navigate to a public page. No backend cookie logout is required under approach A.

Keep these concepts distinct:

1. **Firebase authentication:** a Firebase user/session exists in this browser.
2. **FarmEZE profile:** `/users/me` resolves the backend user record for that identity.
3. **Account status:** backend profile says `ACTIVE` or `BLOCKED`; backend enforcement is authoritative.
4. **Role:** backend profile says `USER` or `ADMIN`; do not infer a `FARMER` role.
5. **Feature authorization:** backend endpoints enforce the role/status; client guards only hide or redirect UI.

## 7. Login and error behavior

| Scenario | Recommended web behavior |
|---|---|
| New user requests OTP | Submit phone number. The backend does not create an account yet; successful verification creates an active `USER`. Do not expose whether the phone is new. |
| Existing user requests OTP | Same flow and response; verification reuses the existing user and role. |
| Invalid OTP | Treat HTTP 400 as a generic code-entry failure; allow correction while the challenge is live. Avoid exposing provider/exception details. |
| Expired OTP | Compare against server-provided `expiresAt`; disable verification and offer a new request after resend becomes available. The backend’s 400 body does not distinguish expiration from other invalid requests. |
| Resend cooldown | Start a countdown from `resendAvailableAt`. Keep resend disabled until the server time. If a cooldown request still returns 400, display a generic “wait before trying again”; the response has no machine-readable cooldown or `Retry-After`. |
| Rate limited | For 429, honor `Retry-After` if exposed to the browser, show a calm wait message, and do not auto-retry. |
| Successful OTP verification | Sign in with `data.customToken`, validate OTP UID against `data.userId`, then load `/users/me` and verify profile identity before entering the app. |
| Firebase custom-token sign-in fails | Discard the custom token, sign out any partial Firebase state, show a generic temporary sign-in error, and let the user restart the flow. Do not display Firebase exception text. |
| Blocked account | OTP verify returns 403 before issuing a token. Show a support-oriented account message; do not render protected UI. |
| Profile API returns 401 | Attempt at most one forced Firebase token refresh/retry. If it still fails, sign out locally and send the user to login. |
| Profile API returns 403 | Keep it distinct from expired authentication. Show an access/account-status message; do not loop through login or force token refresh. |
| Network/API unavailable | Preserve non-secret input where practical, show a retry option, and do not claim sign-in succeeded. Do not retry OTP sends automatically. |
| Browser refresh after login | Show a restoring state, let Firebase persistence restore the user, and reload the profile. Do not briefly render protected content before profile authorization is known. |
| Logout | Clear the current browser’s SDK session and profile state, then navigate to a public route. Explain only if needed that this does not sign out other devices. |

## 8. Cross-platform identity and logout

For OTP accounts, Android and Web use the same backend record and same Firebase project. Backend phone lookup reuses the existing FarmEZE user; the backend custom token UID is the FarmEZE UUID string, which is why the Android repository checks that UID. The web must make the same check and retrieve the authoritative profile from `/api/v1/users/me`.

Google-provider tokens follow the backend’s verified-email mapping, not the OTP UUID-as-UID mapping. Do not apply the OTP UID equality assertion to a Google identity. No website Google flow or Google account-linking/provisioning contract was confirmed; keep Google sign-in out of the initial OTP web implementation unless its account-linking behavior is separately specified and tested.

Firebase sign-out in Web only clears Web’s local SDK state; it does not terminate Android’s session. Similarly, Android sign-out does not sign out Web. The API validates tokens and checks revocation, but no web/global logout API was found. A token already issued to a client may remain usable until expiry unless revoked server-side; cross-device/global logout would require an explicit backend/Admin revocation capability and is not part of this design.

## 9. CORS requirements and backend changes

### Confirmed CORS configuration

`SecurityConfig` allows configured exact origins, methods `GET, POST, PUT, PATCH, DELETE, OPTIONS`, and request headers `Authorization, Content-Type, Accept`. It permits unauthenticated preflight and sets `allowCredentials` to `false`. This supports the intended Bearer-token requests **when the website origin is in the configured allowlist**.

Local properties currently allow `http://localhost:5173`. Production reads `FARMEZE_CORS_ALLOWED_ORIGINS`; its deployed value was not available to this source inspection, so production support cannot be confirmed. Configure the exact production website origin `https://farmeze.in` there. Add `https://www.farmeze.in` only if that hostname directly serves the website. Do not use a wildcard. No cookie credentials are needed for the recommended architecture.

The backend sets `Retry-After` on rate-limit responses and exposes that response header through CORS in `SecurityConfig`. The source configuration supports browser cooldown handling; the production allowlist value still needs deployment confirmation.

### Backend API changes genuinely required?

- **No new authentication/profile API is required.** Existing OTP endpoints and `GET /api/v1/users/me` cover the flow.
- **CORS deployment configuration is required:** allow the exact website origin in `FARMEZE_CORS_ALLOWED_ORIGINS`. Whether this is already done in production is unverified.
- The existing resend-cooldown 400/generic-message contract is a UX limitation. It is not a blocker for the base OTP flow because the successful send response provides `resendAvailableAt`; a structured cooldown status/header would be a future API improvement, not a new endpoint requirement.
- Do not add credentialed CORS, session cookies, or a token-exchange endpoint for approach A.

## 10. Security considerations

- Browser Firebase configuration is public by design; Admin service-account credentials are server-only. Never ship service-account files or admin tokens.
- Custom tokens are short-lived sign-in credentials: use them immediately for SDK sign-in, keep them out of URLs/logs/storage, and discard them after exchange.
- Keep ID tokens out of app state/storage/logs; attach them only to the API Authorization header over HTTPS.
- Use Firebase SDK persistence and refresh behavior, a strict Content Security Policy where deployment supports it, output escaping, and dependency hygiene to reduce XSS risk.
- Do not trust client-supplied role/status or route guards for authorization. The backend validates Firebase ID tokens and checks current account/role state.
- Do not enable cookie credentials under the selected approach; Bearer headers are explicit rather than ambient browser credentials.
- Avoid logging phone numbers, OTP values, custom tokens, ID tokens, or Authorization headers. Show sanitized customer messages rather than raw backend/Firebase exceptions.
- Rate-limit values are configurable. The inspected limiter keeps its counters in process memory; if the API runs multiple instances, confirm that production rate limits are coordinated sufficiently for the threat model.

## 11. Deployment verification sequence

1. Confirm production Firebase Web config values, authorized domains, API base URL, and the backend's production CORS allowlist.
2. Set the five public `VITE_*` values as repository-level GitHub Actions variables; keep Firebase Admin service-account values exclusively in the backend deployment.
3. Configure GitHub Pages to serve `build/client` at the canonical website origin and verify direct auth-route refresh behavior.
4. Run the controlled browser suite and standard lint, typecheck, unit-test, and production-build checks.
5. In isolated staging, verify a real OTP round trip, profile restoration, CORS preflight, and readable `Retry-After` behavior without production credentials.

## 12. Risks and unresolved questions

- The production `FARMEZE_CORS_ALLOWED_ORIGINS` value and deployed API origin are unknown; verify both before staging integration.
- Google-provider backend token mapping exists, but neither a Web Google login flow nor Android Google login UI/account-linking behavior was confirmed. Decide separately whether Google is in scope.
- Browser persistence policy is recommended as session-scoped by default; confirm whether product requirements need an explicit “remember me” option.
- The site is statically prerendered. Confirm direct-route hosting behavior for new auth URLs before shipping them.
- Firebase `signOut` is device/browser-local. If FarmEZE needs global logout, token revocation, or account-deletion/session-revocation UX, specify that separately.
- Confirm production rate-limiter behavior if the API is horizontally scaled, since the current implementation’s counters are process-local.

## 13. OTP authentication sequence

```mermaid
sequenceDiagram
    autonumber
    actor Browser
    participant API as FarmEZE API
    participant SMS as SMS provider
    participant Auth as Firebase Auth
    participant SDK as Firebase Web SDK
    participant Protected as Protected API

    Browser->>API: POST /api/v1/auth/send-otp {phoneNumber}
    API->>SMS: Send OTP
    SMS-->>API: Provider session accepted
    API-->>Browser: 200 {data: {expiresAt, resendAvailableAt}}
    Browser->>API: POST /api/v1/auth/verify-otp {phoneNumber, otp}
    API->>SMS: Verify OTP
    SMS-->>API: OTP accepted
    API-->>Browser: 200 {data: {customToken, userId, role, status}}
    Browser->>SDK: signInWithCustomToken(customToken)
    SDK->>Auth: Exchange custom token
    Auth-->>SDK: Firebase user/session
    SDK-->>Browser: getIdToken() -> Firebase ID token
    Browser->>Protected: GET /api/v1/users/me (Bearer ID token)
    Protected->>Auth: Firebase Admin verifies ID token
    Protected-->>Browser: 200 user profile
```
