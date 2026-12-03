# Web idempotency integration

The React application sends `Idempotency-Key` for listing creation
(`POST /api/v1/listings`) and enquiry creation (`POST /api/v1/enquiries`).
The backend remains the source of truth and is the enforcement point. Client
idempotency only prevents repeat submissions and preserves retry context.

## Storage and keying

Pending operations use browser `sessionStorage`. A record contains only the
UUID key, a canonical payload fingerprint, and an optional created listing ID.
It is scoped by Firebase UID and operation. Listing operations use
`listing-create`; each enquiry also includes its listing ID in the operation
scope. Session storage is isolated from other tabs as required by the browser,
and account-specific keys prevent cross-user replay. Logout does not silently
discard records for other users.

This retention choice is intentional: session storage is the safest fit for
pending submissions because it avoids making a completed operation durable
after a browser session ends and stores no authentication secrets. It also
limits recovery to the current tab and browser session. The application does
not require a tested recovery guarantee after tab closure. If a product
requirement is later defined for tab-closure recovery, local storage or IndexedDB
could provide it, but that would require explicit UID isolation, stale-record
cleanup, and a policy that never deletes a pending operation after an uncertain
server outcome. Those requirements are not implemented because the current
storage choice is retained.

The listing and enquiry flows use `crypto.randomUUID()` when available and a
crypto-generated UUID fallback. Same payload retries reuse the stored key.
Changing a payload while a pending record exists does not silently reuse or
replace that key; the UI reports an idempotency conflict and requires the user
to review or abandon the submission. Enquiry success clears its pending state,
while cancellation clears an unsent/abandoned pending enquiry. Separate
enquiries to one listing therefore receive separate keys after successful
completion or explicit abandonment.

## Listing and image behaviour

Listing creation persists the key and payload before the request. Repeated
clicks are blocked by form state and an active-request guard. Network, timeout,
401, 429, and server failures retain the pending operation. A 409 is shown as
a conflict and is never replaced or retried automatically.

After listing creation succeeds, the created listing ID is persisted. An image
upload failure does not call listing creation again. Retry updates/reuses the
created listing and uploads only failed images. Editing an existing listing uses
the normal update endpoint and does not use creation idempotency.

## Enquiries

The enquiry form persists the key and exact payload before POST. Repeated clicks
and the submitting state allow only one active request. Retry reuses the original
key and payload. Success clears pending state. 400 preserves validation context,
401 follows existing authentication handling, 403 and 404 provide non-retryable
messages, 429 respects existing API retry information, and network/5xx failures
leave the operation recoverable.

## Limitations

Session storage survives refresh and tab reopening during the browser session,
but is not permanent across closing a private/incognito session or clearing
browser storage. It never stores Firebase ID tokens or passwords. If an uncertain
operation is abandoned or browser storage is cleared, the backend remains the
final duplicate protection mechanism.

## Manual verification

1. Submit a listing, confirm one POST and the `Idempotency-Key` header.
2. Repeat the submit after a network failure; confirm the key and payload match.
3. Refresh while a listing or enquiry is pending, then retry deliberately.
4. Make two separate enquiries for the same listing and confirm different keys.
5. Change a listing payload while a pending record exists and confirm no silent
   reuse of the old key.
6. Trigger a 409 or 429 and confirm no blind replacement submission occurs.
