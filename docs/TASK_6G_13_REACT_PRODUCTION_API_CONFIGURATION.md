# Task 6G.13 - React Production API Configuration

## 1. Original problem

The React website needed an environment-safe API origin. The production build had to avoid falling back to a developer-local backend.

## 2. Root cause

The central API client read `VITE_API_BASE_URL`. A generated or local `.env` could supply localhost, and the existing build validation only checked for HTTPS plus no path; it did not require the approved production domain or reject loopback addresses explicitly. The localhost API origin is now kept only in `.env.development`; `.env` itself does not define `VITE_API_BASE_URL`.

## 3. Previous API configuration behaviour

The API client previously accepted any configured value and normalized trailing slashes. It was centrally used for OTP, profiles, listings, images, enquiries, and weather-related integrations. The production build validator accepted HTTPS origins other than `api.farmeze.in`; it could not prove that the exact approved origin was selected.

## 4. New development API configuration

Local development uses:

```text
VITE_API_BASE_URL=http://localhost:9000
```

This is supplied by `.env.development` and `.env.example`. Copy `.env.example` to `.env` for local setup.

## 5. New production API configuration

Every production build must use:

```text
VITE_API_BASE_URL=https://api.farmeze.in
```

The value is supplied by `.env.production`. GitHub Actions also sets the same public value directly, so repository variables cannot silently replace it with localhost or another domain.

## 6. Build-time validation

`npm run build` runs `scripts/validate-production-env.mjs` before the React Router build. Production validation fails for:

- Missing configuration
- Invalid URLs
- Plain HTTP
- `localhost`, `.localhost`, `127.0.0.0/8`, and loopback hosts
- Ports, credentials, query strings, fragments, or API paths
- Any domain other than `api.farmeze.in`

Development builds are allowed to use the existing local HTTP origin.

## 7. Test cases

Vitest coverage in `scripts/validate-production-env.test.ts` covers development, production, missing values, localhost/loopback, HTTP, unintended domains, invalid URLs, and paths. Existing API-client tests continue to cover central URL construction, Firebase Bearer tokens, listing `Idempotency-Key`, and enquiry `Idempotency-Key`.

## 8. Production asset inspection

The production build generated `build/client`. Inspection confirmed the API bundle contains `https://api.farmeze.in`. No `localhost`, `127.0.0.1`, or test API origin was found in the API client bundle. The full generated output contains unrelated framework and XML namespace `http://` references, but no insecure API origin or API double-path pattern.

## 9. GitHub Pages build configuration

The Pages workflow sets `VITE_API_BASE_URL=https://api.farmeze.in` in the build environment. It continues to consume the public Firebase Web variables as repository variables. It uploads `build/client` and does not change custom-domain, DNS, or Pages settings.

## 10. Local development

```powershell
Copy-Item .env.example .env
npm ci
npm run dev
```

Local API origin: `http://localhost:9000`.

## 11. Production build

```powershell
npm ci
npm test
npm run typecheck
npm run lint
npm run build
```

Production API origin:

```text
https://api.farmeze.in
```

## Verification results

- Unit/component tests: 11 test files passed, 65 tests passed.
- TypeScript: passed.
- ESLint: passed.
- Production build: passed.

## 12. Remaining deployment verification

No deployment or publication is performed by this task. Before deployment, verify the GitHub Pages Source setting, custom domain `farmeze.in`, HTTPS enforcement, Firebase authorized domains, and real browser-to-production connectivity.
