import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { MediaImage } from "@/components/ui/MediaImage";
import { getOriginLabel, getProductTypeLabel } from "@/lib/portfolio";

export type PortfolioCardProduct = {
  id: string;
  slug: string;
  title: string;
  type: string;
  origin: string;
  summary: string;
  accent?: string | null;
  industry?: { name: string; slug?: string } | null;
  images: { role: string; alt?: string | null; title?: string | null; media: { id: string; width: number | null; height: number | null; mimeType: string } }[];
};

export function pickCardImage(product: PortfolioCardProduct) {
  const byRole = (role: string) => product.images.find((i) => i.role === role && i.media.mimeType !== "application/pdf");
  return byRole("cover") || byRole("responsive_composition") || byRole("catalog_cover") || byRole("desktop_preview") || product.images.find((i) => i.media.mimeType !== "application/pdf");
}

export function OriginBadge({ origin, dark = false }: { origin: string; dark?: boolean }) {
  const isClient = origin === "client";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-medium leading-none ${
        isClient
          ? dark
            ? "border-signal/60 bg-signal/15 text-[#ffb69f]"
            : "border-signal/40 bg-signal/10 text-signal-dark"
          : dark
            ? "border-white/20 bg-white/5 text-cream/75"
            : "border-ink/15 bg-ink/[0.04] text-ink-3"
      }`}
    >
      <span className={`size-1.5 rounded-full ${isClient ? "bg-signal" : dark ? "bg-cream/50" : "bg-muted"}`} aria-hidden="true" />
      {isClient ? "پروژه مشتری" : getOriginLabel(origin)}
    </span>
  );
}

export function PortfolioCard({
  product,
  index = 0,
  variant = "grid",
}: {
  product: PortfolioCardProduct;
  index?: number;
  variant?: "grid" | "feature" | "row";
}) {
  const image = pickCardImage(product);
  const imageAlt = image?.alt || image?.title || `تصویر پروژه ${product.title}`;
  const tint = product.accent || "#e7e0d2";

  if (variant === "row") {
    return (
      <article className="group border-t border-line py-6 first:border-t-0 md:py-8">
        <Link href={`/portfolio/${product.slug}`} className="grid gap-5 md:grid-cols-12 md:items-center">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="relative overflow-hidden rounded-[3px] border border-line" style={{ backgroundColor: tint }}>
              {image ? (
                <MediaImage
                  mediaId={image.media.id}
                  alt={imageAlt}
                  width={image.media.width}
                  height={image.media.height}
                  className="aspect-[16/11] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  sizes="(max-width: 768px) 100vw, 30vw"
                />
              ) : (
                <div className="aspect-[16/11] w-full" />
              )}
            </div>
          </div>
          <div className="md:col-span-8 lg:col-span-9">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="font-semibold text-ink-3">{getProductTypeLabel(product.type)}</span>
              {product.industry && <><span aria-hidden="true">·</span><span>{product.industry.name}</span></>}
              <OriginBadge origin={product.origin} />
            </div>
            <h3 className="mt-2 font-display text-xl font-bold leading-snug transition-colors group-hover:text-signal md:text-2xl">
              {product.title}
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">{product.summary}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-3">
              مطالعه پروژه
              <ArrowUpLeft className="size-3.5 transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1" aria-hidden="true" />
            </span>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className={`group ${variant === "feature" ? "md:col-span-7" : ""}`}>
      <Link href={`/portfolio/${product.slug}`} className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal">
        <div
          className="relative overflow-hidden rounded-[4px] border border-line"
          style={{ backgroundColor: tint }}
        >
          {image ? (
            <MediaImage
              mediaId={image.media.id}
              alt={imageAlt}
              width={image.media.width}
              height={image.media.height}
              className={`w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025] ${
                variant === "feature" ? "aspect-[16/10]" : "aspect-[16/11]"
              }`}
              sizes={variant === "feature" ? "(max-width: 768px) 100vw, 58vw" : "(max-width: 768px) 100vw, 33vw"}
            />
          ) : (
            <div className={`${variant === "feature" ? "aspect-[16/10]" : "aspect-[16/11]"} grid place-items-center`}>
              <span className="font-display text-2xl text-ink/40">به‌زودی</span>
            </div>
          )}
          <span className="absolute top-3 end-3 rounded-full bg-paper/90 px-2.5 py-1 text-[0.65rem] font-semibold text-ink backdrop-blur-sm">
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-muted">
            <span className="font-semibold text-ink-3">{getProductTypeLabel(product.type)}</span>
            {product.industry && <><span aria-hidden="true">·</span><span>{product.industry.name}</span></>}
            <OriginBadge origin={product.origin} />
          </div>
          <h3 className={`mt-2 font-display font-bold leading-snug transition-colors group-hover:text-signal ${variant === "feature" ? "text-2xl md:text-[2rem]" : "text-xl"}`}>
            {product.title}
          </h3>
          <p className="mt-2 text-sm leading-7 text-muted">{product.summary}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-3">
            مطالعه پروژه
            <ArrowUpLeft className="size-3.5 transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
}
