import { expect, test, type Page, type Route } from "@playwright/test";

const apiOrigin = "https://api.farmeze.test";
const browserOrigin = "http://127.0.0.1:5173";
const corsHeaders = {
  "access-control-allow-origin": browserOrigin,
  "access-control-allow-methods": "GET, POST, PUT, PATCH, OPTIONS",
  "access-control-allow-headers": "*",
  "access-control-expose-headers": "Retry-After",
};

interface MockOptions {
  verifyStatus?: number;
  profileStatus?: number;
  role?: "USER" | "ADMIN";
}

interface MockState {
  otpPhoneNumber?: string;
  verifyRequests: number;
  profileRequests: number;
  myListingRequests: number;
  enquiryCreateBody?: Record<string, unknown>;
  enquiryCreateKey?: string;
  listingCreateBody?: Record<string, unknown>;
  listingCreateKey?: string;
  listingCreateRequests: number;
  firebaseSignInRequests: number;
  tokenRefreshRequests: number;
}

function envelope(data: unknown) {
  return JSON.stringify({
    success: true,
    message: "OK",
    data,
    timestamp: new Date().toISOString(),
  });
}

function mockIdToken() {
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      iss: "https://securetoken.google.com/farm-project",
      aud: "farm-project",
      auth_time: now,
      user_id: "user-1",
      sub: "user-1",
      iat: now,
      exp: now + 3600,
      firebase: { identities: {}, sign_in_provider: "custom" },
    }),
  ).toString("base64url");
  return `e30.${payload}.test-signature`;
}

async function respondToOptions(route: Route) {
  await route.fulfill({ status: 204, headers: corsHeaders });
}

async function installMocks(page: Page, options: MockOptions = {}) {
  const state: MockState = {
    verifyRequests: 0,
    profileRequests: 0,
    myListingRequests: 0,
    listingCreateRequests: 0,
    firebaseSignInRequests: 0,
    tokenRefreshRequests: 0,
  };

  await page.route(`${apiOrigin}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "OPTIONS") {
      await respondToOptions(route);
    } else if (url.pathname.endsWith("/api/v1/auth/send-otp")) {
      state.otpPhoneNumber = request.postDataJSON().phoneNumber as string;
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: envelope({
          expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
          resendAvailableAt: new Date(Date.now() + 60_000).toISOString(),
        }),
      });
    } else if (url.pathname.endsWith("/api/v1/auth/verify-otp")) {
      state.verifyRequests += 1;
      if (options.verifyStatus) {
        await route.fulfill({
          status: options.verifyStatus,
          headers: { ...corsHeaders, "content-type": "application/json" },
          body: JSON.stringify({ success: false, message: "Invalid OTP" }),
        });
      } else {
        await route.fulfill({
          status: 200,
          headers: { ...corsHeaders, "content-type": "application/json" },
          body: envelope({
            customToken: "mock-custom-token",
            userId: "user-1",
            phoneNumber: "+919876543210",
            role: options.role ?? "USER",
            status: "ACTIVE",
          }),
        });
      }
    } else if (url.pathname.endsWith("/api/v1/users/me")) {
      state.profileRequests += 1;
      if (options.profileStatus) {
        await route.fulfill({
          status: options.profileStatus,
          headers: corsHeaders,
          body: JSON.stringify({ success: false, message: "Access denied" }),
        });
      } else {
        await route.fulfill({
          status: 200,
          headers: { ...corsHeaders, "content-type": "application/json" },
          body: envelope({
            id: "user-1",
            phoneNumber: "+919876543210",
            fullName: "Test Farmer",
            businessName: null,
            village: null,
            mandal: null,
            district: null,
            state: null,
            pincode: null,
            profileImageUrl: null,
            sharePhoneNumberOnListings: false,
            phoneVerified: true,
            role: options.role ?? "USER",
            status: "ACTIVE",
          }),
        });
      }
    } else if (
      url.pathname === "/api/v1/listings/listing-1" &&
      request.method() === "GET"
    ) {
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: envelope({
          id: "listing-1",
          farmerId: "farmer-2",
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
            sellerId: "farmer-2",
            sellerName: "Marketplace Farmer",
            businessName: null,
            profilePhotoUrl: null,
            mobileNumber: "+919999999999",
            location: "Nalgonda",
          },
        }),
      });
    } else if (
      url.pathname === "/api/v1/listings/listing-1/images" &&
      request.method() === "GET"
    ) {
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: envelope([]),
      });
    } else if (
      url.pathname === "/api/v1/enquiries" &&
      request.method() === "POST"
    ) {
      state.enquiryCreateBody = request.postDataJSON() as Record<string, unknown>;
      state.enquiryCreateKey = request.headers()["idempotency-key"];
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: envelope({
          id: "enquiry-1",
          listingId: "listing-1",
          cropName: "Rice",
          variety: "Sona Masuri",
          buyerId: "user-1",
          buyerDisplayName: null,
          farmerId: "farmer-2",
          requestedQuantity: 12,
          unit: "QUINTAL",
          message: "Interested in this rice listing.",
          status: "PENDING",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }),
      });
    } else if (
      url.pathname === "/api/v1/enquiries/my" &&
      request.method() === "GET"
    ) {
      const body = state.enquiryCreateBody;
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: envelope({
          content: body
            ? [{
                id: "enquiry-1",
                listingId: "listing-1",
                cropName: "Rice",
                variety: "Sona Masuri",
                buyerId: "user-1",
                buyerDisplayName: null,
                farmerId: "farmer-2",
                requestedQuantity: body.requestedQuantity,
                unit: body.unit,
                message: body.message,
                status: "PENDING",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }]
            : [],
          number: Number(url.searchParams.get("page") ?? "0"),
          totalPages: body ? 1 : 0,
          last: true,
          first: true,
          totalElements: body ? 1 : 0,
          empty: !body,
        }),
      });
    } else if (
      url.pathname.endsWith("/api/v1/listings/my") ||
      url.pathname.endsWith("/api/v1/listings")
    ) {
      if (url.pathname.endsWith("/api/v1/listings/my")) {
        state.myListingRequests += 1;
      } else if (request.method() === "POST") {
        state.listingCreateRequests += 1;
        state.listingCreateBody = request.postDataJSON() as Record<string, unknown>;
        state.listingCreateKey = request.headers()["idempotency-key"];
        await route.fulfill({
          status: 200,
          headers: { ...corsHeaders, "content-type": "application/json" },
          body: envelope({
            id: "listing-1",
            farmerId: "user-1",
            listingType: "SELL",
            cropName: state.listingCreateBody?.cropName,
            variety: state.listingCreateBody?.variety ?? null,
            quantity: state.listingCreateBody?.quantity,
            unit: state.listingCreateBody?.unit,
            expectedPrice: state.listingCreateBody?.expectedPrice ?? null,
            priceUnit: state.listingCreateBody?.priceUnit ?? null,
            harvestDate: state.listingCreateBody?.harvestDate,
            district: state.listingCreateBody?.district,
            description: state.listingCreateBody?.description ?? null,
            status: "ACTIVE",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            state: state.listingCreateBody?.state ?? null,
            latitude: null,
            longitude: null,
            distanceKm: null,
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: envelope({
          content: [],
          number: Number(url.searchParams.get("page") ?? "0"),
          totalPages: 0,
          last: true,
          first: true,
          totalElements: 0,
          empty: true,
        }),
      });
    } else {
      await route.fulfill({ status: 404, headers: corsHeaders });
    }
  });

  await page.route("https://identitytoolkit.googleapis.com/**", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await respondToOptions(route);
      return;
    }
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/accounts:signInWithCustomToken")) {
      state.firebaseSignInRequests += 1;
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: JSON.stringify({
          localId: "user-1",
          idToken: mockIdToken(),
          refreshToken: "mock-refresh-token",
          expiresIn: "3600",
          providerId: "custom",
        }),
      });
    } else if (path.endsWith("/accounts:lookup")) {
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: JSON.stringify({
          users: [
            {
              localId: "user-1",
              phoneNumber: "+919876543210",
              providerUserInfo: [{ providerId: "phone", rawId: "+919876543210" }],
            },
          ],
        }),
      });
    } else {
      await route.fulfill({ status: 404, headers: corsHeaders });
    }
  });

  await page.route("https://securetoken.googleapis.com/**", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await respondToOptions(route);
      return;
    }
    state.tokenRefreshRequests += 1;
    await route.fulfill({
      status: 500,
      headers: { ...corsHeaders, "content-type": "application/json" },
      body: JSON.stringify({ error: { message: "Mock refresh not expected" } }),
    });
  });

  return state;
}

async function sendOtp(page: Page) {
  await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
  await page.getByLabel("Phone number").fill("9876543210");
  await page.getByRole("button", { name: "Send OTP" }).click();
}

async function verifyOtp(page: Page) {
  await expect(page.getByLabel("Six-digit verification code")).toBeVisible();
  await page.getByLabel("Six-digit verification code").fill("123456");
  await page.getByRole("button", { name: "Verify OTP" }).click();
}

test("signed-out visitor opens the login route", async ({ page }) => {
  await installMocks(page);
  await page.goto("/login/");

  await expect(page.getByRole("heading", { name: "Sign in with your phone" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
});

test("visitor requests an OTP using the expected phone number", async ({ page }) => {
  const mocks = await installMocks(page);
  await page.goto("/login/");
  await sendOtp(page);

  await expect(page.getByText("A verification code has been sent to your phone.")).toBeVisible();
  expect(mocks.otpPhoneNumber).toBe("+919876543210");
});

test("invalid OTP displays a useful error", async ({ page }) => {
  const mocks = await installMocks(page, { verifyStatus: 400 });
  await page.goto("/login/");
  await sendOtp(page);
  await verifyOtp(page);

  await expect(page.getByRole("alert")).toContainText(
    "That code is incorrect. Check it and try again.",
  );
  expect(mocks.firebaseSignInRequests).toBe(0);
});

test("successful login redirects to the account route", async ({ page }) => {
  const mocks = await installMocks(page);
  await page.goto("/login/");
  await sendOtp(page);
  await verifyOtp(page);

  await expect(page).toHaveURL(/\/account\/?$/);
  await expect(page.getByRole("heading", { name: "Test Farmer" })).toBeVisible();
  await expect(page.getByText("You haven’t created any listings yet.")).toBeVisible();
  expect(mocks.myListingRequests).toBeGreaterThan(0);
  expect(mocks.firebaseSignInRequests).toBe(1);
});

test("successful ADMIN login opens the customer dashboard without an admin redirect", async ({ page }) => {
  const mocks = await installMocks(page, { role: "ADMIN" });
  await page.goto("/login/");
  await sendOtp(page);
  await verifyOtp(page);

  await expect(page).toHaveURL(/\/account\/?$/);
  await expect(page.getByRole("heading", { name: "Test Farmer" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Administration" })).toHaveCount(0);
  expect(mocks.myListingRequests).toBeGreaterThan(0);
});

test("customer contacts a seller and views the created enquiry", async ({ page }) => {
  const mocks = await installMocks(page);
  await page.goto("/login/");
  await sendOtp(page);
  await verifyOtp(page);
  await expect(page).toHaveURL(/\/account\/?$/);
  await page.goto("/marketplace/listing-1/");

  await expect(page.getByRole("heading", { name: "Rice" })).toBeVisible();
  await expect(page.getByText("+919999999999")).toHaveCount(0);
  await page.getByRole("button", { name: "Contact Seller" }).click();
  await page.getByLabel("Message").fill("Interested in this rice listing.");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText("Your enquiry was sent successfully.")).toBeVisible();
  expect(mocks.enquiryCreateBody).toEqual({
    listingId: "listing-1",
    requestedQuantity: 12,
    unit: "QUINTAL",
    message: "Interested in this rice listing.",
  });
  expect(mocks.enquiryCreateKey).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  );

  await page.getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "My Enquiries" })
    .click();
  await expect(page.getByRole("heading", { name: "My Enquiries" })).toBeVisible();
  await expect(page.getByText("Rice")).toBeVisible();
  await expect(page.getByText("Seller details are not included with enquiries")).toBeVisible();
});

test("authenticated dashboard navigation is available on small screens", async ({ page }) => {
  await installMocks(page);
  await page.goto("/login/");
  await sendOtp(page);
  await verifyOtp(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("heading", { name: "Test Farmer" })).toBeVisible();
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "My Listings" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Marketplace" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Account" })).toBeVisible();
});

test("browser refresh restores the authenticated Firebase session", async ({ page }) => {
  const mocks = await installMocks(page);
  await page.goto("/login/");
  await sendOtp(page);
  await verifyOtp(page);
  await expect(page.getByRole("heading", { name: "Test Farmer" })).toBeVisible();

  await page.reload();

  await expect(page.getByRole("heading", { name: "Test Farmer" })).toBeVisible();
  expect(mocks.profileRequests).toBeGreaterThanOrEqual(2);
});

test("logout returns the visitor to a public route", async ({ page }) => {
  await installMocks(page);
  await page.goto("/login/");
  await sendOtp(page);
  await verifyOtp(page);
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();

  await expect(page).toHaveURL(/\/login\/?$/);
  await expect(page.getByRole("heading", { name: "Sign in with your phone" })).toBeVisible();
});

test("signed-out visitor cannot access the account route", async ({ page }) => {
  await installMocks(page);
  await page.goto("/account/");

  await expect(page).toHaveURL(/\/login\/?$/);
  await expect(page.getByRole("heading", { name: "Sign in with your phone" })).toBeVisible();
  await expect(page.getByText("Account status:")).toHaveCount(0);
});

test("USER cannot access the admin route", async ({ page }) => {
  await installMocks(page, { role: "USER" });
  await page.goto("/admin/");
  await sendOtp(page);
  await verifyOtp(page);

  await expect(page).toHaveURL(/\/account\/?$/);
  await expect(page.getByRole("heading", { name: "Test Farmer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Admin access" })).toHaveCount(0);
});

test("BLOCKED account cannot remain on a protected route", async ({ page }) => {
  await installMocks(page, { profileStatus: 403 });
  await page.goto("/account/");
  await sendOtp(page);
  await verifyOtp(page);

  await expect(page).toHaveURL(/\/login\/?$/);
  await expect(page.getByRole("alert")).toContainText("This account is blocked");
  await expect(page.getByText("Account status:")).toHaveCount(0);
});

test("HTTP 429 displays the Retry-After cooldown", async ({ page }) => {
  await page.route(`${apiOrigin}/**`, async (route) => {
    if (route.request().method() === "OPTIONS") {
      await respondToOptions(route);
      return;
    }
    await route.fulfill({
      status: 429,
      headers: { ...corsHeaders, "Retry-After": "37" },
      body: JSON.stringify({ success: false, message: "Too many requests" }),
    });
  });
  await page.goto("/login/");
  await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
  await sendOtp(page);

  await expect(page.getByRole("alert")).toContainText(
    "Too many requests. Please wait 37 seconds before trying again.",
  );
});

test("HTTP 403 does not trigger Firebase token refresh retries", async ({ page }) => {
  const mocks = await installMocks(page, { profileStatus: 403 });
  await page.goto("/login/");
  await sendOtp(page);
  await verifyOtp(page);
  await expect(page.getByRole("alert")).toContainText("This account is blocked");

  expect(mocks.profileRequests).toBe(1);
  expect(mocks.tokenRefreshRequests).toBe(0);
});

test("public pages remain accessible without authentication", async ({ page }) => {
  await installMocks(page);
  for (const route of [
    "/",
    "/features/",
    "/about/",
    "/contact/",
    "/privacy-policy/",
    "/terms/",
  ]) {
    await page.goto(route);
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${route.replaceAll("/", "\\/")}$`));
  }
});
