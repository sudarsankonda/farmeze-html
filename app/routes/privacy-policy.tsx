import type { LinksFunction, MetaFunction } from "react-router";
import { Link } from "react-router";
import { Container } from "../components/common/Container";

const description =
  "Read the FarmEZE draft Privacy Policy to understand the information used by its website and Android app, how it is processed, and what remains to be confirmed.";

export const meta: MetaFunction = () => [
  { title: "Privacy Policy | FarmEZE" },
  { name: "description", content: description },
  { property: "og:title", content: "Privacy Policy | FarmEZE" },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://farmeze.in/privacy-policy/" },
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
            This draft explains the data practices supported by the FarmEZE
            website and Android application code reviewed for this version.
          </p>
        </Container>
      </section>

      <Container>
        <article aria-label="Draft Privacy Policy" className="legal-document">
          <aside aria-label="Draft notice" className="legal-draft-notice">
            <strong>Draft — requires review before publication.</strong> The
            FarmEZE operator, contact details, retention rules and several
            service-provider practices still need confirmation. This is not
            legal approval or a statement of compliance.
          </aside>

          <p>
            <strong>Operator:</strong> [LEGAL OPERATOR / ENTITY NAME TO BE
            CONFIRMED]. No registered address has been supplied for this
            draft.
          </p>
          <p>
            This policy concerns{" "}
            <a href="https://farmeze.in/">farmeze.in</a> and the FarmEZE
            Android application. It describes current behavior found in the
            website, app and API source reviewed for this draft; it may not
            describe other systems or later changes.
          </p>

          <section aria-labelledby="privacy-website">
            <h2 id="privacy-website">1. Information entered on this website</h2>
            <p>
              The website contact form asks for your name, email address,
              subject, enquiry type and message. The current form only checks
              these fields in your browser. It is not connected to a submission
              service, and the website code does not send or store the message.
              Do not use it to send sensitive information.
            </p>
            <p>
              The website is delivered as static pages. The reviewed website
              source contains no analytics or advertising integration.
              Hosting-provider access logs, cookies and other infrastructure
              data practices have not been verified and must be confirmed with
              the hosting operator.
            </p>
          </section>

          <section aria-labelledby="privacy-app">
            <h2 id="privacy-app">2. Information used in the Android app</h2>
            <p>
              Information depends on the features you choose to use. The app
              and API support the following:
            </p>
            <ul>
              <li>
                <strong>Account and authentication:</strong> a mobile phone
                number for one-time-code verification, an account identifier,
                role and account status. Firebase Authentication is used for
                the app sign-in token flow.
              </li>
              <li>
                <strong>Profile and preferences:</strong> name, business or
                farm details, locality, district, state, postal code and your
                choice about displaying your phone number on public listing
                details. A profile image URL field exists; the reviewed app
                does not upload the locally selected profile photo.
              </li>
              <li>
                <strong>Marketplace and communications:</strong> listing or
                purchase-request details such as crop, variety, quantity,
                price, harvest date, description and location; uploaded listing
                photos; and enquiries such as the related listing, quantity and
                message. Service requests can include a description, requested
                date, locality, optional coordinates, budget and photos.
              </li>
              <li>
                <strong>Farm features:</strong> saved farm locations and
                coordinates, and crop-profile details such as crop, variety,
                growth stage and farming conditions, when you use those
                features.
              </li>
              <li>
                <strong>Crop Doctor inputs:</strong> the app can accept text,
                a selected crop image and optional recorded audio. The reviewed
                implementation runs analysis with a downloaded model on the
                device; it does not send those inputs to a remote inference
                service. Optional audio recording requires microphone
                permission.
              </li>
            </ul>
          </section>

          <section aria-labelledby="privacy-location">
            <h2 id="privacy-location">3. Location and technical information</h2>
            <p>
              Location permission is optional. If you choose a current farm
              location, the app can obtain approximate device location, resolve
              place details and save location information. Saved locations and
              coordinates can be sent to the FarmEZE API for weather and
              location features. The weather service uses Open-Meteo for
              geocoding and forecasts; a place search or forecast may therefore
              send the corresponding search text or coordinates to that
              provider. The Android geocoder provider and its data handling
              have not been confirmed.
            </p>
            <p>
              The source reviewed does not establish whether production
              infrastructure records IP addresses, device identifiers, access
              logs, diagnostic events or other technical information, or how
              long any such records are kept. These practices require operator
              verification.
            </p>
          </section>

          <section aria-labelledby="privacy-use">
            <h2 id="privacy-use">4. How information is used</h2>
            <p>
              The app and API use submitted information to verify sign-in,
              maintain profiles and preferences, create and display listings,
              support buyer-seller enquiries, manage service requests, and
              provide saved-location, weather and crop-profile features.
              Crop Doctor inputs are used for on-device analysis as described
              above.
            </p>
          </section>

          <section aria-labelledby="privacy-sharing">
            <h2 id="privacy-sharing">5. When information is shared</h2>
            <ul>
              <li>
                <strong>Public marketplace:</strong> active listings and
                listing images can be viewed without signing in. Listing
                details identify seller information. Your account phone number
                is shown on listing details only when you turn on the
                share-phone preference; it is off by default and can be turned
                off again in profile preferences.
              </li>
              <li>
                <strong>Other users:</strong> marketplace enquiries are
                available to the relevant listing owner and requester.
                Information you put in public listing fields may be visible to
                anyone.
              </li>
              <li>
                <strong>Authentication and messaging providers:</strong>{" "}
                Firebase Authentication is used in the sign-in flow. The
                backend sends phone numbers and verification responses to
                2Factor for OTP delivery and verification.
              </li>
              <li>
                <strong>Weather provider:</strong> Open-Meteo receives the
                location query or coordinates needed for the requested
                geocoding or forecast feature.
              </li>
            </ul>
            <p>
              The reviewed code does not establish any other routine sharing,
              advertising, sale of information, provider contracts, data
              locations or cross-border transfer practices. The operator must
              verify these details and the providers&apos; current terms before
              publication.
            </p>
          </section>

          <section aria-labelledby="privacy-retention">
            <h2 id="privacy-retention">6. Retention</h2>
            <p>
              No complete retention schedule or account-data deletion process
              was found in the reviewed materials. Profile, listing, enquiry,
              request, image, authentication-provider and operational-log
              retention periods must be confirmed by the operator. This draft
              does not promise deletion after a particular period.
            </p>
          </section>

          <section aria-labelledby="privacy-security">
            <h2 id="privacy-security">7. Security</h2>
            <p>
              The API requires Firebase authentication for protected account
              features and applies ownership checks to many user resources.
              This describes parts of the implementation, not a guarantee of
              security. Hosting, encryption, access management, backups,
              incident handling and other safeguards have not been fully
              verified and require review before publication.
            </p>
          </section>

          <section aria-labelledby="privacy-controls">
            <h2 id="privacy-controls">8. Privacy controls and account requests</h2>
            <p>
              The app supports updating profile information and changing the
              preference that displays your phone number on listing details.
              Listing owners can update listing status and manage listing
              images through the documented API.
            </p>
            <p>
              No self-service account deletion feature or account-deletion API
              was identified in the reviewed app and backend. You may email an
              account deletion request to the address in the contact section
              below. The operator must confirm how requests are verified and
              handled, what data can be deleted or must be retained, and
              whether a particular request can be completed. No response or
              deletion timeline is promised.
            </p>
          </section>

          <section aria-labelledby="privacy-contact">
            <h2 id="privacy-contact">9. Privacy enquiries</h2>
            <p>
              For privacy-related enquiries and account-related requests,
              including account deletion requests, email{" "}
              <a href="mailto:admin.farmeze@gmail.com">
                admin.farmeze@gmail.com
              </a>
              . The website&apos;s{" "}
              <Link to="/contact/">contact form</Link> does not send messages.
              Inbox monitoring, identity verification and request-handling
              procedures still need confirmation.
            </p>
          </section>

          <section aria-labelledby="privacy-changes">
            <h2 id="privacy-changes">10. Changes to this policy</h2>
            <p>
              Update this page when verified practices change. An effective
              date, version history and method for notifying app users have
              not been set in this draft.
            </p>
          </section>

          <aside aria-label="Items requiring legal review" className="legal-review-note">
            <h2>Items to resolve before publication</h2>
            <ul>
              <li>Identify the legal operator and confirm who monitors and handles privacy requests at the published email address.</li>
              <li>Confirm hosting logs, cookies, analytics and diagnostic collection.</li>
              <li>Verify provider roles, terms, locations and any other data sharing.</li>
              <li>Set retention, account-deletion, identity-verification and privacy-request procedures.</li>
              <li>Have counsel review this policy for the actual operating jurisdictions.</li>
            </ul>
          </aside>
        </article>
      </Container>
    </div>
  );
}
