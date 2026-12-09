import { expect, test, type Page, type Route } from "@playwright/test";

const apiOrigin = "https://api.farmeze.test";
const browserOrigin = "http://127.0.0.1:5173";
const corsHeaders = {
  "access-control-allow-origin": browserOrigin,
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "*",
};

function envelope(data: unknown) {
  return JSON.stringify({
    success: true,
    message: "OK",
    data,
    timestamp: new Date().toISOString(),
  });
}

async function installMarketplaceMocks(page: Page) {
  const state = { detailRequests: 0 };
  await page.route(`${apiOrigin}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    if (url.pathname === "/api/v1/listings") {
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: envelope({
          content: [{
            id: "listing-1",
            farmerId: "farmer-1",
            listingType: "SELL",
            cropName: "Rice",
            variety: "Sona Masuri",
            quantity: 12,
            unit: "QUINTAL",
            expectedPrice: 2200,
            priceUnit: "QUINTAL",
            harvestDate: "2026-12-15",
            district: "Nalgonda",
            description: "Fresh harvested rice.",
            status: "ACTIVE",
            createdAt: "2026-12-01T10:00:00Z",
            updatedAt: "2026-12-01T10:00:00Z",
            state: "Telangana",
            latitude: null,
            longitude: null,
            distanceKm: null,
          }],
          number: 0,
          totalPages: 1,
          last: true,
          totalElements: 1,
          empty: false,
        }),
      });
      return;
    }

    if (url.pathname === "/api/v1/listings/listing-1/images") {
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: envelope([]),
      });
      return;
    }

    if (url.pathname === "/api/v1/listings/listing-1") {
      state.detailRequests += 1;
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: envelope({
          id: "listing-1",
          farmerId: "farmer-1",
          listingType: "SELL",
          cropName: "Rice",
          category: "Grains",
          variety: "Sona Masuri",
          quantity: 12,
          unit: "QUINTAL",
          expectedPrice: 2200,
          priceUnit: "QUINTAL",
          harvestDate: "2026-12-15",
          district: "Nalgonda",
          state: "Telangana",
          description: "Fresh harvested rice.",
          status: "ACTIVE",
          createdAt: "2026-12-01T10:00:00Z",
          updatedAt: "2026-12-01T10:00:00Z",
          seller: {
            sellerId: "farmer-1",
            sellerName: "Test Farmer",
            businessName: null,
            profilePhotoUrl: null,
            mobileNumber: null,
            location: "Nalgonda",
          },
        }),
      });
      return;
    }

    await route.fulfill({ status: 404, headers: corsHeaders, body: "Not found" });
  });
  return state;
}

test("marketplace cards open a refreshable listing detail route", async ({ page }) => {
  const state = await installMarketplaceMocks(page);
  await page.goto("/marketplace/", { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: /Rice/ }).click();

  await expect(page).toHaveURL(/\/marketplace\/listing-1\/$/);
  await expect(page.getByRole("heading", { name: "Rice" })).toBeVisible();
  await expect(page.getByText("Fresh harvested rice.")).toBeVisible();
  await expect(page.getByRole("img", { name: "Rice, no image available" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Rice" })).toBeVisible();
  expect(state.detailRequests).toBeGreaterThanOrEqual(2);
});
