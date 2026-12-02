import { Leaf } from "lucide-react";
import type { ImgHTMLAttributes } from "react";
import { useState } from "react";

type ImageWithFallbackProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "alt" | "onError" | "src"
> & {
  alt: string;
  src?: string;
};

export function ImageWithFallback({
  alt,
  className,
  loading = "lazy",
  src = "",
  ...imageProps
}: ImageWithFallbackProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const imageClassName = ["image-with-fallback", className]
    .filter(Boolean)
    .join(" ");

  if (!src || failedSource === src) {
    return (
      <div
        aria-hidden={alt ? undefined : true}
        aria-label={alt || undefined}
        className={`${imageClassName} image-with-fallback--empty`}
        role={alt ? "img" : "presentation"}
      >
        <Leaf size={32} strokeWidth={1.5} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      {...imageProps}
      alt={alt}
      className={imageClassName}
      decoding="async"
      loading={loading}
      onError={() => setFailedSource(src)}
      src={src}
    />
  );
}
