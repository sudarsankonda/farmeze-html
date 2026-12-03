import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../lib/auth/types";
import LoginPage from "./login";

const authMock = vi.hoisted(() => ({
  context: {
    authIssue: null as "blocked" | "unavailable" | "configuration" | null,
    isAuthenticated: false,
    loading: false,
    loginWithOtp: vi.fn(),
    requestOtp: vi.fn(),
  },
}));

vi.mock("../lib/auth/AuthProvider", () => ({
  useAuth: () => authMock.context,
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/account" element={<p>Account destination</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function submitPhone() {
  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "9876543210" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send OTP" }));
}

beforeEach(() => {
  authMock.context.authIssue = null;
  authMock.context.isAuthenticated = false;
  authMock.context.loading = false;
  authMock.context.loginWithOtp.mockReset().mockResolvedValue(undefined);
  authMock.context.requestOtp.mockReset().mockResolvedValue({
    expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
    resendAvailableAt: new Date(Date.now() + 60_000).toISOString(),
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("OTP login page", () => {
  it("sends a +91 phone number and verifies the six-digit OTP", async () => {
    renderLogin();

    await submitPhone();
    expect(authMock.context.requestOtp).toHaveBeenCalledWith("+919876543210");
    expect(await screen.findByText("A verification code has been sent to your phone.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Resend code in \d+s/ }).hasAttribute("disabled")).toBe(true);

    fireEvent.change(screen.getByLabelText("Six-digit verification code"), {
      target: { value: "123456" },
    });
    expect(screen.getByRole("button", { name: "Verify OTP" }).hasAttribute("disabled")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Verify OTP" }));
    await waitFor(() => {
      expect(authMock.context.loginWithOtp).toHaveBeenCalledWith(
        "+919876543210",
        "123456",
      );
    });
    expect(await screen.findByText("Account destination")).toBeTruthy();
  });

  it("enables resend when the 60-second cooldown expires", async () => {
    vi.useFakeTimers();
    renderLogin();

    await submitPhone();
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByRole("button", { name: /Resend code in/ }).hasAttribute("disabled")).toBe(true);
    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByRole("button", { name: "Resend code" }).hasAttribute("disabled")).toBe(false);
  });

  it("shows a safe invalid-code message", async () => {
    authMock.context.loginWithOtp.mockRejectedValue(new ApiError(400, "http"));
    renderLogin();
    await submitPhone();
    expect(await screen.findByText("A verification code has been sent to your phone.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Six-digit verification code"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify OTP" }));

    expect(await screen.findByText("That code is incorrect. Check it and try again.")).toBeTruthy();
  });

  it("honors the server Retry-After value for rate-limited OTP requests", async () => {
    authMock.context.requestOtp.mockRejectedValue(
      new ApiError(429, "http", 35),
    );
    renderLogin();
    await submitPhone();

    expect(
      await screen.findByText(
        "Too many requests. Please wait 35 seconds before trying again.",
      ),
    ).toBeTruthy();
  });
});
