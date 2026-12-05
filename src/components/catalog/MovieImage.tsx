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
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  eager?: boolean;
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
      fetchPriority={eager ? "high" : undefined}
    />
  );
}

/**
 * 2:3 poster. Uses the TMDB poster when present; otherwise composes the 16:9 YouTube
 * thumbnail over a blurred copy of itself so the card keeps the poster shape.
 */
export function PosterArt({
  posterUrl,
  thumbnailUrl,
  title,
  sizes,
  eager,
}: {
  posterUrl: string | null;
  thumbnailUrl: string;
  title: string;
  sizes: string;
  eager?: boolean;
}) {
  if (posterUrl) {
    return (
      <MovieImage
        src={posterUrl}
        alt={`Áp phích phim ${title}`}
        sizes={sizes}
        eager={eager}
        className="object-cover transition-transform duration-300 group-hover:scale-105"
      />
    );
  }
  return (
    <>
      <MovieImage src={thumbnailUrl} alt="" sizes={sizes} className="scale-125 object-cover opacity-60 blur-xl" />
      <div className="absolute inset-x-0 top-1/2 aspect-video -translate-y-1/2 overflow-hidden shadow-2xl">
        <MovieImage
          src={thumbnailUrl}
          alt={`Ảnh thu nhỏ phim ${title}`}
          sizes={sizes}
          eager={eager}
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    </>
  );
}
