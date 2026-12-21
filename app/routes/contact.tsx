import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  CircleHelp,
  LoaderCircle,
  MessageSquareText,
  Send,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { buttonClassName } from "../components/common/Button";
import { Container } from "../components/common/Container";
import { SectionHeading } from "../components/common/SectionHeading";
import { ApiError, submitContact } from "../lib/auth/api";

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

const contactChannels = [
  {
    title: "General Enquiries",
    description:
      "Questions about FarmEZE, feedback, suggestions or technical support.",
    icon: CircleHelp,
  },
  {
    title: "Business Enquiries",
    description:
      "Agricultural business, partnerships and collaboration enquiries.",
    icon: BriefcaseBusiness,
  },
  {
    title: "Privacy & Account Requests",
    description:
      "Privacy questions and account-related requests, including account deletion.",
    icon: MessageSquareText,
  },
] as const;

type ContactField =
  | "name"
  | "email"
  | "phone"
  | "subject"
  | "message";

type ContactErrors = Partial<Record<ContactField, string>>;

export default function Contact() {
  const [errors, setErrors] = useState<ContactErrors>({});
  const [formNotice, setFormNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submissionInFlight = useRef(false);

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionInFlight.current) {
      return;
    }

    submissionInFlight.current = true;
    const form = event.currentTarget;
    const data = new FormData(form);
    const nextErrors: ContactErrors = {};

    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const subject = String(data.get("subject") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    if (name.length < 2 || name.length > 100) {
      nextErrors.name = "Enter a name between 2 and 100 characters.";
    }
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      nextErrors.email = "Enter a valid email address (maximum 254 characters).";
    }
    if (
      phone &&
      (!/^\+?[0-9() .-]{7,25}$/.test(phone) ||
        (phone.match(/\d/g)?.length ?? 0) < 7 ||
        (phone.match(/\d/g)?.length ?? 0) > 15)
    ) {
      nextErrors.phone = "Enter a valid phone number or leave this field blank.";
    }
    if (subject.length < 3 || subject.length > 150) {
      nextErrors.subject = "Enter a subject between 3 and 150 characters.";
    }
    if (message.length < 10 || message.length > 3000) {
      nextErrors.message = "Enter a message between 10 and 3000 characters.";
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
      submissionInFlight.current = false;
      return;
    }

    setSubmitting(true);
    try {
      await submitContact({
        name,
        email,
        ...(phone ? { phone } : {}),
        subject,
        message,
        website: String(data.get("website") ?? "").trim(),
      });
      form.reset();
      setErrors({});
      setFormNotice("Thank you for contacting FarmEZE. Your message has been sent.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        setFormNotice("Please review your details and try submitting again.");
      } else if (error instanceof ApiError && error.status === 413) {
        setFormNotice("Your message is too large. Shorten it and try again.");
      } else if (error instanceof ApiError && error.status === 429) {
        const delay = error.retryAfterSeconds;
        setFormNotice(
          delay
            ? `Too many submissions. Please try again in ${delay} seconds.`
            : "Too many submissions. Please wait a while and try again.",
        );
      } else if (error instanceof ApiError && error.status === 503) {
        setFormNotice(
          "Contact submissions are temporarily unavailable. Please email admin.farmeze@gmail.com.",
        );
      } else if (error instanceof ApiError && error.code === "network") {
        setFormNotice(
          "We couldn't connect to FarmEZE. Check your connection and try again.",
        );
      } else {
        setFormNotice(
          "We couldn't send your message right now. Please try again or email admin.farmeze@gmail.com.",
        );
      }
    } finally {
      submissionInFlight.current = false;
      setSubmitting(false);
    }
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
              Our team is here to help you make the most of FarmEZE.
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
              description="Choose the type of enquiry below or send us a message using the contact form."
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
                </article>
              ))}
            </div>
            <div className="contact-email">
              <span className="contact-email__label">Contact email</span>
              <a href="mailto:admin.farmeze@gmail.com">
                admin.farmeze@gmail.com
              </a>
            </div>
          </div>

          <div className="contact-form-card">
            <div className="contact-form-card__heading">
              <span aria-hidden="true" className="contact-form-card__icon">
                <MessageSquareText size={22} />
              </span>
              <div>
                <h2>Send us a message</h2>
                <p>Name, email, subject and message are required. Phone is optional.</p>
              </div>
            </div>

            <p className="contact-form__notice">
              Use this form to contact the FarmEZE team. We look forward to hearing from you.
            </p>

            <form
              className="contact-form"
              noValidate
              onSubmit={handleSubmit}
            >
              <div aria-hidden="true" className="contact-form__honeypot">
                <label htmlFor="contact-website">Website</label>
                <input
                  autoComplete="off"
                  id="contact-website"
                  name="website"
                  tabIndex={-1}
                  type="text"
                />
              </div>

              <div className="contact-form__field">
                <label htmlFor="contact-name">Full name <span>(required)</span></label>
                <input
                  aria-describedby={errors.name ? "contact-name-error" : undefined}
                  aria-invalid={Boolean(errors.name)}
                  autoComplete="name"
                  id="contact-name"
                  maxLength={100}
                  minLength={2}
                  name="name"
                  onChange={() => clearFieldError("name")}
                  required
                  type="text"
                />
                {errors.name ? (
                  <p className="contact-form__error" id="contact-name-error">
                    {errors.name}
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
                  maxLength={254}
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
                <label htmlFor="contact-phone">
                  Phone number <span>(optional)</span>
                </label>
                <input
                  aria-describedby={errors.phone ? "contact-phone-error" : undefined}
                  aria-invalid={Boolean(errors.phone)}
                  autoComplete="tel"
                  id="contact-phone"
                  inputMode="tel"
                  maxLength={25}
                  name="phone"
                  onChange={() => clearFieldError("phone")}
                  type="tel"
                />
                {errors.phone ? (
                  <p className="contact-form__error" id="contact-phone-error">
                    {errors.phone}
                  </p>
                ) : null}
              </div>

              <div className="contact-form__field">
                <label htmlFor="contact-subject">Subject <span>(required)</span></label>
                <input
                  aria-describedby={errors.subject ? "contact-subject-error" : undefined}
                  aria-invalid={Boolean(errors.subject)}
                  id="contact-subject"
                  maxLength={150}
                  minLength={3}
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

              <div className="contact-form__field contact-form__field--full">
                <label htmlFor="contact-message">Message <span>(required)</span></label>
                <textarea
                  aria-describedby={errors.message ? "contact-message-error" : undefined}
                  aria-invalid={Boolean(errors.message)}
                  id="contact-message"
                  maxLength={3000}
                  minLength={10}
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
                disabled={submitting}
                type="submit"
              >
                {submitting ? (
                  <>
                    Sending… <LoaderCircle aria-hidden="true" className="contact-form__spinner" size={18} />
                  </>
                ) : (
                  <>
                    Send message <Check aria-hidden="true" size={18} />
                  </>
                )}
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
