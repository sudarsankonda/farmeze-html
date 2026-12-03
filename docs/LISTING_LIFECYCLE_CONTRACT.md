# FarmEZE Listing Lifecycle Contract

## Backend status values

The backend's actual produce-listing statuses are:

- `ACTIVE`
- `SOLD`
- `INACTIVE`

New listings are created with `ACTIVE`. The status is persisted as a string enum.

## Status transitions and authorization

The owner or an authenticated `ADMIN` account can call `PATCH /api/v1/listings/{id}/status`
with `{ "status": "ACTIVE" | "SOLD" | "INACTIVE" }`.

The backend does not define a transition table or reject a direct change to another enum value.
It owns no additional lifecycle state. The website offers direct changes to every status except
the listing's current status. These are backend-supported operations, not frontend-only values.

Only the listing owner may manage the listing status. The backend also requires an active
authenticated `USER` or `ADMIN` account for listing management.

## Listing endpoints

- `POST /api/v1/listings` - create a listing.
- `GET /api/v1/listings/my` - owner listing dashboard, including statuses.
- `PUT /api/v1/listings/{id}` - owner update of listing fields. The request contract does not
  perform status changes and should not be used as a status operation.
- `PATCH /api/v1/listings/{id}/status` - dedicated status change.
- `GET /api/v1/listings` - public active-listing search.
- `GET /api/v1/listings/{id}` - public active-listing detail only.
- `GET /api/v1/listings/{id}/images` - active listings publicly; inactive listings only for
  their owner when authenticated.

The public detail and public search endpoints do not return inactive or sold listings. Owners
can retrieve all their listings through `GET /api/v1/listings/my`. The public detail endpoint
has no owner-specific inactive-listing branch, and therefore an owner cannot view an inactive
listing by direct public detail URL through the current backend contract.

## Behaviour and enquiries

Marketplace search only uses `ACTIVE` listings. Enquiry creation searches for
`findByIdAndStatus(ACTIVE)` and rejects inactive, sold, missing, and other unavailable listings.
The listing owner cannot enquire about their own listing.

The enquiry API remains authoritative if a listing becomes unavailable after the page loads.
The frontend hides Contact Seller for a backend status other than `ACTIVE` and maps 404
submission failures to an unavailable-listing message.

## Unsupported operations

The backend does not provide:

- Hard listing deletion.
- Listing expiry.
- A restricted status transition table.
- A public or owner-specific inactive detail endpoint.
- Automatic sold/closed state changes.

The website therefore does not add Delete or Expiry actions. Status changes use the dedicated
PATCH endpoint and preserve listing metadata and images. Image deletion is intentionally
separate and is not performed as part of a status change.
