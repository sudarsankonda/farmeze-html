# Marketplace Capability Audit

## 1. Executive Summary

FarmEZE has a substantial, partially cross-platform marketplace implementation. The Spring Boot backend provides public listing discovery/detail APIs, authenticated listing create/update/status operations, local filesystem image storage, and buyer-seller enquiry APIs. Android has the most complete marketplace experience, including creation/editing, camera/gallery image selection and preview, listing detail, image galleries, in-app enquiries, my listings, status deactivation, and enquiry lists. The React website has create, browse, edit, and my-listings flows backed by the API, but it has no listing-detail route, search/filter controls, image upload/display integration, status controls, delete/deactivation controls, or enquiry/contact integration.

The backend is more complete than the website and closer to Android feature parity than the website. The clearest current gaps are:

- No real listing deletion endpoint; Android and the backend implement deactivation as an `INACTIVE` status rather than deletion.
- No React listing-detail page or React enquiry/contact-seller flow.
- No React image upload/display functions.
- No marketplace category endpoint or constrained category model; category is a free-text optional field.
- No expiry date or automated expiry/sold-fulfilment workflow.
- Listing status transitions are not constrained; ownership is checked, but any enum status can be assigned.
- Public listings do not expose coordinates or seller identity in list responses, but detail responses expose a privacy-controlled seller phone number.
- Enquiry responses omit the buyer display name and return no abuse/rate-limit or spam-prevention controls.
- The Android app uses a phone dial intent and backend enquiries, but React exposes no contact action.

## 2. Existing Marketplace Architecture

### Backend

- REST controller: `ProduceListingController` at `/api/v1/listings`.
- Image controller: `ProduceListingImageController` at `/api/v1/listings/{listingId}/images`.
- Enquiry controller: `ProduceEnquiryController` at `/api/v1/enquiries`.
- JPA entities and repositories under `producelisting` and `produceenquiry`.
- Listing search is implemented with JPA Specifications and PostgreSQL-oriented distance expressions.
- Listing image bytes are stored on the local filesystem configured by `farmeze.upload.dir`; PostgreSQL stores image metadata and storage paths.
- Firebase bearer authentication is enforced through `FirebaseAuthenticationFilter` and Spring Security.

### Android

- Marketplace UI: `MarketplaceScreens.kt`.
- API DTOs and parsing: `MarketplaceDtos.kt`, `MarketplaceApiService.kt`.
- Repository logic: `MarketplaceRepository.kt`.
- ViewModel orchestration: `MarketplaceViewModel.kt`.
- Enquiry UI/API: `EnquiryScreens.kt`, `EnquiryApiService.kt`, `EnquiryDtos.kt`, `EnquiryViewModel.kt`.
- Navigation and route integration: `MainActivity.kt`.
- `ProductDetail` is a dedicated Android detail destination.

### Customer website

- Browse page: `app/routes/marketplace.tsx`.
- My listings and edit UI: `app/routes/my-listings.tsx`.
- Create page: `app/routes/listing-form.tsx`.
- Shared form: `app/components/marketplace/ListingForm.tsx`.
- API integration: `app/lib/auth/api.ts`.
- Routes: `app/routes.ts`.
- Existing route set has browse, create, and my-listings pages, but no `/marketplace/:id` or listing-detail route.

## 3. Listing Creation Capabilities

### Supported fields

The backend create DTO supports:

- `listingType`: `SELL` or `BUY`, default `SELL`.
- `cropName`: required, 1-100 characters.
- `variety`: optional, 100 characters maximum.
- `quantity`: required, positive; up to 9 integer digits and 3 fractional digits.
- `unit`: required enum `KG`, `QUINTAL`, or `TONNE`.
- `expectedPrice`: required for `SELL`, optional for `BUY`; positive; 10 integer digits and 2 fractional digits.
- `priceUnit`: required with `SELL` price and optional/paired for `BUY`.
- `harvestDate`: required `LocalDate`.
- `district`: required, 1-100 characters.
- `description`: optional, 2,000 characters maximum.
- `category`: optional free text, 100 characters maximum.
- `state`: optional, 100 characters maximum.
- `latitude` and `longitude`: optional but must be supplied together and in valid ranges.

Android and React expose crop name, category, variety, quantity/unit, price/price unit, harvest date, district/state, description, and coordinates in the creation/edit model. The React form does not expose coordinate inputs directly and retains existing coordinates during edit. Android provides location fields and supports shared-location behavior. Android limits listing images to five and prepares JPEG/WebP content under 2 MB.

React has browser-required validation plus backend constraints, but does not implement a separate category picker. It only submits an optional free-text category.

### Listing category model

Verified: categories are not a controlled enum. Android maps its domain category field to `ListingCategory.CROPS` as a UI-level placeholder and posts no category field in some request mappings. The backend stores optional category text. No category list/seeder or category API was found for produce listings.

## 4. Image Upload and Storage Assessment

### Verified implementation

- Upload API: authenticated `POST /api/v1/listings/{listingId}/images`.
- List API: public `GET /api/v1/listings/{listingId}/images`.
- Retrieve API: public `GET /api/v1/listings/{listingId}/images/{imageId}`.
- Delete API: authenticated `DELETE /api/v1/listings/{listingId}/images/{imageId}`.
- PostgreSQL entity: `ProduceListingImage`.
- Stored fields: `id`, listing foreign key, storage path, original filename, content type, file size, display order, status, and created timestamp.
- Storage implementation: local filesystem `LocalFileStorageService`.
- Storage keys: `listings/{listingId}/{imageId}.{jpg|webp}`.
- Default root: `/data/farmeze/uploads`, configurable with `farmeze.upload.dir`.
- Maximum count: five images per listing.
- Maximum size: 2 MB for listing images.
- Allowed formats: JPEG and WebP listing images. PNG is not allowed for produce listings by the listing validator, although it is allowed for scheme images by a shared validator.
- Pixel limit: 20 megapixels.
- The image response contains `imageId`, `listingId`, `displayOrder`, `contentType`, `fileSize`, `createdAt`, and a relative API `imageUrl`.

### Authorization

Image upload requires an authenticated `USER` or `ADMIN`; the owner must own the listing and it must be `ACTIVE`. Listing and image reads enforce visibility: active listings are public, while inactive listings are only visible to their owner. Image deletion requires ownership. The public image bytes endpoint does not expose inactive listings to unrelated users.

### Replace/remove/cleanup

Android can remove selected images and delete existing images while editing. The backend supports per-image deletion but no reorder or replace operation. An Android edit save compares existing image URIs, deletes removed server images, then uploads new images. Failed deletes/uploads are reported and can be retried by Android.

Rollback cleanup attempts remove newly stored files if the database transaction fails or no transaction is active. Image metadata status can be `ACTIVE` or `DELETE_PENDING`, and cleanup/deletion services exist.

### Android

Android has gallery/camera selection, previews, first-image/main-image behavior, an image viewer, removal controls, JPEG/WebP preparation, 1920-pixel edge reduction, retryable upload failures, and authenticated/public image loading. It has image validation in the UI and revalidation in the backend.

### React

Not implemented. No React image upload API function, multipart request, image metadata API call, image display, image preview, or image remove/replace flow was found.

## 5. Listing Details Assessment

### Backend detail API

`GET /api/v1/listings/{id}` is public and returns `ListingDetailResponse`:

- Listing ID, listing type, crop name, optional category and variety.
- Quantity and unit.
- Expected price and price unit.
- Harvest date.
- District, state, description, status.
- Created/updated timestamps.
- Seller summary: seller ID, name, business name, public profile photo URL, optional phone number, and location.
- Coordinates are not present in `ListingDetailResponse`; it only has listing location text/state.

Seller phone number is included only when `sharePhoneNumberOnListings` is true. Listing detail is restricted to a listing whose status is `ACTIVE` and whose seller status is `ACTIVE`.

Images are not embedded in the listing-detail DTO. Clients must call the separate public image list/content APIs.

### Android

Android has a dedicated `ProductDetail` navigation destination and detail UI. It loads the detail DTO and image metadata, displays an image gallery, seller information, and optional dial action, and provides enquiry/response controls for authenticated users.

### React

The website does not have a listing-detail route or detail component. It does call `getListingDetail()` for the My Listings edit flow and receives seller data, but browse cards are not clickable detail links and public detail UI is absent.

### Inactive/deleted handling

Inactive and SOLD listings are not returned by public detail/search APIs. Android handles 404 detail responses as unavailable. React has no dedicated detail 404 state. No hard-deletion API exists; listing removal is represented as status change.

## 6. Contact Seller Assessment

### Implemented enquiry system

The backend has:

- `POST /api/v1/enquiries`
- `GET /api/v1/enquiries/my`
- `GET /api/v1/enquiries/received`
- `GET /api/v1/enquiries/{id}`
- `PATCH /api/v1/enquiries/{id}/status`

An enquiry stores listing, buyer, requested quantity/unit, optional message, status, and timestamps. The backend prevents users from enquiring on their own listing and validates that requested quantity does not exceed listing quantity in kilograms. Enquiry status transitions are:

- `PENDING -> ACCEPTED`
- `PENDING -> REJECTED`
- `ACCEPTED -> CLOSED`

### Android

Android has full enquiry submission UI and enquiry list/detail UI for submitted and received enquiries. It can submit quantity/unit/message and update received enquiry status. The detail UI displays seller phone number when returned and opens Android dialer; no WhatsApp deep-link integration was found.

### React

Not implemented. No enquiry API functions or UI were found. The React marketplace and listing cards contain no contact seller, enquiry, dial, or WhatsApp controls.

### Privacy and abuse prevention

Seller phone display is opt-in in `share_phone_number_onListings`, with a default false migration. Enquiry viewing is limited to the buyer or listing owner. Enquiry creation is for active listings and blocks self-enquiry. No rate limiting, enquiry duplicate prevention, reporting/blocking, CAPTCHA, abuse scoring, or messaging thread model was found. The enquiry response currently sets `buyerDisplayName` to null rather than supplying a buyer name.

There is no in-app free-text chat; enquiries are structured request records with status, not a persistent messaging conversation.

## 7. Listing Management Assessment

| Operation | Android | Backend | Customer website |
|---|---|---|---|
| View my listings | Fully implemented with pagination and image loading | Fully implemented `GET /api/v1/listings/my` | Fully implemented in account/my-listings and dashboard |
| Create listing | Fully implemented | Fully implemented | Fully implemented |
| Edit listing | Fully implemented, including image replacement/removal | Fully implemented `PUT /api/v1/listings/{id}` | Partially implemented; edit active listings only, no image controls |
| Delete listing | Not hard-delete; UI calls `INACTIVE` | No DELETE endpoint | Not implemented |
| Activate/deactivate | Deactivate implemented; reactivation UI not found | Status patch supports any enum status | Not implemented |
| Mark SOLD | No dedicated UI found; backend status allows SOLD | Status patch allows SOLD as an enum | Not implemented |
| Expired listing | Not implemented | No expiry column or expiry job | Not implemented |
| Ownership validation | Relies on backend | Verified for update/status/image operations | Relies on backend |
| Admin moderation | No customer moderation UI found | No listing moderation endpoint found | No moderation UI |

The Android UI deactivates an active listing by sending `INACTIVE`. It does not expose reactivation, sold, or delete. The React website disables edit for non-active listings and explicitly states backend deletion is unavailable.

Listing status enum: `ACTIVE`, `SOLD`, `INACTIVE`. The status patch has no transition validation and there is no pre-delete/archive lifecycle.

## 8. Marketplace Search and Discovery

### Backend capabilities

The public search endpoint supports:

- `keyword`
- `cropName`
- `variety`
- `district`
- `state`
- `minPrice`, `maxPrice`, `priceUnit`
- `minQuantity`, `maxQuantity`, `quantityUnit`
- `harvestFrom`, `harvestTo`
- `listingType` (`SELL` or `BUY`)
- `latitude`, `longitude`
- `page`, `size`
- `sortBy`
- `sortDirection`
- legacy `sort`

Only `ACTIVE` listings are searched. Sorting supports `createdAt`, `expectedPrice`, `quantity`, `harvestDate`, and distance. Distance sorting requires coordinates and uses PostgreSQL SQL functions. Page size is validated from 1 to 100; default size is 20. Negative page numbers and invalid ranges are rejected.

Indexes cover status/created date, district, price/unit/price, quantity/unit, harvest date, and listing coordinates. However, keyword/category/free-text and distance queries may require broad or database-specific expressions; no full-text-search index or geospatial extension-specific index was found.

### Client handling

Android fully sends keyword, listing-type, geographic, price, quantity, date, and other filters to the backend and paginates with load-more behavior.

React calls only the paginated public list endpoint with sort fields. It has no category/location/price/quantity/date/distance controls and no keyword state beyond static browse copy.

Empty/error states exist on Android and React. React marketplace cards show basic listing metadata; Android list/detail cards support richer metadata and images.

## 9. Backend API Inventory

All responses use the project `ApiResponse` wrapper for JSON APIs. The following methods are verified from source:

### Listing APIs

| Method | Endpoint | Purpose | Authentication | Request | Response |
|---|---|---|---|---|---|
| POST | `/api/v1/listings` | Create a SELL or BUY listing | Firebase bearer; active `USER` or `ADMIN` | `CreateProduceListingRequest` | `ProduceListingResponse` in `ApiResponse` |
| GET | `/api/v1/listings/my` | List current user's listings | Firebase bearer; `ACCOUNT_ACTIVE` | `page`, `size`, and Spring pageable/sort parameters | `Page<ProduceListingResponse>` |
| GET | `/api/v1/listings/{id}` | Get public active listing detail | Public | UUID path ID | `ListingDetailResponse` |
| PUT | `/api/v1/listings/{id}` | Replace listing details | Firebase bearer; owner; active `USER` or `ADMIN` | `UpdateProduceListingRequest` | `ProduceListingResponse` |
| PATCH | `/api/v1/listings/{id}/status` | Change listing status | Firebase bearer; owner; active `USER` or `ADMIN` | `ChangeProduceListingStatusRequest` with enum `status` | `ProduceListingResponse` |
| GET | `/api/v1/listings` | Search active listings | Public | `ProduceListingSearchCriteria` query parameters | `Page<ProduceListingResponse>` |
| DELETE | `/api/v1/listings/{id}` | Hard delete listing | **Not implemented** | N/A | N/A |

Source: `producelisting/controller/ProduceListingController.java`.

### Listing image APIs

| Method | Endpoint | Purpose | Authentication | Request | Response |
|---|---|---|---|---|---|
| POST | `/api/v1/listings/{listingId}/images` | Upload one image | Firebase bearer; active listing owner | `multipart/form-data`, field `image` | `ProduceListingImageResponse` |
| GET | `/api/v1/listings/{listingId}/images` | List active listing image metadata | Public for active listings; owner can view inactive | UUID listing ID | `List<ProduceListingImageResponse>` |
| GET | `/api/v1/listings/{listingId}/images/{imageId}` | Retrieve image bytes | Public for active listing; owner for inactive | UUID listing and image IDs | `byte[]` with image `Content-Type` |
| DELETE | `/api/v1/listings/{listingId}/images/{imageId}` | Delete image | Firebase bearer; owner | UUID listing and image IDs | Void success response |

Source: `producelisting/controller/ProduceListingImageController.java`.

### Enquiry APIs

| Method | Endpoint | Purpose | Authentication | Request | Response |
|---|---|---|---|---|---|
| POST | `/api/v1/enquiries` | Create enquiry/contact request | Firebase bearer; active `USER` or `ADMIN` | `CreateEnquiryRequest` | `ProduceEnquiryResponse` |
| GET | `/api/v1/enquiries/my` | List submitted enquiries | Firebase bearer | Pageable/sort parameters | `Page<ProduceEnquiryResponse>` |
| GET | `/api/v1/enquiries/received` | List enquiries received for owned listings | Firebase bearer | Pageable/sort parameters | `Page<ProduceEnquiryResponse>` |
| GET | `/api/v1/enquiries/{id}` | Get enquiry | Firebase bearer; buyer or listing owner | UUID enquiry ID | `ProduceEnquiryResponse` |
| PATCH | `/api/v1/enquiries/{id}/status` | Update enquiry status | Firebase bearer; listing owner | `UpdateEnquiryStatusRequest` | `ProduceEnquiryResponse` |

Source: `produceenquiry/controller/ProduceEnquiryController.java`.

### Contact preference APIs

| Method | Endpoint | Purpose | Authentication | Request | Response |
|---|---|---|---|---|---|
| GET | `/api/v1/users/me/contact-preferences` | Get phone-sharing preference | Firebase bearer | None | `ContactPreferencesResponse` |
| PUT | `/api/v1/users/me/contact-preferences` | Update phone-sharing preference | Firebase bearer | `UpdateContactPreferencesRequest` | `ContactPreferencesResponse` |

Source: `user/controller/UserController.java`.

## 10. Database Model Assessment

### `produce_listings`

Verified JPA fields:

- `id`
- `farmer_id`
- `listing_type`
- `crop_name`
- `category`
- `variety`
- `quantity`
- `unit`
- `expected_price`
- `price_unit`
- `harvest_date`
- `district`
- `state`
- `latitude`
- `longitude`
- `description`
- `status`
- `created_at`
- `updated_at`

Relationship: many listings belong to one `users` record (`farmer_id`).

### Listing status model

The enum is `ACTIVE`, `SOLD`, `INACTIVE`. Creation always starts `ACTIVE`. Public search/detail only includes `ACTIVE`. No `DRAFT`, `PENDING_APPROVAL`, `REJECTED`, `EXPIRED`, or fulfilled timestamp is modeled.

### User/seller relationship

`ProduceListing.farmer` is a required lazy `User` relationship. Seller detail returns ID, name, business name, profile photo, privacy-controlled phone, and profile-derived location.

The `users` table has `share_phone_number_on_listings`, default false. Phone numbers are exposed in public detail only when explicitly enabled.

### `produce_listing_images`

- `id`
- `listing_id`
- `storage_path`
- `original_filename`
- `content_type`
- `file_size`
- `display_order`
- `status`
- `created_at`

The status enum is `ACTIVE` or `DELETE_PENDING`. PostgreSQL stores storage references, but actual bytes are outside PostgreSQL.

### `produce_enquiries`

- `id`
- `listing_id`
- `buyer_id`
- `requested_quantity`
- `unit`
- `message`
- `status`
- `created_at`
- `updated_at`

Relationship: many enquiries belong to one listing and one buyer. There is no separate chat/message table or thread table.

### Database limitations

- No category reference table or category constraints.
- No listing expiration timestamp or sold/fulfilled timestamp.
- No approval/moderation status or moderation audit table for produce listings.
- No listing deletion audit or soft-delete timestamp; hard-delete not implemented.
- No per-user abuse/report/block table.
- No enquiry-rate-limit or duplicate-prevention constraints.
- No image alt text, primary-image flag, caption, or multi-image sort transaction model beyond display order.
- No public seller contact table or one-time reveal model; it uses the user phone preference.
- No listing view counter or enquiry count in the listing entity.

Migration evidence inspected includes location columns, listing type/category/contact preference, but no SQL migration was found for the base image/enquiry tables or confirmed via migration files. This audit therefore distinguishes JPA/entity evidence from migration-file evidence.

## 11. Android vs Backend vs Website Comparison

| Capability | Android | Backend | Customer website |
|---|---|---|---|
| Create listing | Fully implemented | Fully implemented | Fully implemented |
| Edit listing | Fully implemented | Fully implemented | Partially implemented: active listing edit, no images |
| Delete listing | Deactivate/status change only; not hard-delete | Status change only; no DELETE API | Not implemented |
| Upload images | Fully implemented | Fully implemented | Not implemented |
| View listing details | Fully implemented | Fully implemented public detail API | Not implemented |
| Contact seller | Partially implemented: dial and enquiries; no chat/WhatsApp | Fully implemented enquiry API; phone privacy preference | Not implemented |
| Search/filter | Partially/mostly implemented backend filters plus Android UI/listing type/search; broader filters exist in API but UI coverage is incomplete | Fully implemented search/filter for the documented criteria | UI only basic paginated browse; no search/filter controls |
| My listings | Fully implemented | Fully implemented | Fully implemented |

### Cross-platform detail

- Android has a dedicated detail and edit flow.
- React has edit from My Listings but no public detail route.
- Backend has the public detail DTO and separate image APIs.

## 12. Security and Authorization Findings

### Account roles/status

Spring Security permits public listing search/detail and public image reads. Mutating listing operations require Firebase authentication and `ACCOUNT_ACTIVE`. The listing service additionally accepts only active `USER` or `ADMIN` accounts. BLOCKED users do not pass listing mutation rules.

The `GET /api/v1/listings/my` route specifically requires `ACCOUNT_ACTIVE`.

### Listing ownership

Create assigns the authenticated principal as owner. Update and status operations call `findOwnedListing` and reject mismatches. Image upload/delete and image upload locking require owner identity.

### Image authorization

JPEG/WebP content and file sizes are validated. Storage keys are restricted to the expected local root and traversal/symlink protections are implemented. Upload and delete require active owner identity. Public image retrieval requires active listing visibility.

### Seller privacy

Public detail hides seller mobile unless the user opted in. Android and backend both read this setting. Seller names/business/profile/location can still be returned.

### Validation

Listing fields use Jakarta validation, custom positive price, coordinate, and search range checks. Enquiries validate quantity and active listing. Status is enum-bound in JSON; listing status transitions themselves are not semantically constrained.

### Missing controls

- No listing/admin moderation permission workflow found.
- No phone reveal logging or audit trail.
- No enquiry rate limits or abuse prevention.
- No report/block endpoint.
- No spam, fraud, or duplicate listing checks.
- No hard-delete authorization or audit because delete is absent.

## 13. Missing Capabilities and Technical Gaps

1. React listing-detail page and public card navigation.
2. React image upload, metadata retrieval, display, remove, and replace flows.
3. React contact/enquiry flow.
4. Hard listing deletion and defined delete/archive semantics.
5. React activation/deactivation and sold status controls.
6. Android reactivation and sold controls.
7. Listing expiration date and automated expiry behavior.
8. Admin listing moderation/approval/rejection APIs and audit history.
9. Category API/table and category filter.
10. Complete React search/filter/sort UI for backend-supported criteria.
11. Nearby/listing coordinate UX on React.
12. Complete public listing image embedding or GraphQL-style detail aggregate response.
13. Enquiry abuse prevention and buyer display name.
14. True in-app messaging/real-time chat/WhatsApp integration.
15. Database constraints for status transitions and ownership beyond service checks.
16. Full-text search and geospatial indexing optimization for broader scale.
17. Listing view metrics, enquiry count, sold fulfillment evidence, and featured/promoted listing model.

## 14. Recommended Implementation Sequence

### 1. Normalize listing status and deletion backend

Before new clients, establish and document a clear lifecycle:

- `ACTIVE`, `INACTIVE`, `SOLD`, and optionally `EXPIRED`.
- Backend transition validation.
- Ownership and admin moderation authorization.
- Soft delete/withdrawal semantics or a real delete endpoint.
- Optional `expiresAt`, `soldAt`, and moderation timestamps.

This is the foundational dependency for Android and React management parity.

### 2. Add listing images to React

Use the existing backend image APIs rather than introducing another storage design:

- Multipart upload client.
- Image metadata/list and image byte display.
- Remove/replace controls.
- MIME/size validation aligned with backend.
- Loading, error, retry, and partial-failure states.

Android image implementation can serve as the behavior reference.

### 3. Add listing detail pages

Implement React detail route and API view first; Android detail already exists.

Add images to the detail view and preserve privacy-controlled seller phone behavior. Avoid embedding phone numbers in public browse/search responses.

### 4. Add contact seller/enquiry UI

Implement React enquiry submission and recipient/sent views using existing enquiry APIs. Add seller phone-call UI only when the backend detail returns a phone. Add reporting/rate limiting and duplicate/spam prevention before expanding acquisition.

Android can continue to be the reference for enquiry UX but should gain abuse controls and a clear status workflow.

### 5. Expand search/filter UI

After detail and status foundations, add React keyword, listing type, category, location, price, quantity, harvest date, sorting, and pagination controls backed by existing search criteria. Improve backend indexes/full-text/geospatial support based on measured query plans.

### 6. Admin moderation

After core status lifecycle is stable, add listing moderation and audit APIs/portal behavior.

## 15. Dependencies and Risks

- **Database/migration risk:** JPA entity fields and local SQL documentation indicate newer columns, but base image/enquiry migrations and some column migration coverage should be reconciled before deploying Task 6B.
- **Local storage risk:** listing images are on the backend filesystem. Horizontal scaling, container restarts, backups, or moving hosting require shared/object storage or a migration.
- **PostgreSQL/distance risk:** distance sorting uses PostgreSQL functions such as `radians`, `cos`, `sin`, `greatest`, `least`, `asin`, and `sqrt`; verification and an index strategy are needed for production scale.
- **Status risk:** no transition validation or expiry model can allow inconsistent states.
- **Privacy risk:** detail APIs must keep the phone opt-in and avoid accidental exposure in logs/search/results.
- **Cross-platform risk:** React image and detail gaps should not be fixed by duplicating storage or API contracts.
- **Auth risk:** both Firebase bearer and active account status must remain enforced across any new endpoints.
- **Validation risk:** Android, React, and backend validation should stay aligned for unit types, BUY/SELL price rules, coordinates, and image limits.
- **Enquiry risk:** without limits or reporting, the enquiry endpoint can become a spam or harassment vector.
- **Search risk:** category is currently free text, which makes category facets unreliable until a controlled category model exists.

## Source Files Inspected

### Backend

- `src/main/java/in/farmeze/api/SecurityConfig.java`
- `src/main/java/in/farmeze/api/producelisting/controller/ProduceListingController.java`
- `src/main/java/in/farmeze/api/producelisting/controller/ProduceListingImageController.java`
- `src/main/java/in/farmeze/api/producelisting/dto/CreateProduceListingRequest.java`
- `src/main/java/in/farmeze/api/producelisting/dto/UpdateProduceListingRequest.java`
- `src/main/java/in/farmeze/api/producelisting/dto/ChangeProduceListingStatusRequest.java`
- `src/main/java/in/farmeze/api/producelisting/dto/ProduceListingResponse.java`
- `src/main/java/in/farmeze/api/producelisting/dto/ListingDetailResponse.java`
- `src/main/java/in/farmeze/api/producelisting/dto/SellerSummaryResponse.java`
- `src/main/java/in/farmeze/api/producelisting/dto/ProduceListingSearchCriteria.java`
- `src/main/java/in/farmeze/api/producelisting/dto/ProduceListingImageResponse.java`
- `src/main/java/in/farmeze/api/producelisting/entity/ProduceListing.java`
- `src/main/java/in/farmeze/api/producelisting/entity/ProduceListingStatus.java`
- `src/main/java/in/farmeze/api/producelisting/entity/ListingType.java`
- `src/main/java/in/farmeze/api/producelisting/entity/ProduceUnit.java`
- `src/main/java/in/farmeze/api/producelisting/entity/ProduceListingImage.java`
- `src/main/java/in/farmeze/api/producelisting/entity/ProduceListingImageStatus.java`
- `src/main/java/in/farmeze/api/producelisting/repository/ProduceListingRepository.java`
- `src/main/java/in/farmeze/api/producelisting/repository/ProduceListingSpecifications.java`
- `src/main/java/in/farmeze/api/producelisting/service/ProduceListingService.java`
- `src/main/java/in/farmeze/api/producelisting/service/ProduceListingImageService.java`
- `src/main/java/in/farmeze/api/producelisting/service/ImageContentValidator.java`
- `src/main/java/in/farmeze/api/producelisting/storage/LocalFileStorageService.java`
- `src/main/java/in/farmeze/api/produceenquiry/controller/ProduceEnquiryController.java`
- `src/main/java/in/farmeze/api/produceenquiry/service/ProduceEnquiryService.java`
- `src/main/java/in/farmeze/api/produceenquiry/dto/CreateEnquiryRequest.java`
- `src/main/java/in/farmeze/api/produceenquiry/dto/ProduceEnquiryResponse.java`
- `src/main/java/in/farmeze/api/produceenquiry/entity/ProduceEnquiry.java`
- `src/main/java/in/farmeze/api/produceenquiry/entity/ProduceEnquiryStatus.java`
- `src/main/java/in/farmeze/api/user/controller/UserController.java`
- `src/main/java/in/farmeze/api/user/entity/User.java`
- `docs/add-listing-detail-seller-fields-migration.sql`
- `docs/add-listing-type-migration.sql`
- `src/main/resources/db/migration/V3__listing_location_and_coordinates.sql`

### Android

- `app/src/main/java/in/farmeze/marketplace/MarketplaceApiService.kt`
- `app/src/main/java/in/farmeze/marketplace/MarketplaceDtos.kt`
- `app/src/main/java/in/farmeze/marketplace/MarketplaceRepository.kt`
- `app/src/main/java/in/farmeze/marketplace/MarketplaceScreens.kt`
- `app/src/main/java/in/farmeze/marketplace/MarketplaceViewModel.kt`
- `app/src/main/java/in/farmeze/enquiry/EnquiryApiService.kt`
- `app/src/main/java/in/farmeze/enquiry/EnquiryDtos.kt`
- `app/src/main/java/in/farmeze/enquiry/EnquiryScreens.kt`
- `app/src/main/java/in/farmeze/enquiry/EnquiryViewModel.kt`
- `app/src/main/java/in/farmeze/MainActivity.kt`
- `app/src/main/java/in/farmeze/auth/FarmEzeApi.kt`
- `app/src/main/java/in/farmeze/auth/AuthModels.kt`
- `app/src/main/java/in/farmeze/auth/AuthRepository.kt`

### Customer website

- `app/routes.ts`
- `app/routes/marketplace.tsx`
- `app/routes/my-listings.tsx`
- `app/routes/listing-form.tsx`
- `app/routes/account.tsx`
- `app/components/marketplace/ListingForm.tsx`
- `app/lib/auth/api.ts`
- `app/lib/auth/api.test.ts`
- `app/routes/account.test.tsx`

## Final Confirmation

- Existing marketplace capabilities and gaps are documented in this audit.
- The most important gaps are React detail/images/contact support, hard deletion/status lifecycle, expiry/moderation, category modeling, and enquiry abuse controls.
- The primary next implementation task is a backend listing lifecycle and React detail/image/contact foundation, beginning with status/deletion semantics and React listing detail/images.
- No application code was modified.
- The audit document is the only file created for this task.
- `farmeze-admin/` was not modified.
- No database schema or data changes were made.
