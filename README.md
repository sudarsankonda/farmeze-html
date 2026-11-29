# FarmEZE

Static FarmEZE website for [farmeze.in](https://farmeze.in), built with React Router Framework Mode, React 19, TypeScript, Vite 8, and Tailwind CSS 4.

## Development

Use Node.js 24 and npm:

```sh
npm ci
npm run dev
```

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

The production artifact is `build/client` (not `dist`). Each route is emitted as an HTML file in that directory, so GitHub Pages can serve direct navigation and refreshes without an SPA fallback. Vite uses `/` as its production base for the custom domain.

The root `CNAME` file is retained, and the same file is copied from `public/CNAME` into `build/client/CNAME` during the build.

The pre-existing repository-root `index.html` is retained unchanged because the current Pages source setting is unverified. It is not included in the generated artifact; the React Router document is defined in `app/root.tsx`.

## Design system and shared UI

Global color, typography, spacing, radius, and shadow tokens are defined in `app/app.css` with Tailwind CSS 4 `@theme`. Shared components live in `app/components/common` and `app/components/layout`; the root document applies `MainLayout` to every route.

FarmEZE imagery can be added under `public/assets/images`. The header's **Get the App** link currently points to `/contact/` until an official app-store URL is provided.

## GitHub Pages

The repository default branch is `master`. The Pages workflow runs linting, typechecking, and the static build on pushes and pull requests targeting that branch. A successful push to `master` deploys the site; a manual `workflow_dispatch` on `master` is also available. Pull requests run validation but do not deploy. Protect `master` with the repository's required review and status-check rules so production deployments only follow approved changes.

As checked on 2026-11-29, `https://farmeze.in` still serves the repository's legacy sample `index.html`; its live `robots.txt` and `sitemap.xml` return 404. GitHub currently reports the built-in `dynamic/pages/pages-build-deployment` workflow, not this repository's `pages.yml`, which has not yet run remotely. The Pages source setting itself could not be read. Before production deployment, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**, and confirm the custom domain is `farmeze.in` with HTTPS enforcement enabled. This project does not modify Pages settings or DNS. The new workflow publishes `build/client`, including `CNAME`.

## SEO and legal-page review

Each public route provides its own title, description, canonical URL, and Open Graph metadata. `public/robots.txt` allows crawling and points to `public/sitemap.xml`, which lists the six public routes. Structured data includes Organization and WebSite entities plus a route-specific WebPage.

The Privacy Policy and Terms and Conditions are drafts, not approved legal documents. Before publication, confirm the legal operator and working contact details, account-deletion and data-retention procedures, hosting and provider data practices, and all items marked for legal review on those pages.
