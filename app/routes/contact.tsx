import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  CircleHelp,
  MessageSquareText,
  Send,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { buttonClassName } from "../components/common/Button";
import { Container } from "../components/common/Container";
import { SectionHeading } from "../components/common/SectionHeading";

const description =
  "Contact FarmEZE with a general question, business enquiry, feedback or technical support request.";

export const meta: MetaFunction = () => [
  { title: "Contact FarmEZE – Get in Touch" },
  { name: "description", content: description },
  { property: "og:title", content: "Contact FarmEZE – Get in Touch" },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://farmeze.in/contact/" },
  {
    property: "og:image",
    content: "https://farmeze.in/assets/images/farmer-field.webp",
  },
  {
    property: "og:image:alt",
    content: "An Indian farmer working among green crops",
  },
  { name: "twitter:card", content: "summary_large_image" },
];

export const links: LinksFunction = () => [
  { rel: "canonical", href: "https://farmeze.in/contact/" },
];

const enquiryTypes = [
  "General enquiries",
  "Business enquiries",
  "Feedback and suggestions",
  "Technical support",
] as const;

const contactChannels = [
  {
    title: "General enquiries",
    description:
      "For questions about FarmEZE, feedback, suggestions or technical support.",
    icon: CircleHelp,
  },
  {
    title: "Business enquiries",
    description:
      "For agricultural business, partnership and collaboration enquiries.",
    icon: BriefcaseBusiness,
  },
  {
    title: "Privacy and account requests",
    description:
      "For privacy questions or account-related requests, including account deletion requests.",
    icon: MessageSquareText,
  },
] as const;

type ContactField =
  | "fullName"
  | "email"
  | "subject"
  | "enquiryType"
  | "message";

type ContactErrors = Partial<Record<ContactField, string>>;

const fieldLabels: Record<ContactField, string> = {
  fullName: "Full name",
  email: "Email address",
  subject: "Subject",
  enquiryType: "Enquiry type",
  message: "Message",
};

export default function Contact() {
  const [errors, setErrors] = useState<ContactErrors>({});
  const [formNotice, setFormNotice] = useState("");

  function clearFieldError(field: ContactField) {
    setErrors((previous) => {
      if (!previous[field]) {
        return previous;
      }

      const next = { ...previous };
      delete next[field];
      return next;
    });
    setFormNotice("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const nextErrors: ContactErrors = {};

    for (const field of Object.keys(fieldLabels) as ContactField[]) {
      if (!String(data.get(field) ?? "").trim()) {
        nextErrors[field] = `Enter your ${fieldLabels[field].toLowerCase()}.`;
      }
    }
    if (!String(data.get("enquiryType") ?? "").trim()) {
      nextErrors.enquiryType = "Select an enquiry type.";
    }

    const emailInput = form.elements.namedItem("email");
    if (
      !nextErrors.email &&
      emailInput instanceof HTMLInputElement &&
      !emailInput.validity.valid
    ) {
      nextErrors.email = "Enter a valid email address.";
    }

    setErrors(nextErrors);
    setFormNotice("");

    const firstInvalidField = Object.keys(nextErrors)[0] as
      | ContactField
      | undefined;
    if (firstInvalidField) {
      setFormNotice(
        "Please correct the highlighted fields. Your message has not been sent.",
      );
      const control = form.elements.namedItem(firstInvalidField);
      if (control instanceof HTMLElement) {
        control.focus();
      }
      return;
    }

    setFormNotice(
      "The contact form is not connected yet. Your message has not been sent.",
    );
  }

  return (
    <div className="content-page contact-page">
      <section aria-labelledby="contact-hero-title" className="contact-hero">
        <Container className="contact-hero__inner">
          <div className="contact-hero__copy">
            <p className="content-hero__eyebrow">
              <MessageSquareText aria-hidden="true" size={16} />
              Contact FarmEZE
            </p>
            <h1 className="content-hero__title" id="contact-hero-title">
              Let&apos;s Connect
            </h1>
            <p className="content-hero__description">
              Have a question, suggestion or business enquiry? We would like to
              hear from you.
            </p>
          </div>
          <div aria-hidden="true" className="contact-hero__art">
            <span className="contact-hero__art-leaf">
              <Send size={38} strokeWidth={1.4} />
            </span>
            <span className="contact-hero__art-orbit contact-hero__art-orbit--one" />
            <span className="contact-hero__art-orbit contact-hero__art-orbit--two" />
            <span className="contact-hero__art-dot contact-hero__art-dot--one" />
            <span className="contact-hero__art-dot contact-hero__art-dot--two" />
          </div>
        </Container>
      </section>

      <section aria-label="Contact FarmEZE" className="contact-content">
        <Container className="contact-content__grid">
          <div className="contact-channels">
            <SectionHeading
              description="Email us directly for general or business enquiries, privacy questions, and account-related requests."
              eyebrow="How can we help?"
              title="Get in Touch"
            />
            <div className="contact-channels__grid">
              {contactChannels.map(({ description: channelDescription, icon: Icon, title }) => (
                <article className="contact-channel" key={title}>
                  <span aria-hidden="true" className="contact-channel__icon">
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  <h3>{title}</h3>
                  <p>{channelDescription}</p>
                  <a href="mailto:admin.farmeze@gmail.com">
                    admin.farmeze@gmail.com
                  </a>
                </article>
              ))}
            </div>
          </div>

          <div className="contact-form-card">
            <div className="contact-form-card__heading">
              <span aria-hidden="true" className="contact-form-card__icon">
                <MessageSquareText size={22} />
              </span>
              <div>
                <h2>Send us a message</h2>
                <p>All fields are required.</p>
              </div>
            </div>

            <p className="contact-form__notice">
              This contact form is not connected to a submission service yet.
              Messages entered here will not be sent or stored. To contact us,
              email{" "}
              <a href="mailto:admin.farmeze@gmail.com">
                admin.farmeze@gmail.com
              </a>
              .
            </p>

            <form
              className="contact-form"
              noValidate
              onSubmit={handleSubmit}
            >
              <div className="contact-form__field">
                <label htmlFor="contact-name">Full name <span>(required)</span></label>
                <input
                  aria-describedby={errors.fullName ? "contact-name-error" : undefined}
                  aria-invalid={Boolean(errors.fullName)}
                  autoComplete="name"
                  id="contact-name"
                  name="fullName"
                  onChange={() => clearFieldError("fullName")}
                  required
                  type="text"
                />
                {errors.fullName ? (
                  <p className="contact-form__error" id="contact-name-error">
                    {errors.fullName}
                  </p>
                ) : null}
              </div>

              <div className="contact-form__field">
                <label htmlFor="contact-email">Email address <span>(required)</span></label>
                <input
                  aria-describedby={errors.email ? "contact-email-error" : undefined}
                  aria-invalid={Boolean(errors.email)}
                  autoComplete="email"
                  id="contact-email"
                  name="email"
                  onChange={() => clearFieldError("email")}
                  required
                  type="email"
                />
                {errors.email ? (
                  <p className="contact-form__error" id="contact-email-error">
                    {errors.email}
                  </p>
                ) : null}
              </div>

              <div className="contact-form__field">
                <label htmlFor="contact-subject">Subject <span>(required)</span></label>
                <input
                  aria-describedby={errors.subject ? "contact-subject-error" : undefined}
                  aria-invalid={Boolean(errors.subject)}
                  id="contact-subject"
                  name="subject"
                  onChange={() => clearFieldError("subject")}
                  required
                  type="text"
                />
                {errors.subject ? (
                  <p className="contact-form__error" id="contact-subject-error">
                    {errors.subject}
                  </p>
                ) : null}
              </div>

              <div className="contact-form__field">
                <label htmlFor="contact-enquiry">Enquiry type <span>(required)</span></label>
                <select
                  aria-describedby={
                    errors.enquiryType ? "contact-enquiry-error" : undefined
                  }
                  aria-invalid={Boolean(errors.enquiryType)}
                  defaultValue=""
                  id="contact-enquiry"
                  name="enquiryType"
                  onChange={() => clearFieldError("enquiryType")}
                  required
                >
                  <option disabled value="">
                    Select an enquiry type
                  </option>
                  {enquiryTypes.map((enquiryType) => (
                    <option key={enquiryType} value={enquiryType}>
                      {enquiryType}
                    </option>
                  ))}
                </select>
                {errors.enquiryType ? (
                  <p className="contact-form__error" id="contact-enquiry-error">
                    {errors.enquiryType}
                  </p>
                ) : null}
              </div>

              <div className="contact-form__field contact-form__field--full">
                <label htmlFor="contact-message">Message <span>(required)</span></label>
                <textarea
                  aria-describedby={errors.message ? "contact-message-error" : undefined}
                  aria-invalid={Boolean(errors.message)}
                  id="contact-message"
                  name="message"
                  onChange={() => clearFieldError("message")}
                  required
                  rows={5}
                />
                {errors.message ? (
                  <p className="contact-form__error" id="contact-message-error">
                    {errors.message}
                  </p>
                ) : null}
              </div>

              <button
                className={buttonClassName({
                  size: "large",
                  className: "contact-form__submit",
                })}
                type="submit"
              >
                Validate message <Check aria-hidden="true" size={18} />
              </button>
              <p
                aria-live="polite"
                className={`contact-form__status${formNotice ? " contact-form__status--visible" : ""}`}
                role={formNotice ? "alert" : "status"}
              >
                {formNotice}
              </p>
            </form>
          </div>
        </Container>
      </section>

      <section aria-labelledby="contact-cta-title" className="contact-cta">
        <Container className="contact-cta__inner">
          <div>
            <p className="page-cta__eyebrow">Keep exploring</p>
            <h2 id="contact-cta-title">Discover More About FarmEZE</h2>
            <p>
              Explore the tools and ideas FarmEZE is bringing together for
              agriculture.
            </p>
          </div>
          <Link
            className={buttonClassName({
              variant: "secondary",
              size: "large",
            })}
            to="/features/"
          >
            Explore FarmEZE <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </Container>
      </section>
    </div>
  );
}
