# FarmEZE Marketplace End-to-End Quality Audit

## 1. Executive summary

**Overall readiness:** Ready for further testing, but not ready for a production pilot or production release.

The backend and Android implementations have the broadest marketplace coverage. The React customer site now contains substantial marketplace functionality in the inspected worktree, including authentication, listing creation/editing, listing images, listing details, enquiries, received enquiries, status changes, and My Listings. This is materially more complete than the earlier web-authentication document suggested. The implementation is still not fully production-ready because source inspection and test runs leave several runtime integrations unverified.

Major concerns:

- Android debug builds use `http://127.0.0.1:19000`, while the backend defaults to port `9000`. This is a verified configuration mismatch that can prevent the debug Android app from reaching the local API.
- The backend has no enquiry duplicate-prevention or listing-submission idempotency mechanism. Rapid retries or repeated form submissions can create duplicate records.
- Received-enquiry API responses set `buyerDisplayName` to `null`; neither Android nor Web can reliably identify the buyer from the response.
- React browse search exposes only pagination and no search/filter/sort controls, while Android sends the backend's supported search criteria.
- Listing status transitions are enum-wide and unrestricted by a transition table. The current contract supports direct transitions, but that is a data-integrity and business-policy risk rather than a current ownership bypass.
- Buyer behavior, Firebase identity, local image storage, concurrent status updates, and network failure recovery still require real multi-client/runtime verification.

## 2. Architecture overview

### Android

- Kotlin/Compose application in `C:\Users\sudar\AndroidStudioProjects\FarmEZE`.
- Firebase OTP sign-in uses `AuthRepository` and `FarmEzeApi`.
- Marketplace implementation is under `app/src/main/java/in/farmeze/marketplace/`.
- Enquiry implementation is under `app/src/main/java/in/farmeze/enquiry/`.
- The Android release build points to `https://api.farmeze.in`; debug points to `http://127.0.0.1:19000`.

### React

- React 19, React Router 7, TypeScript and Vite.
- Firebase/browser authentication is in `app/lib/auth/`.
- Marketplace pages are implemented under `app/routes/` and marketplace components under `app/components/marketplace/`.
- Production build uses static/SPA prerender output.

### Backend

- Spring Boot REST API in `farmeze-api`.
- Firebase bearer authentication through `FirebaseAuthenticationFilter`.
- Stateless Spring Security configuration.
- Produce listing APIs: `/api/v1/listings`.
- Image APIs: `/api/v1/listings/{listingId}/images`.
- Enquiry APIs: `/api/v1/enquiries`.
- Profile APIs: `/api/v1/users`.
- H2 test profile is separate from production persistence and migrations.

The backend is the authority for validation, ownership, and account status. Frontend route guards are UX controls and do not provide authorization.

## 3. End-to-end journey results

### 3.1 Registration and authentication

**Backend**

- OTP send and verify endpoints are public.
- Successful OTP verification issues a Firebase custom token for a `USER` or existing stored account.
- Firebase UID for OTP users is the FarmEZE UUID.
- Protected APIs require an active Firebase-mapped account.
- `USER` and `ADMIN` roles can access customer operations; `BLOCKED` accounts cannot.
- Invalid tokens return `401`; blocked or unauthorized access returns `403`.

**Android**

- `AuthRepository.verifyOtp` signs in with the custom token, requires Firebase UID to match the returned user ID, obtains an ID token, loads `/api/v1/users/me`, and checks the profile ID.
- Restore obtains the current Firebase user, ID token, profile, and ID match.
- `signOut` clears the local Firebase session.
- The source handles profile and ID mismatch as a sign-in failure and signs out locally.

**React**

- The Firebase and OTP implementation is complete in source and has unit/E2E coverage.
- Auth state uses Firebase browser persistence and profile loading.
- A `403` is preserved as an account/access error and is not treated as token expiry.
- Protected mutations with `401` clear the local session.
- GET requests may perform one forced ID-token refresh and retry once.
- Mutation requests receive at most the normal request handling and are not automatically retried.

**Conclusion:** Authentication contracts are consistent across Android and Web source code. OTP delivery and real Firebase session restoration remain runtime gaps.

### 3.2 Listing creation

Backend creation validation includes:

- Crop name 1-100 characters.
- Variety and category 100 characters maximum.
- Quantity positive, 9 integer digits and 3 fractional digits.
- Unit `KG`, `QUINTAL`, or `TONNE`.
- SELL listings require price and price unit.
- Priced BUY listings require price and price unit together.
- Harvest date, district and optional description/location/state.
- Coordinates must be supplied together and within valid ranges.
- New listings default to `ACTIVE`.

Android and React expose the required field types and unit enums. React also supports BUY and SELL and sends the listing type on creation.

Potential differences:
- React has no separate category API/picker; category remains free text, matching backend.
- React enforces browser file and form constraints but does not implement every backend numeric constraint as a single field-level rule.
- Duplicate submission protection is not server-authoritative.

### 3.3 Listing image management

Backend contracts:

- Maximum five active images.
- Maximum 2 MB per image.
- JPEG and WebP only.
- 20-megapixel limit.
- Multipart field name `image`.
- Upload requires an active owner of an `ACTIVE` listing.
- Image deletion requires listing ownership.
- Public reads are available for active listings; inactive listing images require owner authentication.

Android has camera/gallery selection, previews, JPEG/WebP preparation, removal, upload/delete sequencing and partial-failure handling. React also implements the same file and size constraints, preview, gallery, delete, and multipart upload APIs in source.

Partial image failures do not roll back listing text or already-uploaded/deleted image operations. React retains enough returned file/image state to retry the remaining state. This is usable but should be treated as multi-operation workflow, not transaction atomicity.

Potential risks:
- Concurrent image uploads are not protected by a database constraint. Backend tests cover concurrency behavior, but the final maximum-count guarantee should be runtime-verified under simultaneous requests.
- React has no dimension validation before upload if the browser supplies a JPEG/WebP; backend validation is authoritative.

### 3.4 Marketplace browsing and search

Backend search:

- Only `ACTIVE` listings.
- Keyword, crop, variety, district, state, price, quantity, harvest date, listing type and coordinates.
- Page and size bounds.
- Sorting by creation time, price, quantity, harvest date or distance.
- Deterministic ordering for non-distance sorts.

Android implements backend search criteria and load-more/pagination.

React browse:

- Calls public paginated search/list APIs.
- Displays SELL/BUY, quantity/unit, price, location and harvest date.
- Supports previous/next pagination.
- Provides loading, empty and retry states.
- Does not expose keyword, filters or sorting controls in the inspected source.

Pagination is stable for supported sort fields because the backend includes an ID tie-breaker. Distance sorting is server behavior and was not runtime-tested.

### 3.5 Listing details

Backend public details require an `ACTIVE` listing and active seller. The detail response includes listing metadata and a privacy-controlled seller phone number. It does not contain coordinates.

Android has a dedicated detail destination and image gallery.

React now has `/marketplace/:id`, image gallery, 404/unavailable handling and retry behavior.

Inactive and SOLD listings are not public through the public detail endpoint, even to their owner. React's owner edit flow handles this by a detail fallback so text can be loaded from My Listings, and may separately load owner-authorized images.

### 3.6 Contact Seller and enquiry creation

Backend:

- Enquiries require authenticated active Firebase users.
- Self-enquiry is prohibited.
- Listing must be `ACTIVE`.
- Requested quantity cannot exceed listing quantity after unit conversion.
- Message is optional in DTO but React requires a non-empty message.
- Status starts `PENDING`.
- No unique constraint, duplicate check or idempotency key exists.

Android and React submit quantity/unit/message and expose loading and error states. React:

- Only exposes the form for `SELL`, `ACTIVE`, authenticated and non-owner listings.
- Prevents repeated submit with an in-flight ref.
- Maps 400/401/403/404/429 and network failures.

Potential inconsistency:

- The backend does not reject enquiries on `BUY` listings. The web UI hides enquiry for BUY listings, while Android behavior must be verified at runtime/source UI. This may be a product rule or merely a client restriction, but the backend contract does not enforce a listing-type rule.

### 3.7 My Enquiries

Web implements submitted enquiries, pagination, status, quantity/unit, date and listing navigation. It also exposes empty/error/retry states.

Android implements submitted and received enquiry lists.

Backend uses owner/buyer repository filters and paging. Sorting defaults to descending `createdAt`.

No defect was found in ownership filtering, but buyer display-name omission affects received results.

### 3.8 Received Enquiries

Backend ownership:

- Received listing is filtered to listings owned by the current user.
- Enquiry detail requires the buyer or listing owner.
- Status update requires listing ownership.
- Status transitions use pessimistic locking:
  - `PENDING -> ACCEPTED`
  - `PENDING -> REJECTED`
  - `ACCEPTED -> CLOSED`

React enforces the same UI transition actions and only shows actions when the profile owns the listing. It confirms status actions and handles refresh failure after a successful update.

Android implements received enquiry status UI. The backend status update is authoritative.

The response sets `buyerDisplayName` to `null`, so the web currently labels it unavailable. This is a verified backend contract gap, not a frontend-only formatting issue.

### 3.9 Listing lifecycle and management

Current verified lifecycle values:

- `ACTIVE`
- `SOLD`
- `INACTIVE`

New listings are `ACTIVE`.

- Owners and active admins can update status.
- My Listings includes listings of all statuses.
- Public search/detail expose only active listings.
- Enquiry creation rejects inactive, SOLD and missing listings.
- Reactivation is supported by the same status endpoint.
- Status changes preserve listing metadata and image records.
- There is no hard-delete endpoint or automated expiry.

The backend allows direct transitions between every enum value. The source itself does not define a restricted transition table. This was not interpreted as a recommendation for unrestricted transitions, but it is a potential business-policy/data-integrity risk.

### 3.10 Profile and account behaviour

Backend profile retrieval/update and contact-preference APIs exist. React and Android both reload profile after authentication. Account status and role are present in profile responses.

Profile consistency is source-compatible, but actual Firebase-to-profile and cross-device behavior requires runtime verification.

### 3.11 Authorization and data isolation

Verified in source:

- Protected APIs require Firebase authentication and active account authority.
- Listing update/status/image operations verify ownership.
- Enquiry detail requires buyer or listing owner.
- Received enquiries are filtered by listing owner.
- Enquiry status updates require listing ownership.
- Public listing/detail/search visibility is active-only.
- Public image reads are restricted for inactive listings.

No source-level listing, enquiry or image ownership bypass was identified.

The backend's enquiry and image service helpers accept USER/ADMIN but rely on Spring Security for blocked-account authority. This is an acceptable defense-in-depth arrangement as long as the filter is active and tested.

## 4. Android versus Web comparison

| Feature | Android | React Web | Backend | Consistency | Status |
|---|---|---|---|---|---|
| OTP/auth | Firebase custom-token flow | Firebase custom-token flow | OTP + custom token | Same UID/profile contract | Complete |
| Session restore | Firebase restore + profile | Firebase observer + profile | Firebase ID token | Consistent | Needs runtime verification |
| Create SELL/BUY listing | Implemented | Implemented | Implemented | Field contracts align | Complete |
| Edit listing | Implemented | Implemented | Implemented | Consistent; React uses public-detail fallback | Complete |
| Listing images | Camera/gallery/upload/remove/view | Upload/remove/view/preview | 5 x 2 MB JPEG/WebP | Strong parity | Partially implemented |
| Marketplace search | Full supported criteria | Basic paginated browse | Full criteria | Web subset only | Partially implemented |
| Listing detail | Dedicated Android detail | Dedicated React detail | Public active detail | Consistent | Complete |
| Contact Seller/enquiry | Implemented | Implemented | Implemented | Web hides BUY listings; backend does not | Partially implemented |
| My Enquiries | Implemented | Implemented | Implemented | Consistent | Complete |
| Received Enquiries | Implemented | Implemented | Implemented | Buyer name missing in both | Partially implemented |
| Status actions | UI support limited | ACTIVE/SOLD/INACTIVE actions | Direct enum PATCH | Consistent at API level | Partially implemented |
| Reactivation | Not found in Android UI | Implemented | Implemented | Web/AAPI parity differs | Partially implemented |
| Mark SOLD | No dedicated Android UI found | Implemented | Implemented | Android missing UI | Partially implemented |
| Profile | Implemented | Implemented | Implemented | Consistent | Complete |
| Hard listing delete | Not applicable; no backend delete | Not applicable | Not implemented | Contract aligned | Not applicable |
| E2E auth runtime | Not run with Firebase | Mocked Playwright | Unit/HTTP tests | Android/Web source | Needs runtime verification |

## 5. API contract audit

| Method | Endpoint | Auth | Request | Response | Android | Web |
|---|---|---|---|---|---|---|
| POST | `/api/v1/auth/send-otp` | Public | `phoneNumber` | `OtpChallenge` | Yes | Yes |
| POST | `/api/v1/auth/verify-otp` | Public | `phoneNumber`, `otp`, optional role | Custom token/profile identity | Yes | Yes |
| GET | `/api/v1/users/me` | Bearer | None | `UserProfileResponse` | Yes | Yes |
| PUT | `/api/v1/users/me` | Bearer active account | `UpdateUserProfileRequest` | User profile | Yes | Yes |
| POST | `/api/v1/listings` | Bearer active USER/ADMIN | Listing create fields | `ProduceListingResponse` | Yes | Yes |
| GET | `/api/v1/listings/my` | Bearer active account | pageable/sort | Listing page | Yes | Yes |
| GET | `/api/v1/listings` | Public | search criteria/page/sort | Listing page | Yes | Basic call |
| GET | `/api/v1/listings/{id}` | Public | UUID | Active listing detail | Yes | Yes |
| PUT | `/api/v1/listings/{id}` | Bearer owner | Listing update fields | Listing response | Yes | Yes |
| PATCH | `/api/v1/listings/{id}/status` | Bearer owner | `status` enum | Listing response | Yes | Yes |
| POST | `/api/v1/listings/{id}/images` | Bearer owner, ACTIVE listing | multipart `image` | Image metadata | Yes | Yes |
| GET | `/api/v1/listings/{id}/images` | Public/owner | listing UUID | Image metadata list | Yes | Yes |
| GET | `/api/v1/listings/{id}/images/{imageId}` | Public/owner | UUIDs | Image bytes | Yes | Yes |
| DELETE | `/api/v1/listings/{id}/images/{imageId}` | Bearer owner | UUIDs | Success/void | Yes | Yes |
| POST | `/api/v1/enquiries` | Bearer active account | listingId, quantity, unit, message | Enquiry | Yes | Yes |
| GET | `/api/v1/enquiries/my` | Bearer active account | pageable/sort | Enquiry page | Yes | Yes |
| GET | `/api/v1/enquiries/received` | Bearer active account | pageable/sort | Enquiry page | Yes | Yes |
| GET | `/api/v1/enquiries/{id}` | Bearer buyer/owner | UUID | Enquiry | Yes | Yes |
| PATCH | `/api/v1/enquiries/{id}/status` | Bearer owner | status enum | Enquiry | Yes | Yes |

### Contract observations

- Listing and enquiry APIs use `ApiResponse.data`; clients parse that envelope consistently.
- Android and Web use `/api/v1`-relative or base-URL composition consistently.
- Web public image URLs convert relative image paths against `VITE_API_BASE_URL`.
- Android validates image metadata listing IDs and relative image URL prefixes.
- Android debug port and backend default port are inconsistent.
- React marketplace does not expose all backend search criteria.
- `buyerDisplayName` is not populated in backend enquiry responses.
- Backend status transition policy and enquiry duplicate semantics are not represented by unique constraints or idempotency keys.
- No stale documentation contradicted the inspected backend except earlier capability documents that described React as lacking features now present in the worktree.

## 6. Security and authorization findings

No verified authentication bypass or cross-owner listing/enquiry/image authorization bypass was found.

Verified controls:

- Firebase filter loads the current FarmEZE user and sets `ACCOUNT_ACTIVE` for active accounts.
- Blocked accounts are denied protected operations.
- Listing owner checks protect update, status and image deletion.
- Enquiry read checks require buyer or listing owner.
- Enquiry status updates require listing owner.
- Public search/detail only return active listings.
- Inactive listing image bytes are hidden from non-owners.

Potential authorization/privacy risks:

- `buyerDisplayName` is unavailable, reducing user identification but not exposing unauthorized data.
- Profile/phone visibility depends on `sharePhoneNumberOnListings`; the backend detail response honors this source value.
- CORS production origin and Firebase authorized-domain configuration were not runtime-verified.
- Global logout/revocation is not implemented in the inspected contract.

## 7. Reliability and error handling

### HTTP behavior

- `400`: handled by clients as validation/business-rule errors.
- `401`: Android forces/loads tokens and Web performs at most one GET refresh or clears mutation sessions.
- `403`: clients distinguish account/status/authorization failures from token expiry.
- `404`: listing/enquiry unavailable states are implemented.
- `409`: listing image conflicts are mapped in Web/Android user-facing errors where needed.
- `429`: Web parses `Retry-After`; Android and Web show rate-limit messages; OTP resend is server-cooldown based.
- `500/502/503/504`: source maps most to generic customer-safe errors; infrastructure behavior still needs runtime verification.

No frontend infinite retry loop was identified. Web status/listing retries are explicit. Android may provide repository retry controls; real interruption behavior was not executed.

Listing creation and editing are vulnerable to repeated-submit duplication because the backend has no idempotency or duplicate listing protection. React has a saving state and pending listing ID, but a same-tick repeated submit should not be assumed fully protected until runtime-tested. Android should be checked for concurrent save taps and image retry behavior.

Enquiry submission has stronger Web protection through `submissionInFlight`, but the backend still permits duplicate identical requests.

Status updates use confirmations and in-flight refs in React. Android status update concurrency was not runtime-verified.

## 8. Automated test results

### React

- `npm test`: passed, 10 test files / 58 tests.
- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run build`: passed, production client and prerender build completed.
- `npm run test:e2e`: passed, 16 Playwright tests.
- Playwright uses a mock API origin and mock Firebase configuration. These tests verify client behavior only; they are not real Firebase or backend integration tests.

### Android

- `gradlew.bat testDebugUnitTest`: build successful.
- The command compiled debug unit-test sources and ran available unit tests.
- No Android instrumentation tests were identified as safely runnable; no device/emulator run was performed.

### Backend

- Malformed first Maven invocation failed with `Unknown lifecycle phase ".profiles.active=test"`; no tests ran in that attempt.
- Corrected `mvnw.cmd test "-Dspring.profiles.active=test"`: `BUILD SUCCESS`.
- 174 tests run, 0 failures, 0 errors, 2 skipped.
- Tests used H2 `create-drop` test configuration.
- Listing, image, authentication, security and service tests passed.
- Existing H2/local persistent database records were not modified.

### Not run

- Real OTP/SMS delivery.
- Real Firebase account registration and login.
- Real backend/API browser journey.
- Real Android device journey.
- Real listing/enquiry creation.
- Real image upload against local filesystem.
- Instrumented concurrent user authorization tests.
- Network interruption tests.

## 9. Runtime verification gaps

Required verification:

1. Real Firebase OTP and custom-token sign-in for Android and Web.
2. Session restore and refresh for both clients.
3. Blocked-account behavior for both USER and ADMIN identities.
4. Android debug API reachability on emulator and device.
5. Production CORS and Firebase authorized-domain configuration.
6. Real listing create/edit/status using both clients and both listing types.
7. Real JPEG/WebP upload, retry and partial-failure behavior.
8. Multi-user ownership testing for listing edit/status/images.
9. Multi-user enquiry submission/detail/status testing.
10. Concurrent repeated submits and concurrent status updates.
11. Network loss during listing save, image upload and enquiry submit.
12. Browser direct-entry refresh for dynamic routes.
13. Public browsing while Firebase is signed out.
14. Production image storage durability and caching behavior.

## 10. Findings and severity

### FND-001 - P1 - Android debug API port mismatch

- **Affected project:** Android; backend integration.
- **Affected feature:** Local authentication and marketplace API.
- **Description:** Android debug build uses `127.0.0.1:19000`, while backend default `server.port` is `9000`.
- **Evidence:** `app/build.gradle.kts` API base field and `src/main/resources/application.properties:61`.
- **Customer impact:** Android debug builds and emulator/device local testing cannot reach the backend unless a non-default server is intentionally running on 19000.
- **Remediation:** Align the debug API base with the backend local port or use the emulator host mapping explicitly for Android.
- **Required work:** Android and local integration configuration.
- **Status:** Verified source defect.

### FND-002 - P2 - Enquiry duplicate submissions lack server-side prevention

- **Affected project:** Backend, Android, Web.
- **Affected feature:** Enquiry creation.
- **Description:** No unique constraint, duplicate lookup or idempotency key exists.
- **Evidence:** `CreateEnquiryRequest`, `ProduceEnquiry` and `ProduceEnquiryRepository`; `createEnquiry` unconditionally saves a new enquiry.
- **Customer impact:** Retries or repeated submissions can create duplicate requests.
- **Remediation:** Add product-defined duplicate rules or an idempotency key and enforce it atomically.
- **Required work:** Backend contract fix; clients may improve UX but cannot provide sufficient protection.
- **Status:** Verified capability gap.

### FND-003 - P2 - Listing submission lacks server-side idempotency

- **Affected project:** Backend, Android, Web.
- **Affected feature:** Listing creation.
- **Description:** A repeated POST can create two listings unless a client-side guard is reliable.
- **Evidence:** `POST /api/v1/listings` saves directly in `ProduceListingService.createListing`; no idempotency field or duplicate lookup.
- **Customer impact:** Rapid double-click, retry or navigation replay can create duplicate marketplace listings.
- **Remediation:** Add an idempotency key or duplicate-submission policy plus client in-flight protection.
- **Required work:** Backend and client save workflows.
- **Status:** Potential/verified source risk.

### FND-004 - P2 - Buyer display name is always null in enquiry responses

- **Affected project:** Backend, Android, Web.
- **Affected feature:** Received enquiries.
- **Description:** `ProduceEnquiryService.toResponse` passes `null` as `buyerDisplayName`.
- **Evidence:** `ProduceEnquiryService.java:125-180`; Web has fallback “Buyer details unavailable”.
- **Customer impact:** Listing owners cannot identify buyers from received enquiry responses; Android/Web rely on IDs or unavailable labels.
- **Remediation:** Populate an appropriate privacy-safe buyer display name or explicitly define and document why it is omitted.
- **Required work:** Backend DTO/population; Android and Web optionally improve label rendering.
- **Status:** Verified defect/contract deficiency.

### FND-005 - P2 - React browse search is less complete than Android

- **Affected project:** React, Android.
- **Affected feature:** Marketplace browsing.
- **Description:** React exposes basic pagination only; Android sends keyword and all supported backend filters/sorts.
- **Evidence:** `app/routes/marketplace.tsx`, `MarketplaceApiService.kt`, backend `ProduceListingSearchCriteria`.
- **Customer impact:** Web users cannot perform searches or filters offered to Android users.
- **Remediation:** Add a typed React search/filter/sort UI and map it to existing backend criteria.
- **Required work:** Web only.
- **Status:** Verified consistency gap.

### FND-006 - P2 - Backend does not restrict enquiries by listing type

- **Affected project:** Backend, Android, Web.
- **Affected feature:** Enquiries/Contact Seller.
- **Description:** `createEnquiry` permits any active listing except the owner's listing and does not inspect `listingType`. Web hides enquiries for BUY listings.
- **Evidence:** `ProduceEnquiryService.createEnquiry`; Web `canEnquire` in `listing-detail.tsx`.
- **Customer impact:** Behavior differs from Web if Android presents enquiry controls for BUY listings; backend/API consumers may violate product meaning.
- **Remediation:** Confirm product policy; either enforce SELL-only enquiry creation or explicitly support enquiry creation for BUY listings and update both clients.
- **Required work:** Product decision and backend; Android/Web consistency.
- **Status:** Potential inconsistency, not assumed defect.

### FND-007 - P2 - Listing status has no restricted transition policy

- **Affected project:** Backend.
- **Affected feature:** Listing lifecycle.
- **Description:** The status endpoint changes directly between `ACTIVE`, `SOLD` and `INACTIVE` with no transition table.
- **Evidence:** `ProduceListingService.changeStatus`, `ProduceListing.changeStatus`.
- **Customer impact:** A future UI or API caller could perform transitions outside product policy, but no current unauthorized access or ownership bypass was found.
- **Remediation:** If the product requires lifecycle rules, add and test a transition policy; if direct enum changes are intentional, document that contract explicitly.
- **Required work:** Backend and potentially client UX.
- **Status:** Verified current behavior; policy risk.

### FND-008 - P2 - Concurrent image upload count protection not database-atomic

- **Affected project:** Backend.
- **Affected feature:** Listing image management.
- **Description:** Count and max-display-order checks occur without an obvious database uniqueness/row lock around the complete upload operation.
- **Evidence:** `ProduceListingImageService.upload` and image repository.
- **Customer impact:** Concurrent duplicate requests may exceed the five-image limit or share display-order state.
- **Remediation:** Add transactional/locking or database-level constraints and test simultaneous uploads.
- **Required work:** Backend; runtime test only for clients.
- **Status:** Potential risk; concurrency unit tests exist but real database concurrency is unverified.

### FND-009 - P2 - Partial image operations are non-atomic

- **Affected project:** Android, Web.
- **Affected feature:** Create/edit image management.
- **Description:** Listing text can succeed while image deletes/uploads fail independently.
- **Evidence:** React save routines collect image errors and return partial success; Android repository also reports per-image failures.
- **Customer impact:** Users can see listing saved but images missing or stale; retry behavior depends on client state.
- **Remediation:** Present clear resumable operations and preserve a retryable image queue; optionally provide a backend batch operation.
- **Required work:** Android/Web UX and optional backend contract.
- **Status:** Verified behavior; recoverable reliability gap.

### FND-010 - P2 - Production CORS/Firebase runtime configuration unverified

- **Affected project:** Backend infrastructure, Web.
- **Affected feature:** Authentication and API integration.
- **Description:** Source supports exact CORS origins, but deployed `FARMEZE_CORS_ALLOWED_ORIGINS` and Firebase authorized domains were not inspected.
- **Evidence:** `SecurityConfig.corsConfigurationSource`; Web `.env.example`.
- **Customer impact:** Production browser authentication/API calls may fail despite passing build and mocked tests.
- **Remediation:** Verify production origin allowlist and Firebase project/domain configuration before pilot.
- **Required work:** Infrastructure and deployment configuration.
- **Status:** Unverified runtime risk.

### FND-011 - P3 - React can display fallback text instead of buyer identity

- **Affected project:** React, Android.
- **Affected feature:** Enquiry cards/detail.
- **Description:** Clients label buyer details unavailable because backend responses omit them.
- **Evidence:** `enquiries.tsx`, `enquiry-detail.tsx`, backend enquiry DTO mapping.
- **Customer impact:** Usability degradation for received-enquiry owners.
- **Remediation:** Add privacy-reviewed buyer display information in backend response.
- **Required work:** Backend, then client labels.
- **Status:** Verified UX consequence of FND-004.

## 11. Recommended implementation roadmap

### Security and data-integrity fixes

1. Confirm that `ACCOUNT_ACTIVE` and role authorities are deployed consistently.
2. Add server-side duplicate/idempotency protection for enquiries and listing creation.
3. Decide and implement the listing status transition policy if product lifecycle rules are required.
4. Add buyer display-name policy and privacy-safe enquiry response fields.

### Backend contract fixes

1. Add enquiry duplicate prevention or idempotency.
2. Decide/implement BUY versus SELL enquiry rules.
3. Add database-atomic image count/display-order protection.
4. Confirm production CORS/Firebase configuration.
5. Improve status transition validation only after product policy is confirmed.

### Android fixes

1. Align or externalize debug API base URL.
2. Verify reactivation/SOLD UI and BUY-listing enquiry behavior.
3. Improve listing save and image retry concurrency safeguards.
4. Run real-device authentication and image/enquiry flows.

### Web fixes

1. Add search/filter/sort controls for feature parity.
2. Complete a resumable partial-image upload UX.
3. Add a confirmed double-submit guard and preserve pending operation state.
4. Display privacy-safe buyer identity once backend supplies it.

### Integration and runtime testing

1. Create isolated test Firebase accounts and test backend.
2. Test Android, Web and backend under two different users.
3. Test real OTP, refresh, logout, blocked accounts and cross-device sessions.
4. Test image upload limits and partial failures.
5. Test network loss and repeated submissions.
6. Validate production CORS and image host behavior.

### UX improvements

1. Consistent Android/Web search controls and sorting.
2. Clear partial-save/retry messaging.
3. Better buyer labels and inactive/SOLD listing messaging.
4. Consistent date, quantity and price formatting.

## 12. Production readiness assessment

**Assessment: Not ready for production pilot.**

Evidence:

- Automated backend, Web unit/E2E and Android debug compilation checks pass.
- Real authentication and Firebase ID-token integration are unverified.
- Real multi-user ownership and cross-device authorization are unverified.
- Android debug port conflicts with backend default.
- Duplicate listing/enquiry submissions are not server-authoritative.
- Buyer identity and listing-type rules leave marketplace information/experience inconsistencies.
- Production CORS and Firebase configuration remain deployment gaps.

The system is suitable for **further controlled testing**. It may enter a controlled pilot only after the P1 Android local configuration issue, real authentication, real ownership/enquiry tests and production CORS/runtime checks are resolved.
