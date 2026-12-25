import Link from "next/link";

export function Logo({
  tone = "dark",
  compact = false,
  logoMediaId = null,
  brandName = "همیار",
}: {
  tone?: "dark" | "light";
  compact?: boolean;
  logoMediaId?: string | null;
  brandName?: string;
}) {
  const ink = tone === "light" ? "text-cream" : "text-ink";
  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 ${ink} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal`} aria-label={`${brandName} — صفحه اصلی`}>
      {logoMediaId ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/media/${logoMediaId}/file`}
          alt={brandName}
          className="h-9 w-auto max-w-[160px] object-contain"
        />
      ) : (
        <>
          <span className={`relative grid size-9 place-items-center ${tone === "light" ? "bg-cream text-ink" : "bg-ink text-cream"} rounded-[2px]`} aria-hidden="true">
            <span className="font-display text-lg font-bold leading-none">هـ</span>
            <span className="absolute -bottom-0.5 -left-0.5 size-2 bg-signal" />
          </span>
          {!compact && (
            <span className="flex flex-col leading-none">
              <span className="text-[1.05rem] font-extrabold tracking-tight">همیار</span>
              <span className={`mt-1 text-[0.52rem] font-medium tracking-[0.22em] ${tone === "light" ? "text-cream/60" : "text-muted"}`}>
                DIGITAL ATELIER
              </span>
            </span>
          )}
        </>
      )}
    </Link>
  );
}