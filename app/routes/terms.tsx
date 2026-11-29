import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { Container } from "../components/common/Container";

const description =
  "Review the draft FarmEZE Terms and Conditions for using its website and Android app, including accounts, marketplace listings, responsibilities and service limitations.";

export const meta: MetaFunction = () => [
  { title: "Terms and Conditions | FarmEZE" },
  { name: "description", content: description },
  { property: "og:title", content: "Terms and Conditions | FarmEZE" },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://farmeze.in/terms/" },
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
  { rel: "canonical", href: "https://farmeze.in/terms/" },
];

export default function Terms() {
  return (
    <div className="legal-page">
      <section aria-labelledby="terms-title" className="legal-page__hero">
        <Container>
          <p className="legal-page__eyebrow">FarmEZE · Legal information</p>
          <h1 id="terms-title">Terms and Conditions</h1>
          <p>
            A plain-language draft for using the FarmEZE website and Android
            application.
          </p>
        </Container>
      </section>

      <Container>
        <article aria-label="Draft Terms and Conditions" className="legal-document">
          <aside aria-label="Draft notice" className="legal-draft-notice">
            <strong>Draft — requires legal review before publication.</strong>{" "}
            These terms are not approved or a substitute for legal advice.
            Several operating, enforcement and liability details remain
            unresolved.
          </aside>

          <p>
            <strong>Service operator:</strong> [LEGAL OPERATOR / ENTITY NAME TO
            BE CONFIRMED]. No registered address, legal jurisdiction or
            formal notice procedure has been supplied for this draft.
          </p>

          <section aria-labelledby="terms-introduction">
            <h2 id="terms-introduction">1. Introduction</h2>
            <p>
              These draft terms describe proposed rules for accessing
              <a href="https://farmeze.in/"> farmeze.in</a> and using the
              FarmEZE Android application (together, the “Services”). They need
              to be reviewed and completed by the service operator before they
              are relied on as binding terms.
            </p>
          </section>

          <section aria-labelledby="terms-acceptance">
            <h2 id="terms-acceptance">2. Acceptance of terms</h2>
            <p>
              The intended rule is that a person who accesses or uses the
              Services accepts the applicable terms. If you do not agree, do
              not use the Services. How users will be shown these terms and
              asked to accept them in the app must be confirmed before launch.
            </p>
            <p className="legal-review-note">
              <strong>Legal review required:</strong> Decide when acceptance
              occurs, how consent is recorded, and how minors and existing
              accounts are handled.
            </p>
          </section>

          <section aria-labelledby="terms-service">
            <h2 id="terms-service">3. What FarmEZE provides</h2>
            <p>
              FarmEZE is an agriculture-focused digital platform. Its current
              app and API support product listings and discovery, buyer-seller
              enquiries, service requests, farm-location and weather features,
              crop information and on-device Crop Doctor assistance. The
              website describes these features and provides general
              information.
            </p>
            <p>
              The documented marketplace supports listings and enquiries; the
              reviewed API does not document FarmEZE payment, escrow, delivery
              or transaction processing.
            </p>
          </section>

          <section aria-labelledby="terms-eligibility">
            <h2 id="terms-eligibility">4. Eligibility and your responsibilities</h2>
            <p>
              Use the Services only if you are legally able to agree to these
              terms and are permitted to use the relevant features. Provide
              accurate information, keep it current, and use the Services
              lawfully and respectfully. Feature-specific age and eligibility
              requirements have not been verified.
            </p>
            <p className="legal-review-note">
              <strong>Legal review required:</strong> Confirm minimum age,
              capacity, geographic availability and any eligibility
              requirements before publication.
            </p>
          </section>

          <section aria-labelledby="terms-account">
            <h2 id="terms-account">5. Account use</h2>
            <p>
              App sign-in uses a phone number verified by a one-time code and
              Firebase Authentication. Keep access to your phone and account
              secure, do not impersonate another person, and promptly stop
              using an account you no longer control. You are responsible for
              activity carried out through your account, subject to applicable
              law.
            </p>
            <p>
              The reviewed app and API do not provide a self-service account
              deletion process. The operator must establish and publish a
              working account-closure and data-request process before these
              terms are finalized.
            </p>
          </section>

          <section aria-labelledby="terms-marketplace">
            <h2 id="terms-marketplace">6. Marketplace responsibilities</h2>
            <p>
              Use marketplace features to make genuine agricultural listings
              or requests. You are responsible for information you submit,
              including the legality, accuracy and completeness of your
              listing, prices, quantities, availability, location, dates and
              descriptions. Do not list items or services you are not
              authorized to offer or request.
            </p>
            <p>
              Do not treat a listing as verified by FarmEZE. Buyers and sellers
              should independently assess the other party, product, quality,
              quantity, price, safety, payment, collection and delivery
              arrangements before proceeding.
            </p>
          </section>

          <section aria-labelledby="terms-listings">
            <h2 id="terms-listings">7. Product listings and seller information</h2>
            <p>
              Active listings and their images may be visible to the public.
              Do not include private or sensitive information in public listing
              fields. Your registered phone number is displayed on public
              listing details only if you enable the app&apos;s
              share-phone preference; you can turn that preference off in the
              app.
            </p>
            <p>
              Remove or update listing information that is no longer accurate.
              You are responsible for any content and images you upload and
              must have permission to use them.
            </p>
          </section>

          <section aria-labelledby="terms-interactions">
            <h2 id="terms-interactions">8. Buyer and seller interactions</h2>
            <p>
              FarmEZE provides tools for users to discover listings and
              exchange enquiries. Buyers and sellers are responsible for
              deciding whether to proceed and for agreeing any separate
              transaction terms. FarmEZE does not guarantee a response,
              agreement, payment, delivery, product quality, seller conduct or
              buyer conduct.
            </p>
            <p className="legal-review-note">
              <strong>Legal review required:</strong> Confirm FarmEZE&apos;s
              intended role in user transactions, dispute handling and any
              applicable consumer or marketplace obligations.
            </p>
          </section>

          <section aria-labelledby="terms-prohibited">
            <h2 id="terms-prohibited">9. Prohibited activities</h2>
            <p>Do not use the Services to:</p>
            <ul>
              <li>post false, misleading, unlawful or unauthorized listings;</li>
              <li>impersonate another person or misuse another person&apos;s account or information;</li>
              <li>harass, threaten, defraud, spam or otherwise harm other users;</li>
              <li>upload content that violates another person&apos;s rights or contains malicious code;</li>
              <li>interfere with, probe, disrupt or attempt to gain unauthorized access to the Services; or</li>
              <li>use the Services in a way that violates applicable law.</li>
            </ul>
          </section>

          <section aria-labelledby="terms-ip">
            <h2 id="terms-ip">10. Intellectual property and user content</h2>
            <p>
              Respect intellectual-property and other rights in FarmEZE
              materials and in content submitted by other users. Do not copy,
              modify or redistribute materials unless you have permission or
              another legal right to do so. You remain responsible for having
              the rights needed to submit your own content.
            </p>
            <p className="legal-review-note">
              <strong>Legal review required:</strong> Identify the relevant
              rights holder and define the license, moderation, removal and
              continued-storage rules for user-submitted content.
            </p>
          </section>

          <section aria-labelledby="terms-third-party">
            <h2 id="terms-third-party">11. Third-party services</h2>
            <p>
              Some app functions rely on services such as Firebase
              Authentication, 2Factor for OTP messaging, Open-Meteo for
              weather and geocoding, and Android platform features. Those
              services may have their own terms and privacy practices. Their
              complete contractual relationship with FarmEZE has not been
              verified for this draft.
            </p>
          </section>

          <section aria-labelledby="terms-availability">
            <h2 id="terms-availability">12. Availability and changes to features</h2>
            <p>
              FarmEZE may change, suspend or discontinue features as the
              platform develops. Continuous availability, uninterrupted
              access, data recovery and support response times are not
              established by the reviewed materials.
            </p>
          </section>

          <section aria-labelledby="terms-disclaimers">
            <h2 id="terms-disclaimers">13. Disclaimers</h2>
            <p>
              FarmEZE marketplace information is supplied by users and is not
              a guarantee of product quality, availability, quantity, seller
              identity or conduct. Weather information can be incomplete or
              change. Crop Doctor output is generated on-device and is
              informational only; it is not a confirmed disease diagnosis,
              treatment instruction or substitute for qualified agricultural
              advice. Users make their own farming and transaction decisions.
            </p>
            <p className="legal-review-note">
              <strong>Legal review required:</strong> Confirm the precise
              disclaimers and any non-excludable consumer or other rights.
            </p>
          </section>

          <section aria-labelledby="terms-liability">
            <h2 id="terms-liability">14. Limitation of liability</h2>
            <p>
              No final limitation or exclusion of liability is stated in this
              draft. The enforceable scope, exceptions and any rights that
              cannot be limited must be written and approved by qualified
              counsel before publication.
            </p>
          </section>

          <section aria-labelledby="terms-changes">
            <h2 id="terms-changes">15. Changes to these terms</h2>
            <p>
              The operator should publish revised terms with an effective date
              and provide notice where required. No notice method, version
              history or effective date has been established in this draft.
            </p>
          </section>

          <section aria-labelledby="terms-contact">
            <h2 id="terms-contact">16. Contact information</h2>
            <p>
              The legal operator remains to be confirmed. For general or
              business enquiries and legal questions, email{" "}
              <a href="mailto:admin.farmeze@gmail.com">
                admin.farmeze@gmail.com
              </a>
              . The website&apos;s{" "}
              <Link to="/contact/">contact form</Link> does not send messages.
              Whether this email is a valid address for formal legal notices
              or service, and any required postal address or jurisdiction,
              remain to be confirmed.
            </p>
          </section>

          <aside aria-label="Items requiring legal review" className="legal-review-note">
            <h2>Items to resolve before publication</h2>
            <ul>
              <li>Confirm legal operator, registered address, formal notice process, applicable jurisdiction, eligible users and acceptance method.</li>
              <li>Review marketplace role, user-content rights, moderation and dispute handling.</li>
              <li>Approve enforceable disclaimers, liability terms, notices and effective-date rules.</li>
              <li>Confirm third-party service obligations and any terms governing payments or transactions.</li>
              <li>Have counsel review applicable laws and jurisdictions without assuming one here.</li>
            </ul>
          </aside>
        </article>
      </Container>
    </div>
  );
}
