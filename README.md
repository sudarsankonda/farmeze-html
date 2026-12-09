# FarmEZE

Static FarmEZE website for [farmeze.in](https://farmeze.in), built with React Router Framework Mode, React 19, TypeScript, Vite 8, and Tailwind CSS 4.

## Development

Use Node.js 24.12 or newer within major version 24, and npm 10 or newer:

```sh
npm ci
npm run dev
```

For browser authentication, copy `.env.example` to `.env` and set the public Firebase Web configuration and API base URL. The example uses the API's configured local port (`9000`); set `VITE_API_BASE_URL` to the actual API origin for deployment:

```text
VITE_API_BASE_URL
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_APP_ID
```

`VITE_*` values are included in the website bundle. Use only Firebase Web client configuration; never put Firebase Admin credentials or service-account files in this project. Register `farmeze.in` (and `localhost` for local development) in the matching Firebase project's authorized domains. The canonical production website origin is `https://farmeze.in`; configure that exact origin in the backend CORS allowlist. Add `https://www.farmeze.in` only if that hostname directly serves the website.

For Pages deployment, set the four public Firebase `VITE_*` values above as repository-level GitHub Actions variables. `VITE_API_BASE_URL` is fixed in the workflow to `https://api.farmeze.in`; do not use a repository variable or localhost fallback for it. The build fails if it resolves to any other origin.

Run the auth and app checks with:

```sh
npm test
npm run test:e2e
npm run lint
npm run typecheck
npm run build
```

Install the Playwright browser once before running the browser suite:

```sh
npm exec -- playwright install chromium
```

The browser suite uses mocked Firebase Auth and backend responses; it does not send OTPs or exercise a live Firebase project.

Firebase Auth uses SDK-managed `browserSessionPersistence`. OTP verification exchanges the backend custom token through Firebase, then the site validates the Firebase UID and loads `/api/v1/users/me` before granting access to customer or admin routes.

Available scripts:

- `npm run dev` starts the development server.
- `npm run build` generates the static production site.
- `npm run typecheck` generates React Router types and runs TypeScript validation.
- `npm run lint` runs ESLint.
- `npm run preview` serves the production build locally.

## Routes and static output

React Router prerenders all public routes with SSR disabled:

- `/`
- `/features/`
- `/about/`
- `/contact/`
- `/privacy-policy/`
- `/terms/`

The authentication entry points `/login/`, `/account/`, and `/admin/` are also prerendered for direct navigation and refresh. Account and admin pages render a restoration state until Firebase and the active FarmEZE profile have been checked.

The production artifact is `build/client` (not `dist`). The public pages and fixed authentication entry points are prerendered as route HTML. Dynamic marketplace listing IDs cannot be enumerated at build time, so the build copies React Router's generated `__spa-fallback.html` to `404.html`. GitHub Pages uses that file to boot the existing router for direct navigation and refreshes on valid dynamic routes; unmatched routes render the router's not-found error rather than the home page. GitHub Pages returns its 404 status for these dynamic paths because it serves the custom 404 document. Vite uses `/` as its production base for the custom domain.

The root `CNAME` file is retained, and the same file is copied from `public/CNAME` into `build/client/CNAME` during the build.

The pre-existing repository-root `index.html` is a legacy sample and is not included in `build/client`; the React Router document is defined in `app/root.tsx`. GitHub Pages must use the GitHub Actions source to publish the React build, not the repository-root/Jekyll source.

## Design system and shared UI

Global color, typography, spacing, radius, and shadow tokens are defined in `app/app.css` with Tailwind CSS 4 `@theme`. Shared components live in `app/components/common` and `app/components/layout`; the root document applies `MainLayout` to every route.

FarmEZE imagery can be added under `public/assets/images`. The header's **Get the App** link currently points to `/contact/` until an official app-store URL is provided.

## GitHub Pages

The repository default branch is `master`. The Pages workflow runs linting, typechecking, and the static build on pushes and pull requests targeting that branch. A successful push to `master` deploys the site; a manual `workflow_dispatch` on `master` is also available. Pull requests run validation but do not deploy. Protect `master` with the repository's required review and status-check rules so production deployments only follow approved changes.

As checked on 2026-12-09, `https://farmeze.in` serves the repository's legacy sample `index.html`, `/privacy-policy/` returns 404, and GitHub runs its generated `dynamic/pages/pages-build-deployment` workflow, which builds the repository root with Jekyll. The project workflow has the correct `build/client` artifact path, but the latest run stopped at the marketplace E2E step before building or uploading that artifact. Before production deployment, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**, and confirm the custom domain is `farmeze.in` with HTTPS enforcement enabled. This project does not modify Pages settings or DNS. The project workflow publishes `build/client`, including `CNAME`.

## SEO and legal-page review

Each public route provides its own title, description, canonical URL, and Open Graph metadata. `public/robots.txt` allows crawling and points to `public/sitemap.xml`, which lists the six public routes. Structured data includes Organization and WebSite entities plus a route-specific WebPage.

The Privacy Policy and Terms and Conditions are drafts, not approved legal documents. Before publication, confirm the legal operator and working contact details, account-deletion and data-retention procedures, hosting and provider data practices, and all items marked for legal review on those pages.
