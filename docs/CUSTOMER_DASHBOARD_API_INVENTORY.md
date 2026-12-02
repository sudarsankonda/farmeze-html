# Customer Dashboard API Inventory

Source inspection: `farmeze-api` controllers, DTOs, services, and the Android marketplace client. The website uses the existing Firebase Bearer-token API client; no backend or Android source was changed.

| Capability | Confirmed endpoint | Contract and notes |
|---|---|---|
| Current profile | `GET /api/v1/users/me` | Authenticated `UserProfileResponse`; includes role and status. |
| Update profile | `PUT /api/v1/users/me` | Authenticated `UpdateUserProfileRequest`; used for the profile form. |
| My listings | `GET /api/v1/listings/my?page=&size=&sort=createdAt,desc` | Authenticated, pageable `Page<ProduceListingResponse>`; owner is derived from the authenticated principal. |
| Browse marketplace | `GET /api/v1/listings?page=&size=&sortBy=createdAt&sortDirection=DESC` | Public, pageable active-listing results. |
| Listing details | `GET /api/v1/listings/{id}` | Public; active listings only. Seller phone is returned only when listing contact sharing is enabled. |
| Create listing | `POST /api/v1/listings` | Authenticated; `CreateProduceListingRequest`; backend assigns ownership. |
| Update listing | `PUT /api/v1/listings/{id}` | Authenticated; `UpdateProduceListingRequest`; service checks ownership. The detail endpoint is active-only, so the website only offers editing for active listings. |
| Change status | `PATCH /api/v1/listings/{id}/status` | Authenticated; service checks ownership. |
| Delete listing | Not available | No listing-delete endpoint exists. The website does not simulate deletion. |

Listing response fields confirmed in source include ID, listing type, crop, variety, quantity/unit, expected price/price unit, harvest date, district/state, description, status, timestamps, and (for authenticated owner results) coordinates. `ProduceListingResponse` does not expose category; the website loads the active listing detail before editing so it can retain the category. Listing image upload/display workflows are not implemented in the website.

The backend validates account status and ownership on protected operations. Client route guards are only a navigation boundary; backend authorization remains authoritative.
