import { index, layout, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  layout("components/layout/PublicLayout.tsx", [
    index("routes/home.tsx"),
    route("features", "routes/features.tsx"),
    route("about", "routes/about.tsx"),
    route("contact", "routes/contact.tsx"),
    route("privacy-policy", "routes/privacy-policy.tsx"),
    route("terms", "routes/terms.tsx"),
    route("login", "routes/login.tsx"),
  ]),
  layout("components/layout/AppLayout.tsx", [
    route("account", "routes/account.tsx"),
    route("account/profile", "routes/profile.tsx"),
    route("account/listings", "routes/my-listings.tsx"),
    route("account/listings/new", "routes/listing-form.tsx"),
    route("account/enquiries", "routes/enquiries.tsx"),
    route("account/enquiries/:id", "routes/enquiry-detail.tsx"),
    route("marketplace", "routes/marketplace.tsx"),
    route("marketplace/:id", "routes/listing-detail.tsx"),
    route("admin", "routes/admin.tsx"),
  ]),
] satisfies RouteConfig;
