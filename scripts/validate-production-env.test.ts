import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  APPROVED_PRODUCTION_API_ORIGIN,
  validateProductionApiOrigin,
} from "./validate-production-env.mjs";

describe("production API configuration", () => {
  it("uses the existing local backend origin for development", () => {
    const developmentEnv = readFileSync(
      resolve(process.cwd(), ".env.development"),
      "utf8",
    );
    expect(developmentEnv).toContain(
      "VITE_API_BASE_URL=http://localhost:9000",
    );
  });

  it("uses the approved production origin", () => {
    const productionEnv = readFileSync(
      resolve(process.cwd(), ".env.production"),
      "utf8",
    );
    expect(productionEnv).toContain(
      "VITE_API_BASE_URL=https://api.farmeze.in",
    );
    expect(validateProductionApiOrigin(APPROVED_PRODUCTION_API_ORIGIN)).toBe(
      APPROVED_PRODUCTION_API_ORIGIN,
    );
  });

  it("rejects a missing production origin", () => {
    expect(() => validateProductionApiOrigin(undefined)).toThrow(
      /VITE_API_BASE_URL is required/,
    );
  });

  it.each([
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "https://127.0.0.2:8080",
  ])("rejects localhost or loopback origin %s", (value) => {
    expect(() => validateProductionApiOrigin(value)).toThrow(
      /localhost|approved HTTPS production origin/,
    );
  });

  it("rejects plain HTTP production origins", () => {
    expect(() =>
      validateProductionApiOrigin("http://api.farmeze.in"),
    ).toThrow(/approved HTTPS production origin/);
  });

  it("rejects an unintended production domain", () => {
    expect(() =>
      validateProductionApiOrigin("https://api.example.test"),
    ).toThrow(/must equal https:\/\/api\.farmeze\.in/);
  });

  it("rejects invalid URLs and API paths", () => {
    expect(() => validateProductionApiOrigin("not-a-url")).toThrow(
      /is invalid/,
    );
    expect(() =>
      validateProductionApiOrigin("https://api.farmeze.in/api/v1"),
    ).toThrow(/approved HTTPS production origin/);
  });
});
