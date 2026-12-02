import type { ReactNode } from "react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useRouteError,
} from "react-router";
import type { LinksFunction } from "react-router";
import stylesheet from "./app.css?url";
import { MainLayout } from "./components/layout/MainLayout";
import { AuthProvider } from "./lib/auth/AuthProvider";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://farmeze.in/#organization",
      name: "FarmEZE",
      url: "https://farmeze.in/",
    },
    {
      "@type": "WebSite",
      "@id": "https://farmeze.in/#website",
      name: "FarmEZE",
      url: "https://farmeze.in/",
      description:
        "Agriculture-focused digital tools, marketplace connections and farming information.",
    },
  ],
};

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: stylesheet },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#f7f8f3" />
        <Meta />
        <Links />
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
      </head>
      <body>
        <AuthProvider>
          <MainLayout>{children}</MainLayout>
        </AuthProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const pageUrl = `https://farmeze.in${pathname.endsWith("/") ? pathname : `${pathname}/`}`;

  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebPage",
          "@id": `${pageUrl}#webpage`,
          url: pageUrl,
          isPartOf: { "@id": "https://farmeze.in/#website" },
          publisher: { "@id": "https://farmeze.in/#organization" },
        })}
      </script>
      <Outlet />
    </>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : "An unexpected error occurred.";

  return (
    <section>
      <h1>Something went wrong</h1>
      <p>{message}</p>
    </section>
  );
}
