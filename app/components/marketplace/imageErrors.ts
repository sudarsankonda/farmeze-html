import { ApiError } from "../../lib/auth/api";

export function listingImageErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 413) {
    return "An image exceeds the maximum upload size of 2 MB.";
  }
  if (error instanceof ApiError && error.status === 400) {
    return "An image could not be validated. Choose a valid JPEG or WebP image under 2 MB.";
  }
  if (error instanceof ApiError && error.status === 409) {
    return "The listing can have at most five images, or is no longer available for image changes.";
  }
  if (error instanceof ApiError && error.status === 429) {
    return "Image requests are temporarily limited. Please wait a moment and retry.";
  }
  if (error instanceof ApiError && error.status === 401) {
    return "Your session has expired. Sign in again before changing listing images.";
  }
  if (error instanceof ApiError && error.status === 403) {
    return "Your account cannot change images for this listing.";
  }
  if (error instanceof ApiError && error.code === "network") {
    return "We couldn't connect to FarmEZE. Check your connection and retry the image change.";
  }
  return "A listing image could not be changed. Please try again.";
}
