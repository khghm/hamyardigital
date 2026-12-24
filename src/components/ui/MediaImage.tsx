import { mediaUrl } from "@/lib/format";

type Props = {
  mediaId?: string | null;
  src?: string | null;
  alt: string;
  width?: number | null;
  height?: number | null;
  className?: string;
  priority?: boolean;
  sizes?: string;
  loading?: "lazy" | "eager";
};

/**
 * Renders a media asset from the local media route with explicit dimensions
 * (prevents layout shift). Assets are already optimized to WebP at upload time.
 */
export function MediaImage({ mediaId, src, alt, width, height, className = "", priority = false, sizes, loading }: Props) {
  const url = src || mediaUrl(mediaId);
  if (!url) return null;
  const w = width || 1600;
  const h = height || 1000;
  return (
    <img
      src={url}
      alt={alt}
      width={w}
      height={h}
      sizes={sizes}
      loading={priority ? "eager" : (loading || "lazy")}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={className}
    />
  );
}
