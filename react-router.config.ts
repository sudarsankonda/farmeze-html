import { copyFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Config } from "@react-router/dev/config";

export default {
  buildDirectory: "build",
  buildEnd: async ({ reactRouterConfig }) => {
    if (reactRouterConfig.ssr !== false) {
      return;
    }

    const clientDirectory = resolve(reactRouterConfig.buildDirectory, "client");
    await copyFile(
      resolve(clientDirectory, "__spa-fallback.html"),
      resolve(clientDirectory, "404.html"),
    );
  },
  splitRouteModules: true,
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
    "/account/enquiries",
    "/marketplace",
    "/admin",
  ],
} satisfies Config;
