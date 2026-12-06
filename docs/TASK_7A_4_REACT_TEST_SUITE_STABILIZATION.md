# Task 7A.4 - React Test Suite Stabilization

## Baseline

Before changes, `npm test -- --reporter=verbose` completed with 11 test files
passing and 66 tests passing, but exited unsuccessfully because Vitest reported
two unhandled errors. No failed or skipped tests were reported.

Both errors had the same React wrapper and underlying exception:

```text
Error: There was an error during concurrent rendering but React was able to recover by instead synchronously rendering the entire root.
 ❯ throwException node_modules/react-dom/cjs/react-dom-client.development.js:10025:9
 ❯ throwAndUnwindWorkLoop node_modules/react-dom/cjs/react-dom-client.development.js:19260:11
 ❯ renderRootSync node_modules/react-dom/cjs/react-dom-client.development.js:18982:19
 ❯ performWorkOnRoot node_modules/react-dom/cjs/react-dom-client.development.js:18015:11
 ❯ performWorkOnRootViaSchedulerTask node_modules/react-dom/cjs/react-dom-client.development.js:20665:7
 ❯ Immediate.performWorkUntilDeadline [as _onImmediate] node_modules/scheduler/cjs/scheduler.development.js:45:48
 ❯ process.processImmediate node:internal/timers:485:21

Caused by: ApiError: API request failed
 ❯ apiUrl app/lib/auth/api.ts:35:9
 ❯ getListingImageUrl app/lib/auth/api.ts:190:9
 ❯ app/components/marketplace/ListingForm.tsx:310:26
 ❯ ListingForm app/components/marketplace/ListingForm.tsx:305:16
```

Vitest serialized the underlying error as `{ status: +0, code: 'configuration',
retryAfterSeconds: undefined }`.

1. `app/routes/listing-form.test.tsx`, test
   **"creates the listing before uploading its selected image"**. The error
   occurred during a component rerender after the successful image upload
   returned. It was a render-time error; React recovered, allowing the test
   assertion to pass.
2. `app/routes/listing-form.test.tsx`, test
   **"keeps failed uploads retryable without creating a duplicate listing"**.
   The first upload failure was handled; the same render-time error occurred
   after the retry succeeded and returned an image.

## Root-cause analysis

These were test-environment configuration errors, not application defects.
The upload mock correctly returned a backend-style relative image URL. On
success, `ListingForm` rendered that image through `getListingImageUrl`, which
needs `VITE_API_BASE_URL` to resolve relative URLs. This test file did not stub
that variable, so the real helper correctly threw a configuration `ApiError`.
The marketplace tests already set this variable, and the shared Vitest teardown
already restores stubbed environment variables.

The asynchronous upload success caused the render that exposed the missing
configuration; neither test cleanup nor an incomplete provider was involved.
The React recovery message was a consequence of the thrown render exception,
not a separate error.

## Changes

- `app/routes/listing-form.test.tsx`: set
  `VITE_API_BASE_URL=https://api.example.test/` in this file's `beforeEach`.
  This supplies the configuration needed by the real URL helper while keeping
  the relative URL fixture representative. Existing shared teardown
  (`vi.unstubAllEnvs`) keeps the stub isolated between tests.
- No production application code, API contract, listing logic, or global test
  configuration was changed.

## Regression assessment

- **Listing creation and editing:** creation-before-upload, failed-upload retry
  without duplicate listing creation, and rapid duplicate-submit protection
  pass. The component test also confirms existing edit images are preserved
  unless explicitly removed.
- **Image upload:** image preview/removal, format/size/count validation,
  successful upload, and upload failure/retry tests pass.
- **Authentication:** listing tests exercise the authenticated route context;
  marketplace tests continue to cover blocked and unauthenticated enquiry
  visibility. No auth behavior was changed.
- **Marketplace:** marketplace listing, image, enquiry success, validation,
  concurrent-submit, authorization, and unavailable-listing tests pass.
- **Task 7A.3 enquiry idempotency:** no idempotency implementation was changed.
  Existing checks for UID-scoped storage, stable/reused keys, canonical enquiry
  fingerprints, request idempotency headers, and concurrent duplicate
  suppression pass. The enquiry flow remains keyed by Firebase UID and listing,
  retains pending state on uncertain failures, and handles HTTP 409 without
  silently replacing the pending request. The full enquiry UI suite does not
  explicitly simulate every uncertain-network/409 recovery sequence; this
  correction provides no evidence of a regression in those paths.

## Final validation

- Focused listing, related marketplace, API, and idempotency tests:
  **6 files passed; 38 tests passed; 0 failed; 0 skipped; 0 unhandled errors.**
- Full Vitest suite: **11 files passed; 66 tests passed; 0 failed; 0 skipped;
  0 unhandled errors.**
- Typecheck (`npm run typecheck`): passed.
- ESLint (`npm run lint`): passed.
- Production build (`npm run build`): passed.

Typecheck and build emitted existing Vite `envFile` deprecation warnings; they
did not fail validation.

## Remaining limitations

No known issue remains from the two baseline errors. The test suites do not
exhaustively exercise every listing-field validation case or every enquiry
uncertain-network/409 recovery sequence. These were not changed as part of this
test-environment-only correction.
