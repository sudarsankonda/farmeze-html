import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../lib/auth/api";
import Contact from "./contact";

const submitContactMock = vi.hoisted(() => vi.fn());

vi.mock("../lib/auth/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/auth/api")>()),
  submitContact: submitContactMock,
}));

function renderContact() {
  return render(
    <MemoryRouter>
      <Contact />
    </MemoryRouter>,
  );
}

function fillContactForm() {
  fireEvent.change(screen.getByLabelText(/Full name/), {
    target: { value: "Visitor Name" },
  });
  fireEvent.change(screen.getByLabelText(/Email address/), {
    target: { value: "visitor@example.test" },
  });
  fireEvent.change(screen.getByLabelText(/Subject/), {
    target: { value: "FarmEZE enquiry" },
  });
  fireEvent.change(screen.getByLabelText(/Message/), {
    target: { value: "Please tell me more about FarmEZE." },
  });
}

beforeEach(() => {
  submitContactMock.mockReset().mockResolvedValue("OK");
});

describe("contact form", () => {
  it("shows the enquiry categories and a single contact email", () => {
    renderContact();

    expect(screen.getByText("Choose the type of enquiry below or send us a message using the contact form.")).toBeTruthy();
    expect(screen.getByText("Questions about FarmEZE, feedback, suggestions or technical support.")).toBeTruthy();
    expect(screen.getByText("Agricultural business, partnerships and collaboration enquiries.")).toBeTruthy();
    expect(screen.getByText("Privacy questions and account-related requests, including account deletion.")).toBeTruthy();

    const contactEmail = screen.getByRole("link", {
      name: "admin.farmeze@gmail.com",
    });
    expect(contactEmail.getAttribute("href")).toBe("mailto:admin.farmeze@gmail.com");
    expect(
      screen.getAllByRole("link", { name: "admin.farmeze@gmail.com" }),
    ).toHaveLength(1);
  });

  it("validates fields before sending and uses the public contact API", async () => {
    renderContact();
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText("Enter a name between 2 and 100 characters.")).toBeTruthy();
    expect(submitContactMock).not.toHaveBeenCalled();

    fillContactForm();
    fireEvent.change(screen.getByLabelText(/Phone number/), {
      target: { value: "+1 (415) 555-0134" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(submitContactMock).toHaveBeenCalledTimes(1));
    expect(submitContactMock).toHaveBeenCalledWith({
      name: "Visitor Name",
      email: "visitor@example.test",
      phone: "+1 (415) 555-0134",
      subject: "FarmEZE enquiry",
      message: "Please tell me more about FarmEZE.",
      website: "",
    });
    expect(await screen.findByText(/Your message has been sent/)).toBeTruthy();
    expect(screen.getByLabelText(/Full name/)).toHaveProperty("value", "");
  });

  it("keeps values after delivery failure and blocks duplicate submissions", async () => {
    let resolveSubmission!: (value: string) => void;
    submitContactMock.mockImplementationOnce(
      () => new Promise((resolve) => {
        resolveSubmission = resolve;
      }),
    );
    renderContact();
    fillContactForm();
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    const sendingButton = await screen.findByRole("button", { name: /Sending/ });
    const form = sendingButton.closest("form");
    if (!form) throw new Error("Contact form was not rendered.");
    fireEvent.submit(form);
    expect(submitContactMock).toHaveBeenCalledTimes(1);

    resolveSubmission("OK");
    expect(await screen.findByText(/Your message has been sent/)).toBeTruthy();

    submitContactMock.mockRejectedValueOnce(new ApiError(503, "http"));
    fillContactForm();
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText(/temporarily unavailable/)).toBeTruthy();
    expect(screen.getByLabelText(/Full name/)).toHaveProperty("value", "Visitor Name");
  });

  it("shows a clear message when the backend cannot be reached", async () => {
    submitContactMock.mockRejectedValueOnce(new ApiError(0, "network"));
    renderContact();
    fillContactForm();
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText(/couldn't connect to FarmEZE/)).toBeTruthy();
    expect(screen.getByLabelText(/Email address/)).toHaveProperty(
      "value",
      "visitor@example.test",
    );
  });
});
