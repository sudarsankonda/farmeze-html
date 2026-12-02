# Customer enquiry API integration

The customer website uses the existing Firebase-authenticated API client for all enquiry requests. It does not expose seller phone numbers or implement chat.

## Contracts used

All paths below are relative to the configured API base URL. Requests carry `Authorization: Bearer <Firebase ID token>` and successful responses use the standard `{ success, message, data, timestamp }` envelope.

| Method and path | Request | Response data |
| --- | --- | --- |
| `POST /api/v1/enquiries` | `{ "listingId": "UUID", "requestedQuantity": 2.5, "unit": "QUINTAL", "message": "..." }` | One `ProduceEnquiryResponse` |
| `GET /api/v1/enquiries/my?page=0&size=20&sort=createdAt,desc` | No body | Spring `Page<ProduceEnquiryResponse>` |
| `GET /api/v1/enquiries/received?page=0&size=20&sort=createdAt,desc` | No body | Spring `Page<ProduceEnquiryResponse>` |
| `GET /api/v1/enquiries/{id}` | No body | One `ProduceEnquiryResponse` |
| `PATCH /api/v1/enquiries/{id}/status` | `{ "status": "ACCEPTED" }` | Updated `ProduceEnquiryResponse` |

`ProduceEnquiryResponse` contains `id`, `listingId`, `cropName`, `variety`, `buyerId`, `buyerDisplayName`, `farmerId`, `requestedQuantity`, `unit`, `message`, `status`, `createdAt`, and `updatedAt`. The server currently sets `buyerDisplayName` to `null` and does not return seller display/contact fields.

## Validation and authorization

- Creation requires a non-null listing ID, positive quantity with at most 9 integer and 3 fractional digits, a non-null `KG`, `QUINTAL`, or `TONNE` unit, and a message of at most 2,000 characters (the API permits a null message; the website requires a non-empty message).
- The listing must be active, must not be owned by the buyer, and the requested amount cannot exceed available listing quantity after unit conversion.
- The backend accepts only active `USER` or `ADMIN` accounts for enquiry operations. Firebase authentication and blocked-account rejection run through the existing API security filter.
- Buyer history is scoped to the authenticated buyer. Received history and status changes are scoped to listings owned by the authenticated user. Detail access is limited to the buyer or listing owner.
- The only supported status values are `PENDING`, `ACCEPTED`, `REJECTED`, and `CLOSED`. Supported transitions are `PENDING` to `ACCEPTED` or `REJECTED`, and `ACCEPTED` to `CLOSED`; only the listing owner can update status.
- No enquiry-specific rate limit, response/message endpoint, or duplicate-enquiry prevention was found in the backend. The server's `429` rate limiting applies to OTP endpoints. The website prevents repeated enquiry submission while a create request is in flight but cannot guarantee server-side deduplication.
- The enquiry response does not provide seller name/phone or buyer display name. The website displays only the listing and the buyer name when the API supplies it; it does not display seller phone numbers.
