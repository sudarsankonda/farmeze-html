import type { Config } from "@react-router/dev/config";

export default {
  buildDirectory: "build",
  future: {
    v8_middleware: true,
    v8_passThroughRequests: true,
    v8_splitRouteModules: true,
    v8_trailingSlashAwareDataRequests: true,
    v8_viteEnvironmentApi: true,
  },
  ssr: false,
  prerender: [
    "/",
    "/features",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/login",
    "/account",
    "/account/profile",
    "/account/listings",
    "/account/listings/new",
    "/marketplace",
    "/admin",
  ],
} satisfies Config;
