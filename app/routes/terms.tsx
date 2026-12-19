import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { Container } from "../components/common/Container";

const description =
  "Read the FarmEZE Terms and Conditions for accounts, marketplace listings, service requests and platform use.";

export const meta: MetaFunction = () => [
  { title: "Terms and Conditions | FarmEZE" },
  { name: "description", content: description },
  { property: "og:title", content: "Terms and Conditions | FarmEZE" },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://farmeze.in/terms/" },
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
            These terms apply to use of the FarmEZE website and Android
            application.
          </p>
        </Container>
      </section>

      <Container>
        <article aria-label="Terms and Conditions" className="legal-document">
          <p><strong>Effective date:</strong> 19 December 2026</p>
          <p><strong>Last updated:</strong> 19 December 2026</p>

          <section aria-labelledby="terms-introduction">
            <h2 id="terms-introduction">1. Introduction and acceptance</h2>
            <p>
              These Terms and Conditions apply to the FarmEZE website at{" "}
              <a href="https://farmeze.in/">farmeze.in</a> and FarmEZE Android
              application (together, the “Services”). By accessing or using
              the Services, you agree to these terms. If you do not agree,
              do not use the Services.
            </p>
            <p>
              FarmEZE is the platform name. Contact information is provided in
              section 22.
            </p>
          </section>

          <section aria-labelledby="terms-platform">
            <h2 id="terms-platform">2. FarmEZE platform and roles</h2>
            <p>
              FarmEZE provides an agriculture-focused marketplace and
              related features through which users may act as farmers,
              buyers, sellers or farm-service providers. Available features
              may differ between the website and Android application.
            </p>
            <p>
              Unless a feature expressly says otherwise, a listing or service
              is offered by the user who created it. FarmEZE provides tools
              for users to discover listings and communicate; it is not the
              seller, buyer or owner of user-listed products, and does not
              itself promise payment, delivery or transaction completion.
            </p>
          </section>

          <section aria-labelledby="terms-eligibility">
            <h2 id="terms-eligibility">3. Eligibility</h2>
            <p>
              You may use the Services only if you are legally permitted to
              do so and can comply with these terms and the laws that apply
              to you. If you are not legally able to accept these terms on
              your own, you may use the Services only with any parent or
              guardian involvement and consent required by applicable law.
            </p>
          </section>

          <section aria-labelledby="terms-account">
            <h2 id="terms-account">4. Accounts and account security</h2>
            <p>
              Some features require an account. Sign-in may use a phone
              number, one-time verification code and Firebase Authentication.
              Provide accurate information, keep it current, protect your
              phone and verification codes, and promptly contact FarmEZE if
              you believe your account is being misused.
            </p>
            <p>
              Do not impersonate another person or share account access in a
              way that is unauthorized. You are responsible for activity
              through your account, except to the extent applicable law
              provides otherwise. The Services do not currently provide
              self-service account deletion; you may request account closure
              by contacting FarmEZE as described in section 22.
            </p>
          </section>

          <section aria-labelledby="terms-user-roles">
            <h2 id="terms-user-roles">5. Farmer, buyer, seller and provider roles</h2>
            <p>
              Users may browse or create listings, enquire about products, or
              seek or offer farm-related services where those features are
              available. A user acting as a seller or service provider is
              responsible for the products or services they offer. A buyer or
              requester is responsible for evaluating the offer and deciding
              whether to proceed.
            </p>
          </section>

          <section aria-labelledby="terms-listings">
            <h2 id="terms-listings">6. Marketplace listings and accuracy</h2>
            <p>
              The user who creates a listing is responsible for ensuring that
              it is lawful, accurate, current and authorized. This includes
              the description, product or service, identity and authority to
              offer it, location and any other information supplied.
            </p>
            <p>
              Listings and associated images may be visible to other users or
              the public. Do not include private or sensitive information in
              public listing fields. Update or deactivate a listing when its
              information is no longer accurate or the offer is no longer
              available.
            </p>
          </section>

          <section aria-labelledby="terms-pricing">
            <h2 id="terms-pricing">7. Price, quantity and availability</h2>
            <p>
              Prices, quantities, units, harvest or service dates and
              availability are supplied by users and may change. Buyers
              should confirm current details, applicable charges and all
              arrangements directly with the seller or provider before
              proceeding. FarmEZE does not set or verify each user&apos;s
              offer.
            </p>
          </section>

          <section aria-labelledby="terms-enquiries">
            <h2 id="terms-enquiries">8. Buyer-seller communication and enquiries</h2>
            <p>
              An enquiry lets users communicate interest in a listing. Users
              are responsible for the content of their enquiries and replies,
              for verifying information shared with them, and for deciding
              whether to communicate or transact.
            </p>
            <p>
              An enquiry does not by itself create a contract, reserve goods
              or confirm availability. Any agreement, including payment,
              delivery, collection, quality, warranty or service terms, is
              between the users involved unless FarmEZE expressly states
              otherwise for a particular feature.
            </p>
          </section>

          <section aria-labelledby="terms-services">
            <h2 id="terms-services">9. Farm services and provider interactions</h2>
            <p>
              Where a farm-service feature is available, a service request is
              not a guarantee that a provider will accept, perform or complete
              the requested work. The requester and provider are responsible
              for agreeing scope, timing, price, safety and other terms, and
              for complying with applicable law.
            </p>
          </section>

          <section aria-labelledby="terms-user-content">
            <h2 id="terms-user-content">10. User content and uploaded images</h2>
            <p>
              You retain responsibility for the content and images you submit.
              You must have the rights and permissions needed to submit them
              and must not violate another person&apos;s rights, privacy or
              applicable law.
            </p>
            <p>
              You give FarmEZE permission to host, process and display that
              content as needed to operate, maintain and protect the relevant
              Services and make the content available to the users or
              audiences you choose through those features. This permission
              ends when the content is removed, subject to copies or records
              retained as described in the{" "}
              <Link to="/privacy-policy/">Privacy Policy</Link> or required by
              law.
            </p>
          </section>

          <section aria-labelledby="terms-prohibited">
            <h2 id="terms-prohibited">11. Prohibited activities</h2>
            <p>You must not use the Services to:</p>
            <ul>
              <li>publish false, deceptive, unlawful or unauthorized listings or offers;</li>
              <li>impersonate another person or misuse an account;</li>
              <li>harass, threaten, defraud, spam or harm another user;</li>
              <li>submit content that infringes rights or contains malicious code;</li>
              <li>interfere with the Services or attempt unauthorized access; or</li>
              <li>use the Services in violation of applicable law or these terms.</li>
            </ul>
          </section>

          <section aria-labelledby="terms-reports">
            <h2 id="terms-reports">12. Reporting suspicious activity and complaints</h2>
            <p>
              Report suspected fraud, misleading listings, impersonation,
              security concerns or other complaints by emailing FarmEZE using
              the details in section 22. Include only the information needed
              to explain the concern. FarmEZE may review reports and take
              appropriate action, subject to applicable law.
            </p>
          </section>

          <section aria-labelledby="terms-suspension">
            <h2 id="terms-suspension">13. Account suspension and termination</h2>
            <p>
              FarmEZE may restrict, suspend or end access where reasonably
              necessary to protect users or the Services, address a suspected
              breach or unlawful activity, or comply with law. Where
              appropriate and legally permitted, FarmEZE will provide notice
              and an opportunity to contact us about the decision. You may
              also stop using the Services at any time. Account closure does
              not necessarily delete information; see the{" "}
              <Link to="/privacy-policy/">Privacy Policy</Link>.
            </p>
          </section>

          <section aria-labelledby="terms-ip">
            <h2 id="terms-ip">14. Intellectual property</h2>
            <p>
              The FarmEZE name, website, software and FarmEZE-provided
              materials are protected by applicable intellectual-property
              rights and remain with their respective rights holders. You may
              use the Services for their intended purpose, but may not copy,
              modify or redistribute protected materials except as permitted
              by law or with permission from the rights holder.
            </p>
          </section>

          <section aria-labelledby="terms-third-party">
            <h2 id="terms-third-party">15. Third-party services and links</h2>
            <p>
              The Services may rely on third-party providers, including
              Firebase Authentication and 2Factor for authentication and OTP
              functions, and may connect to other services for particular
              features. Third-party services and linked websites have their
              own terms and privacy practices. Your use of them may be subject
              to those terms.
            </p>
          </section>

          <section aria-labelledby="terms-availability">
            <h2 id="terms-availability">16. Availability and maintenance</h2>
            <p>
              FarmEZE may update, maintain, limit or discontinue features.
              Access may be interrupted by maintenance, technical issues or
              events outside FarmEZE&apos;s reasonable control. FarmEZE does
              not guarantee uninterrupted availability or a particular
              response time.
            </p>
          </section>

          <section aria-labelledby="terms-disputes">
            <h2 id="terms-disputes">17. FarmEZE&apos;s role in transactions</h2>
            <p>
              FarmEZE provides a platform for users to find listings and
              communicate. Unless a feature expressly states otherwise,
              FarmEZE does not own or sell listed products, act as an
              agricultural service provider, collect transaction payments,
              provide escrow, arrange delivery or guarantee a transaction.
              Buyers, sellers, requesters and providers are responsible for
              their own dealings and agreements.
            </p>
            <p>
              Users should verify the other party, listing, product or service,
              price, quantity, quality, payment arrangements, delivery or
              collection, and any relevant permits before proceeding.
            </p>
          </section>

          <section aria-labelledby="terms-responsibilities">
            <h2 id="terms-responsibilities">18. User responsibilities</h2>
            <p>
              You are responsible for your use of the Services, the accuracy
              and legality of information you submit, and your decisions when
              engaging with another user. Use reasonable care when evaluating
              offers and do not rely solely on a listing or communication as
              verification of a person, product, service or outcome.
            </p>
          </section>

          <section aria-labelledby="terms-liability">
            <h2 id="terms-liability">19. Liability</h2>
            <p>
              To the extent permitted by applicable law, FarmEZE is not
              responsible for losses arising from a user&apos;s listing,
              conduct, product, service or separate transaction, or from a
              third-party service outside FarmEZE&apos;s control. FarmEZE does
              not guarantee user-submitted information or the quality,
              availability or performance of a user&apos;s offer.
            </p>
            <p>
              Nothing in these terms excludes or limits liability where that
              is prohibited by law or removes any mandatory statutory or
              consumer protection. Each limitation applies only to the extent
              permitted by the law that applies.
            </p>
          </section>

          <section aria-labelledby="terms-governing-law">
            <h2 id="terms-governing-law">20. Governing law and disputes</h2>
            <p>
              These terms are governed by the laws of India, subject to
              mandatory laws and protections that apply to you. If a concern
              cannot be resolved by contacting FarmEZE, it may be brought
              before a court or forum competent under applicable law. Nothing
              in this section limits a right or remedy that cannot lawfully
              be limited.
            </p>
          </section>

          <section aria-labelledby="terms-changes">
            <h2 id="terms-changes">21. Changes to these terms</h2>
            <p>
              FarmEZE may update these terms as the Services or applicable
              requirements change. The revised terms will show their
              effective and last-updated dates. Where required by law,
              significant changes will be communicated before they take
              effect.
            </p>
          </section>

          <section aria-labelledby="terms-contact">
            <h2 id="terms-contact">22. Contact information and complaints</h2>
            <p>
              Contact FarmEZE by email for general enquiries,
              account-related questions, privacy and personal-data requests,
              complaints or legal enquiries.
            </p>
            <address>
              <strong>FarmEZE</strong><br />
              Hyderabad, Telangana, India<br />
              Email: <a href="mailto:admin.farmeze@gmail.com">admin.farmeze@gmail.com</a>
            </address>
          </section>

          <p>
            How personal information is handled is explained in the{" "}
            <Link to="/privacy-policy/">Privacy Policy</Link>.
          </p>
        </article>
      </Container>
    </div>
  );
}
