import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { Container } from "../components/common/Container";

const description =
  "Read the FarmEZE Privacy Policy for information about data used by the website and Android app.";

export const meta: MetaFunction = () => [
  { title: "Privacy Policy | FarmEZE" },
  { name: "description", content: description },
  { property: "og:title", content: "Privacy Policy | FarmEZE" },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://farmeze.in/privacy-policy/" },
];

export const links: LinksFunction = () => [
  { rel: "canonical", href: "https://farmeze.in/privacy-policy/" },
];

export default function PrivacyPolicy() {
  return (
    <div className="legal-page">
      <section aria-labelledby="privacy-title" className="legal-page__hero">
        <Container>
          <p className="legal-page__eyebrow">FarmEZE · Legal information</p>
          <h1 id="privacy-title">Privacy Policy</h1>
          <p>
            This policy explains how information is handled when you use the
            FarmEZE website and Android application.
          </p>
        </Container>
      </section>

      <Container>
        <article aria-label="Privacy Policy" className="legal-document">
          <p><strong>Effective date:</strong> 19 December 2026</p>
          <p><strong>Last updated:</strong> 19 December 2026</p>

          <section aria-labelledby="privacy-introduction">
            <h2 id="privacy-introduction">1. Introduction and scope</h2>
            <p>
              This Privacy Policy explains how information is handled when you
              use the FarmEZE website at{" "}
              <a href="https://farmeze.in/">farmeze.in</a> and FarmEZE Android
              application (together, the “Services”). FarmEZE is the platform
              name. Website and Android features may handle information
              differently; this policy describes the information relevant to
              the features you choose to use.
            </p>
          </section>

          <section aria-labelledby="privacy-contact-details">
            <h2 id="privacy-contact-details">2. Platform identity and contact</h2>
            <p>
              For privacy questions, account-related matters, complaints or
              legal enquiries, contact FarmEZE using the details in section 22.
            </p>
          </section>

          <section aria-labelledby="privacy-information">
            <h2 id="privacy-information">3. Information you provide or that is generated</h2>
            <p>
              Depending on the features you use, information may include your
              phone number and account identifier; profile name, farm or
              business details and location; marketplace listing details,
              prices, quantities, availability and enquiries; service-request
              details and provider information; and images, messages or other
              content you submit. Information may also include saved farm or
              crop details and, when you use relevant Android features, crop
              images or recorded audio.
            </p>
            <p>
              You can choose whether to provide optional information. Do not
              include sensitive information in public listing fields or
              messages unless it is needed for your interaction.
            </p>
          </section>

          <section aria-labelledby="privacy-authentication">
            <h2 id="privacy-authentication">4. Registration and OTP authentication</h2>
            <p>
              When you register or sign in using a phone number, FarmEZE
              processes the number and the one-time verification code needed
              to authenticate you. OTP delivery and verification involve
              FarmEZE&apos;s backend and its OTP provider, 2Factor. Firebase
              Authentication is used to establish authenticated sessions for
              the website and app.
            </p>
            <p>
              The website uses browser-session persistence for its Firebase
              sign-in session. Keep your phone and verification codes secure.
            </p>
          </section>

          <section aria-labelledby="privacy-profile">
            <h2 id="privacy-profile">5. Profile and account information</h2>
            <p>
              FarmEZE processes profile and account information to create and
              maintain your account, show the profile details you provide and
              support account features. You can update profile information
              through available account settings.
            </p>
          </section>

          <section aria-labelledby="privacy-marketplace">
            <h2 id="privacy-marketplace">6. Marketplace listings and enquiries</h2>
            <p>
              When you create or respond to a marketplace listing, FarmEZE
              processes the listing information and enquiry details needed to
              display listings and support communication between users.
              Active listing information and images may be visible to visitors.
              Your phone number is displayed on listing details only when the
              applicable phone-sharing preference allows it.
            </p>
          </section>

          <section aria-labelledby="privacy-services">
            <h2 id="privacy-services">7. Farm service requests and providers</h2>
            <p>
              When you use an available farm-service feature, FarmEZE may
              process the request description, requested date, location,
              budget, photographs and related provider or communication
              details that you submit. Request details are used to support the
              request and interactions between the people involved.
            </p>
          </section>

          <section aria-labelledby="privacy-content">
            <h2 id="privacy-content">8. Images and user-generated content</h2>
            <p>
              If you upload a listing image, service-request image or other
              content, FarmEZE processes it to provide the feature you use,
              including displaying it to relevant users. Android features may
              also let you provide crop images or audio for crop-related
              assistance. The content and any personal information in it may
              be visible to others according to the feature and your settings.
            </p>
          </section>

          <section aria-labelledby="privacy-location">
            <h2 id="privacy-location">9. Location information</h2>
            <p>
              Location information may include the locality, district, state
              or coordinates you provide or save. If you choose a location
              feature in the Android app, it may use device location with your
              permission. Where a location or weather feature uses an external
              service such as Open-Meteo, the relevant search text or
              coordinates may be sent to that service to provide the feature.
            </p>
          </section>

          <section aria-labelledby="privacy-technical">
            <h2 id="privacy-technical">10. Device, browser, cookies and sessions</h2>
            <p>
              The website and app process the technical information needed to
              make requests and operate on your device or browser. The website
              uses Firebase browser-session persistence and browser storage
              for certain in-progress submissions. Browser and device settings
              may affect these features. This policy does not promise that
              every browser, host or network diagnostic record is controlled
              by FarmEZE.
            </p>
          </section>

          <section aria-labelledby="privacy-use">
            <h2 id="privacy-use">11. How information is used</h2>
            <ul>
              <li>to register and authenticate users and maintain sessions;</li>
              <li>to create and manage profiles, listings, enquiries and service requests;</li>
              <li>to provide location, weather or crop-related features when used;</li>
              <li>to communicate with users and respond to requests or complaints;</li>
              <li>to operate, maintain and protect the Services; and</li>
              <li>to meet applicable legal obligations and address disputes.</li>
            </ul>
          </section>

          <section aria-labelledby="privacy-sharing">
            <h2 id="privacy-sharing">12. Sharing and service providers</h2>
            <p>
              FarmEZE shares information as needed to provide the Services:
              listing and enquiry information with relevant users; service
              request information with relevant providers or requesters; and
              information with service providers that support authentication,
              OTP delivery, hosting, platform operations or a feature you
              choose to use. These providers process information for their
              services and may have their own privacy terms.
            </p>
            <p>
              FarmEZE does not control how another user or an independent
              provider uses information after it is shared with them. We may
              also disclose information where required by law or needed to
              protect users, the Services or legal rights.
            </p>
          </section>

          <section aria-labelledby="privacy-security">
            <h2 id="privacy-security">13. Data storage and security</h2>
            <p>
              Information is processed by FarmEZE&apos;s platform services and
              the providers used for the features described above. Access to
              account features is protected by authentication and applicable
              account permissions. No method of internet transmission or
              electronic storage can be guaranteed completely secure, so
              protect your sign-in details and use care when sharing content.
            </p>
          </section>

          <section aria-labelledby="privacy-retention">
            <h2 id="privacy-retention">14. Data retention</h2>
            <p>
              FarmEZE retains information for as long as reasonably needed to
              provide the relevant feature, maintain account and platform
              records, resolve requests or disputes, protect the Services, or
              meet legal obligations. Retention may vary by information type
              and feature; no fixed retention period is promised by this
              policy.
            </p>
          </section>

          <section aria-labelledby="privacy-requests">
            <h2 id="privacy-requests">15. Account deletion and personal-data requests</h2>
            <p>
              The website and app do not currently provide self-service
              account deletion. To request account closure, access to or
              correction or deletion of personal information, email FarmEZE
              using the contact details in section 22. Sending a request does
              not itself delete an account or record. FarmEZE may need to
              verify your identity, and some information may need to be kept
              for legal, security or dispute-related reasons. No completion
              timeline is promised.
            </p>
          </section>

          <section aria-labelledby="privacy-choices">
            <h2 id="privacy-choices">16. Your choices and rights</h2>
            <p>
              You can choose what information to provide, update available
              profile details, and use the available setting to control whether
              your phone number is shown on listing details. Depending on the
              law that applies to you, you may have rights to request access,
              correction or deletion of personal information. Contact FarmEZE
              to make a request; applicable legal requirements and permitted
              exceptions may affect how it is handled.
            </p>
          </section>

          <section aria-labelledby="privacy-children">
            <h2 id="privacy-children">17. Children&apos;s privacy</h2>
            <p>
              If you are a child or are below the age at which you may
              independently consent under the laws that apply to you, use the
              Services only with any parent or guardian involvement and
              consent required by those laws. A parent or guardian who has a
              concern about a child&apos;s information may contact FarmEZE.
            </p>
          </section>

          <section aria-labelledby="privacy-links">
            <h2 id="privacy-links">18. External links</h2>
            <p>
              The Services may link to websites or services operated by others.
              Their privacy practices are governed by their own notices, and
              FarmEZE is not responsible for their independent handling of
              information.
            </p>
          </section>

          <section aria-labelledby="privacy-changes">
            <h2 id="privacy-changes">19. Changes to this policy</h2>
            <p>
              FarmEZE may update this policy to reflect changes to the Services
              or applicable requirements. The revised policy will show its
              effective and last-updated dates. Continued use of the Services
              after the updated policy takes effect is subject to that policy,
              to the extent permitted by law.
            </p>
          </section>

          <section aria-labelledby="privacy-contact-method">
            <h2 id="privacy-contact-method">20. Contacting FarmEZE</h2>
            <p>
              Use the contact details below for general enquiries,
              account-related questions, privacy and personal-data requests,
              complaints and legal enquiries.
            </p>
          </section>

          <section aria-labelledby="privacy-governing-context">
            <h2 id="privacy-governing-context">21. India context</h2>
            <p>
              FarmEZE is operated for users in India. This policy is to be
              read consistently with applicable Indian law and any mandatory
              privacy rights that apply to you.
            </p>
          </section>

          <section aria-labelledby="privacy-contact">
            <h2 id="privacy-contact">22. Contact information</h2>
            <address>
              <strong>FarmEZE</strong><br />
              Hyderabad, Telangana, India<br />
              Email: <a href="mailto:admin.farmeze@gmail.com">admin.farmeze@gmail.com</a>
            </address>
          </section>

          <p>
            For the rules governing use of the Services, read the{" "}
            <Link to="/terms/">Terms and Conditions</Link>.
          </p>
        </article>
      </Container>
    </div>
  );
}
