/* global process, URL */

import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadEnv } from "vite";

export const APPROVED_PRODUCTION_API_ORIGIN = "https://api.farmeze.in";

export function validateProductionApiOrigin(apiBaseUrl) {
  const value = apiBaseUrl?.trim();
  if (!value) {
    throw new Error(
      "VITE_API_BASE_URL is required for production builds. Set it to https://api.farmeze.in.",
    );
  }

  let parsedApiUrl;
  try {
    parsedApiUrl = new URL(value);
  } catch {
    throw new Error(
      `VITE_API_BASE_URL is invalid for production: ${value}`,
    );
  }

  const hostname = parsedApiUrl.hostname.toLowerCase();
  const isLoopback =
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname === "::1" ||
    hostname === "127.0.0.1" ||
    /^127(?:\.[0-9]{1,3}){3}$/.test(hostname);

  if (
    parsedApiUrl.protocol !== "https:" ||
    parsedApiUrl.username ||
    parsedApiUrl.password ||
    parsedApiUrl.port ||
    parsedApiUrl.search ||
    parsedApiUrl.hash ||
    (parsedApiUrl.pathname !== "" && parsedApiUrl.pathname !== "/") ||
    isLoopback
  ) {
    throw new Error(
      `VITE_API_BASE_URL must be the approved HTTPS production origin ${APPROVED_PRODUCTION_API_ORIGIN}; localhost, HTTP, paths, ports, credentials, and unintended domains are rejected.`,
    );
  }

  if (`${parsedApiUrl.protocol}//${parsedApiUrl.host}` !== APPROVED_PRODUCTION_API_ORIGIN) {
    throw new Error(
      `VITE_API_BASE_URL must equal ${APPROVED_PRODUCTION_API_ORIGIN}; received ${value}.`,
    );
  }

  return APPROVED_PRODUCTION_API_ORIGIN;
}

const isMain =
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  const loadedEnv = loadEnv("production", process.cwd(), "");
  const apiBaseUrl =
    process.env.VITE_API_BASE_URL?.trim() ||
    loadedEnv.VITE_API_BASE_URL?.trim();
  validateProductionApiOrigin(apiBaseUrl);
}
