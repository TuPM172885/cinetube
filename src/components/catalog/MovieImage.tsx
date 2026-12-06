import Image from "next/image";

// Hosts allowed in next.config.ts `images.remotePatterns`. Anything else (e.g. an
// unexpected thumbnail host from a sync) is rendered unoptimized instead of erroring.
const OPTIMIZED_HOSTS = new Set(["i.ytimg.com", "image.tmdb.org"]);

export function canOptimize(src: string): boolean {
  try {
    const url = new URL(src);
    return url.protocol === "https:" && OPTIMIZED_HOSTS.has(url.hostname);
  } catch {
    return src.startsWith("/");
  }
}

/** next/image in `fill` mode; the parent must be `relative` with a size/aspect ratio. */
export default function MovieImage({
  src,
  alt,
  sizes,
  className = "",
  eager = false,
  lowPriority = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  /** Decorative or hidden image (blurred backdrop, inactive slide): never compete with the LCP image. */
  lowPriority?: boolean;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className={className}
      unoptimized={!canOptimize(src)}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : lowPriority ? "low" : undefined}
    />
  );
}

