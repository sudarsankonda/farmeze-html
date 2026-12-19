# Integration Configuration

## Configuration matrix

| Environment | Android | Web | Backend |
|---|---|---|---|
| Local emulator | `http://10.0.2.2:9000` | `http://localhost:9000` via `VITE_API_BASE_URL` | Spring Boot on `9000` |
| Physical Android device | Reachable host URL supplied with `FARMEZE_DEBUG_API_BASE_URL` | Same local or integration API origin | Spring Boot on `9000` or integration deployment |
| Integration | Explicit integration URL in Android Gradle property | Explicit integration HTTPS URL in Vite environment | Integration deployment URL |
| Production | `https://api.farmeze.in` | `VITE_API_BASE_URL=https://api.farmeze.in` fixed by `.env.production` and GitHub Actions | `https://api.farmeze.in` behind existing HTTPS proxy |

These are configuration sources, not evidence that a deployment is live.

## Android

The debug BuildConfig value is `FARMEZE_DEBUG_API_BASE_URL` when supplied to Gradle, otherwise `http://10.0.2.2:9000`. Release uses `https://api.farmeze.in`.

Example physical-device override:

```powershell
.\gradlew assembleDebug -PFARMEZE_DEBUG_API_BASE_URL=http://<reachable-host>:9000
```

Do not commit a private LAN address. Android emulator `127.0.0.1` and `localhost` refer to the emulator itself. An emulator reaches the Windows host through `10.0.2.2`. A physical device needs a reachable host address or a deployed HTTPS backend.

Debug cleartext traffic is enabled only for debug builds. Release cleartext traffic remains disabled.

## Web

Local development uses `VITE_API_BASE_URL=http://localhost:9000`. Copy `.env.example` to `.env` and set public values.

Production builds require `VITE_API_BASE_URL` to equal `https://api.farmeze.in`. The GitHub Pages workflow sets this public value directly and requires the public Firebase variables as deployment repository variables. Production builds reject missing values, localhost values, HTTP values, paths, ports, credentials, and unintended domains.

Vite variables are public browser configuration. Never place private Firebase Admin credentials or service-account data in them.

## Backend

The default application listening port is `9000`. Set `SERVER_PORT` only if the deployment needs an application-port override.

The health endpoint is `GET /api/v1/health`.

External HTTPS termination may expose port `443` and forward to port `9000`; this document does not assume the external proxy details.

## Contact form

The official FarmEZE contact email is `admin.farmeze@gmail.com`.

The Contact page posts to `POST /api/v1/contact` using the existing `VITE_API_BASE_URL`.
It submits `name`, `email`, optional `phone`, `subject`, and `message`; the `website` field is
a honeypot and must be empty. The backend validates these fields independently, limits request
bodies to 16 KiB, and permits five submissions per client IP in a 15-minute window.

SMTP delivery is disabled until configured. On the VPS, provide these variables to the API
process using the existing service manager's protected environment mechanism:

| Variable | Purpose |
|---|---|
| `CONTACT_MAIL_ENABLED` | Set to `true` only after all mail settings are ready |
| `CONTACT_MAIL_HOST` | SMTP server hostname; Gmail uses `smtp.gmail.com` |
| `CONTACT_MAIL_PORT` | SMTP submission port; Gmail uses `587` with STARTTLS |
| `CONTACT_MAIL_USERNAME` | Authenticated Gmail account; use `admin.farmeze@gmail.com` |
| `CONTACT_MAIL_PASSWORD` | Gmail App Password (never a regular account password) |
| `CONTACT_MAIL_FROM` | Authenticated Gmail sender address; use `admin.farmeze@gmail.com` |
| `CONTACT_MAIL_TO` | Notification recipient; defaults to `admin.farmeze@gmail.com` |

Store these values outside the deployment checkout and source control (for example, in a
root-owned systemd environment file with permissions restricted to the service administrator).
Do not pass passwords on shell command lines, commit them, or place them in frontend `VITE_*`
variables. Gmail requires 2-Step Verification to be enabled on the account before an App Password
can be created. Use that App Password for `CONTACT_MAIL_PASSWORD`; never put an actual App Password
in documentation or source control. The API requires SMTP authentication and STARTTLS. If mail
is disabled or required settings are missing, the API logs the missing variable names (never
their values) and submissions receive HTTP 503 instead of being silently discarded.

For testing, point an integration instance at a controlled SMTP sandbox/mail sink and set
`CONTACT_MAIL_TO` to a test mailbox. Do not test by sending messages to the production inbox.
Use a reserved test address such as `visitor@example.test` in request examples. Successful
delivery returns HTTP 200 with the standard envelope and `data: "OK"`; validation returns 400,
oversized requests return 413, rate-limited requests return 429 with `Retry-After`, and
unavailable SMTP returns 503. The rate limiter is process-local; coordinate a shared limit
before scaling the API horizontally.

## CORS

The backend permits exact configured origins only. The local profile permits `http://localhost:5173`. Production requires `FARMEZE_CORS_ALLOWED_ORIGINS` containing exact HTTPS origins, without localhost or wildcards.

For the public contact form, include `https://farmeze.in` and, if the customer site serves it,
`https://www.farmeze.in` in that exact-origin list.

Allowed methods are `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, and `OPTIONS`. Allowed headers are `Authorization`, `Content-Type`, and `Accept`. `Retry-After` is exposed. Credentials are disabled. Preflight OPTIONS requests are permitted.

## Deployment variables

Backend production variables include:

- `DB_URL`
- `DB_USERNAME`
- `DB_PASSWORD`
- `FIREBASE_SERVICE_ACCOUNT_PATH`
- `FIREBASE_PROJECT_ID`
- `TWOFACTOR_API_KEY`
- `FARMEZE_CORS_ALLOWED_ORIGINS`
- `FARMEZE_OTP_TRUSTED_PROXIES`
- Optional `SERVER_PORT`

Do not add private values to this repository. GitHub Pages requires public `VITE_*` variables.

## Verification

- Android debug previously used `127.0.0.1:19000`; `19000` was not the backend listener.
- The backend listens on `9000` by default.
- Android debug now uses `10.0.2.2:9000` for an emulator and accepts a Gradle property override.
- Android release remains HTTPS at `https://api.farmeze.in`.
- Web local configuration remains `http://localhost:9000`; production builds require HTTPS.
- CORS configuration is exact-origin based and permits no wildcard production origin.

## Remaining manual deployment tasks

1. Confirm the production API hostname and HTTPS proxy.
2. Set exact production CORS origins externally.
3. Set backend production variables and trusted proxy CIDRs.
4. Set GitHub Actions variables for the production web build.
5. Test from a real Android emulator and a physical device.

## Integration Verification – Task 6F.1

Verification performed on 2026-12-03.

### Web unit and component tests

- Initial command: `npm test`
- Initial result: 57 passed, 1 failed, 0 skipped.
- Reproducible failure: [login.test.tsx](../app/routes/login.test.tsx) expected the exact text `Resend code in 60s`, but the real timer had already advanced to `59s` by the assertion.
- Root cause: real timer state combined with an exact countdown-text assertion made the test timing-dependent.
- Fix: assert the cooldown button with a bounded accessible-name pattern (`Resend code in \d+s`) and restore real timers after tests.
- Final command: `npm test`
- Final result: 10 test files passed; 58 tests passed, 0 failed, 0 skipped.
- The earlier report's three-failure baseline is not reproducible from the retained workspace evidence: no exact names or assertion outputs for two additional unit failures are available. Only the one countdown timing failure above was reproduced and fixed.

### Playwright E2E tests

- Command: `npm run test:e2e`
- Initial result: 15 passed, 1 failed.
- Reproducible failure: `customer contacts a seller and views the created enquiry` timed out waiting for `Contact Seller`.
- Root cause: the test navigated directly to the listing detail route immediately after OTP verification, before Firebase/profile authentication restoration completed. The listing was visible to the signed-out page state, so the enquiry control was absent.
- Fix: wait for `/account/` after OTP verification before navigating to the marketplace listing.
- Result: 16 tests passed, 0 failed, 0 skipped.
- The suite used mocked backend and Firebase endpoints from `https://api.farmeze.test`, with no real OTP delivery or customer transactions.
- Covered flows included login UI, OTP mock verification, account routes, marketplace detail browsing, listing images, contact seller, enquiry submission, my enquiries, route protection, logout, Retry-After, and public pages.

### Web lint, typecheck, and build

- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `VITE_API_BASE_URL=https://api.farmeze.in npm run build`: passed.
- No private frontend secrets or service-account values were used in the verification command.

### Android

- Command: `.\gradlew.bat testDebugUnitTest assembleDebug assembleRelease`
- Unit tests/builds: passed; the Gradle build reported `BUILD SUCCESSFUL`.
- Debug APK build: passed; `app-debug.apk` generated.
- Release APK build: passed; `app-release-unsigned.apk` generated.
- Source verification confirms the debug default is `http://10.0.2.2:9000`, the physical-device Gradle override is `FARMEZE_DEBUG_API_BASE_URL`, and release remains `https://api.farmeze.in`.
- No obsolete `127.0.0.1:19000` or `19000` Android URL was found.
- Retrofit/API URL construction uses `BuildConfig.API_BASE_URL`.
- No Android emulator or physical device was connected: `adb devices` returned no devices.

### Backend

- Command: `.\mvnw.cmd test`: 174 tests run, 172 passed, 0 failed, 0 errors, 2 skipped; `BUILD SUCCESS`.
- Command: `.\mvnw.cmd package -DskipTests`: passed; executable JAR generated.
- Default source configuration remains port `9000`.
- The health endpoint source is `GET /api/v1/health` and returns `status=UP`.
- Local executable startup was not claimed; no safe persistent database configuration was available and no database records or schema changes were made.

### Local runtime verification levels

- **Automated test verified:** Web unit/component, Playwright mock E2E, Android unit/build, and Maven suites.
- **Source-code/configuration verified:** Android URLs and Gradle override, Web API validation and bundle configuration, backend port and health mapping, and CORS configuration.
- **Production runtime verified:** `https://api.farmeze.in/api/v1/health` returned HTTP 200 with `{"status":"UP","application":"farmeze-api"}`.
- **CORS live verification:** HTTPS preflight was checked for `https://farmeze.in` and `https://www.farmeze.in`. Both origins received exact-origin CORS allowlisting, allowed methods `GET,POST,PUT,PATCH,DELETE,OPTIONS`, allowed headers `Authorization,Content-Type`, and `Max-Age: 3600`. Credentials remain disabled.
- **Web-to-backend verified:** The public health endpoint was reached directly over production HTTPS.
- **Local backend health:** Not verified with a local executable startup because no safe runtime database configuration was available.
- **Android emulator:** Not verified; `adb devices` showed no emulator.
- **Physical device:** Not verified; no physical device was connected and no LAN IP was invented.
- **Real browser-to-backend:** Not verified as a shared real-browser session. Playwright used mocked browser requests; production connectivity was verified by direct HTTPS health and CORS requests.
- **Production web deployment:** Not verified as a live browser deployment in this session. The production API runtime was verified.

### Outstanding infrastructure dependencies

1. Start the backend with a safe runtime database and test profile, or provide a packaged H2/test runtime dependency before local health startup can be tested.
2. Run from a connected Android emulator to verify `10.0.2.2:9000` and the host health endpoint.
3. Run from a connected physical device using an operator-provided reachable host or HTTPS URL.
4. Verify the published customer website in a real browser, including Firebase authorized domains and production CORS from `https://farmeze.in`.

No commit, push, deployment, OTP message, real listing, real enquiry, database migration, or database record change was performed.
