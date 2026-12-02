import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { ImageWithFallback } from "../common/ImageWithFallback";
import {
  getListingImageUrl,
  getListingImages,
  type ListingImage,
} from "../../lib/auth/api";

interface ListingImageGalleryProps {
  images: ListingImage[];
  listingId: string;
  title: string;
  compact?: boolean;
}

export function ListingImageGallery({
  images,
  listingId,
  title,
  compact = false,
}: ListingImageGalleryProps) {
  const [activeImage, setActiveImage] = useState({ listingId, index: 0 });
  const activeIndex =
    activeImage.listingId === listingId ? activeImage.index : 0;
  const orderedImages = [...images].sort(
    (first, second) => first.displayOrder - second.displayOrder,
  );
  const safeIndex = Math.max(0, Math.min(activeIndex, orderedImages.length - 1));
  const image = orderedImages[safeIndex];

  return (
    <div
      aria-label={`${title} images`}
      className={`listing-image-gallery${compact ? " listing-image-gallery--compact" : ""}`}
      role="group"
    >
      <ImageWithFallback
        alt={image ? `${title}, image ${activeIndex + 1}` : `${title}, no image available`}
        className="listing-image-gallery__image"
        src={image ? getListingImageUrl(image.imageUrl) : undefined}
      />
      {!compact && orderedImages.length > 1 && (
        <>
          <button
            aria-label={`Previous image for ${title}`}
            className="listing-image-gallery__control listing-image-gallery__control--previous"
            onClick={() =>
              setActiveImage({
                listingId,
                index: (safeIndex - 1 + orderedImages.length) % orderedImages.length,
              })
            }
            type="button"
          >
            <ChevronLeft aria-hidden="true" size={20} />
          </button>
          <button
            aria-label={`Next image for ${title}`}
            className="listing-image-gallery__control listing-image-gallery__control--next"
            onClick={() =>
              setActiveImage({
                listingId,
                index: (safeIndex + 1) % orderedImages.length,
              })
            }
            type="button"
          >
            <ChevronRight aria-hidden="true" size={20} />
          </button>
          <span aria-live="polite" className="listing-image-gallery__count">
            {safeIndex + 1} / {orderedImages.length}
          </span>
        </>
      )}
    </div>
  );
}

export function ListingCardImage({
  listingId,
  title,
}: {
  listingId: string;
  title: string;
}) {
  const [imageResult, setImageResult] = useState<{
    listingId: string;
    images: ListingImage[];
  }>({ listingId, images: [] });

  useEffect(() => {
    let active = true;
    getListingImages(listingId)
      .then((result) => {
        if (active) {
          setImageResult({ listingId, images: result });
        }
      })
      .catch(() => {
        if (active) {
          setImageResult({ listingId, images: [] });
        }
      });
    return () => {
      active = false;
    };
  }, [listingId]);

  return (
    <ListingImageGallery
      compact
      images={imageResult.listingId === listingId ? imageResult.images : []}
      listingId={listingId}
      title={title}
    />
  );
}
