import { expect, test } from "@playwright/test";

const browserOrigin = "http://127.0.0.1:5173";
const corsHeaders = {
  "access-control-allow-origin": browserOrigin,
  "access-control-allow-methods": "GET, POST, PUT, PATCH, OPTIONS",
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

test("contact form submits successfully without overflowing desktop or mobile viewports", async ({
  page,
}) => {
  let submissions = 0;
  await page.route("**/api/v1/contact", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    submissions += 1;
    expect(route.request().postDataJSON()).toMatchObject({
      name: "Visitor Name",
      email: "visitor@example.test",
      subject: "FarmEZE enquiry",
      message: "Please tell me more about FarmEZE.",
      website: "",
    });
    await route.fulfill({
      status: 200,
      headers: { ...corsHeaders, "content-type": "application/json" },
      body: envelope("OK"),
    });
  });

  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 375, height: 812 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/contact/");
    await page.getByLabel(/Full name/).fill("Visitor Name");
    await page.getByLabel(/Email address/).fill("visitor@example.test");
    await page.getByLabel(/Subject/).fill("FarmEZE enquiry");
    await page.getByLabel(/Message/).fill("Please tell me more about FarmEZE.");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText(/Your message has been sent/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }

  expect(submissions).toBe(2);
});
