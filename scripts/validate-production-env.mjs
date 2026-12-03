/* global process, URL */

const apiBaseUrl = process.env.VITE_API_BASE_URL?.trim();

if (!apiBaseUrl) {
  throw new Error(
    "VITE_API_BASE_URL is required for production builds and must be an HTTPS API origin.",
  );
}

let parsedApiUrl;
try {
  parsedApiUrl = new URL(apiBaseUrl);
} catch {
  throw new Error(
    "VITE_API_BASE_URL must be an HTTPS origin without a path for production builds.",
  );
}

if (
  parsedApiUrl.protocol !== "https:" ||
  parsedApiUrl.username ||
  parsedApiUrl.password ||
  parsedApiUrl.search ||
  parsedApiUrl.hash ||
  (parsedApiUrl.pathname !== "" && parsedApiUrl.pathname !== "/")
) {
  throw new Error(
    "VITE_API_BASE_URL must be an HTTPS origin without a path for production builds.",
  );
}
