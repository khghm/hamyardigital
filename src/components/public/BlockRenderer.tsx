import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, PlayCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { parseJson, toStringArray } from "@/lib/json";
import { renderMarkdownLite } from "@/lib/markdown";
import { MediaImage } from "@/components/ui/MediaImage";
import { ButtonLink } from "@/components/ui/Button";
import { PortfolioCard } from "@/components/public/PortfolioCard";
import { FaqAccordion } from "@/components/public/FaqAccordion";
import { toFa } from "@/lib/format";

export type PageBlock = { id: string; type: string; data: Record<string, unknown> };

export function parseBlocks(json: string | null | undefined): PageBlock[] {
  const raw = parseJson<unknown>(json, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((b): b is PageBlock => Boolean(b && typeof b === "object" && typeof (b as PageBlock).type === "string"))
    .map((b) => ({ id: String(b.id || Math.random().toString(36).slice(2)), type: b.type, data: b.data && typeof b.data === "object" ? b.data : {} }));
}

const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);

function Wrap({ children, tone = "paper" }: { children: React.ReactNode; tone?: "paper" | "cream" }) {
  return (
    <section className={`py-12 md:py-16 ${tone === "cream" ? "border-y border-line bg-cream/60" : ""}`}>
      <div className="container-x">{children}</div>
    </section>
  );
}

export async function BlockRenderer({ blocks }: { blocks: PageBlock[] }) {
  const mediaIds = new Set<string>();
  const needsServices = blocks.some((b) => b.type === "service_grid");
  const needsProjects = blocks.some((b) => b.type === "project_grid");
  const needsFaq = blocks.some((b) => b.type === "faq");

  for (const b of blocks) {
    if (b.type === "image" && typeof b.data.mediaId === "string") mediaIds.add(b.data.mediaId);
    if (b.type === "gallery") for (const id of toStringArray(JSON.stringify(b.data.mediaIds || []))) mediaIds.add(id);
  }

  const [mediaList, services, products, faqs] = await Promise.all([
    mediaIds.size ? prisma.mediaAsset.findMany({ where: { id: { in: [...mediaIds] } } }).catch(() => []) : Promise.resolve([]),
    needsServices ? prisma.service.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }], take: 12 }).catch(() => []) : Promise.resolve([]),
    needsProjects
      ? prisma.product.findMany({
          where: { status: "published" },
          orderBy: [{ featured: "desc" }, { sortOrder: "asc" }],
          take: 6,
          include: { industry: { select: { name: true, slug: true } }, images: { orderBy: { sortOrder: "asc" }, include: { media: true } } },
        }).catch(() => [])
      : Promise.resolve([]),
    needsFaq ? prisma.faq.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }], take: 12 }).catch(() => []) : Promise.resolve([]),
  ]);
  const mediaMap = new Map(mediaList.map((m) => [m.id, m]));

  const rendered: React.ReactNode[] = [];

  for (const block of blocks) {
    const d = block.data;
    const key = block.id;

    if (block.type === "hero") {
      rendered.push(
        <section key={key} className="relative overflow-hidden border-b border-line">
          <div className="absolute inset-0 bg-grid-paper opacity-50" aria-hidden="true" />
          <div className="container-x relative py-12 md:py-16">
            <p className="eyebrow">{str(d.eyebrow, "همیار")}</p>
            <h2 className="display-2 mt-4 max-w-3xl">{str(d.title)}</h2>
            {str(d.description) && <p className="mt-5 max-w-2xl text-[0.95rem] leading-8 text-muted md:text-base">{str(d.description)}</p>}
          </div>
        </section>,
      );
    } else if (block.type === "rich_text") {
      rendered.push(
        <Wrap key={key}>
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              {str(d.title) && <h2 className="display-3 max-w-sm">{str(d.title)}</h2>}
            </div>
            <div className="prose-fa lg:col-span-7 lg:col-start-6" dangerouslySetInnerHTML={{ __html: renderMarkdownLite(str(d.body)) }} />
          </div>
        </Wrap>,
      );
    } else if (block.type === "image") {
      const m = typeof d.mediaId === "string" ? mediaMap.get(d.mediaId) : null;
      if (!m) continue;
      rendered.push(
        <Wrap key={key}>
          <figure>
            <div className="overflow-hidden rounded-[4px] border border-line bg-paper-2">
              <MediaImage mediaId={m.id} alt={str(d.alt) || m.alt || m.title || "تصویر"} width={m.width} height={m.height} className="max-h-[640px] w-full object-cover" sizes="(max-width: 1024px) 100vw, 80vw" />
            </div>
            {str(d.caption) && <figcaption className="mt-3 text-xs leading-6 text-muted">{str(d.caption)}</figcaption>}
          </figure>
        </Wrap>,
      );
    } else if (block.type === "gallery") {
      const ids = toStringArray(JSON.stringify(d.mediaIds || []));
      const captions = toStringArray(JSON.stringify(d.captions || []));
      const items = ids.map((id) => mediaMap.get(id)).filter(Boolean);
      if (!items.length) continue;
      rendered.push(
        <Wrap key={key} tone="cream">
          {str(d.title) && <h2 className="display-3 mb-6">{str(d.title)}</h2>}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((m, i) => (
              <li key={m!.id} className="overflow-hidden rounded-[4px] border border-line bg-paper">
                <MediaImage mediaId={m!.id} alt={captions[i] || m!.alt || m!.title || "تصویر گالری"} width={m!.width} height={m!.height} className="aspect-[4/3] w-full object-cover" sizes="(max-width: 768px) 100vw, 30vw" />
              </li>
            ))}
          </ul>
        </Wrap>,
      );
    } else if (block.type === "video") {
      const url = str(d.url);
      if (!/^https:\/\//i.test(url)) continue;
      rendered.push(
        <Wrap key={key}>
          <a href={url} target="_blank" rel="noopener noreferrer" className="card-surface flex items-center justify-between gap-4 p-5 transition-colors hover:border-ink">
            <span className="flex items-center gap-3">
              <PlayCircle className="size-8 text-signal" aria-hidden="true" />
              <span>
                <span className="block text-sm font-bold">{str(d.title, "مشاهده ویدئو")}</span>
                <span className="mt-0.5 block text-xs text-muted">در پنجره جدید باز می‌شود</span>
              </span>
            </span>
            <ArrowUpLeft className="size-4 text-muted" aria-hidden="true" />
          </a>
        </Wrap>,
      );
    } else if (block.type === "feature_grid") {
      const rawItems = Array.isArray(d.items) ? (d.items as unknown[]) : [];
      const items = rawItems
        .map((it) => (it && typeof it === "object" ? { title: str((it as Record<string, unknown>).title), description: str((it as Record<string, unknown>).description) } : null))
        .filter((it): it is { title: string; description: string } => Boolean(it && it.title));
      if (!items.length) continue;
      rendered.push(
        <Wrap key={key}>
          {str(d.title) && <h2 className="display-2 max-w-2xl">{str(d.title)}</h2>}
          <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {items.map((it, i) => (
              <div key={`${it.title}-${i}`} className="border-t border-line pt-5">
                <span className="font-display text-sm text-signal">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-lg font-bold">{it.title}</h3>
                <p className="mt-2 text-sm leading-8 text-muted">{it.description}</p>
              </div>
            ))}
          </div>
        </Wrap>,
      );
    } else if (block.type === "service_grid") {
      if (!services.length) continue;
      rendered.push(
        <Wrap key={key} tone="cream">
          {str(d.title) && <h2 className="display-2 mb-8 max-w-2xl">{str(d.title)}</h2>}
          <ul className="divide-y divide-line border-y border-line">
            {services.slice(0, Number(d.limit) || 8).map((s, i) => (
              <li key={s.id}>
                <Link href={`/services/${s.slug}`} className="group flex items-center justify-between gap-4 py-5">
                  <span className="flex items-baseline gap-4">
                    <span className="font-display text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="block font-display text-lg font-bold transition-colors group-hover:text-signal">{s.title}</span>
                      <span className="mt-1 block text-xs leading-6 text-muted">{s.tagline}</span>
                    </span>
                  </span>
                  <ArrowUpLeft className="size-4 shrink-0 text-muted transition-all group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:text-signal" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Wrap>,
      );
    } else if (block.type === "project_grid") {
      if (!products.length) continue;
      rendered.push(
        <Wrap key={key}>
          {str(d.title) && <h2 className="display-2 mb-8 max-w-2xl">{str(d.title)}</h2>}
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {products.slice(0, Number(d.limit) || 3).map((p, i) => (
              <PortfolioCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </Wrap>,
      );
    } else if (block.type === "cta") {
      rendered.push(
        <section key={key} className="container-x py-12 md:py-16">
          <div className="relative overflow-hidden rounded-[6px] bg-ink px-6 py-10 text-cream md:px-12 md:py-14">
            <div className="absolute inset-0 bg-grid-dark opacity-60" aria-hidden="true" />
            <div className="relative grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <h2 className="display-2 !text-[clamp(1.6rem,3.6vw,2.6rem)]">{str(d.title, "گفت‌وگو را شروع کنیم")}</h2>
                {str(d.description) && <p className="mt-3 max-w-xl text-sm leading-8 text-cream/70">{str(d.description)}</p>}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:justify-end">
                <ButtonLink href={str(d.primaryHref, "/consultation")} variant="signal" size="lg">
                  {str(d.primaryLabel, "شروع یک پروژه تازه")}
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </ButtonLink>
                {str(d.secondaryHref) && (
                  <ButtonLink href={str(d.secondaryHref)} variant="outline" size="lg" className="!border-cream/30 !text-cream hover:!bg-cream hover:!text-ink">
                    {str(d.secondaryLabel, "بیشتر بدانید")}
                  </ButtonLink>
                )}
              </div>
            </div>
          </div>
        </section>,
      );
    } else if (block.type === "faq") {
      if (!faqs.length) continue;
      rendered.push(
        <Wrap key={key}>
          {str(d.title) && <h2 className="display-2 mb-8">{str(d.title)}</h2>}
          <FaqAccordion items={faqs} />
        </Wrap>,
      );
    } else if (block.type === "stats") {
      const rawItems = Array.isArray(d.items) ? (d.items as unknown[]) : [];
      const items = rawItems
        .map((it) => (it && typeof it === "object" ? { value: str((it as Record<string, unknown>).value), label: str((it as Record<string, unknown>).label) } : null))
        .filter((it): it is { value: string; label: string } => Boolean(it && it.value && it.label));
      if (!items.length) continue;
      rendered.push(
        <Wrap key={key}>
          <dl className="grid gap-6 border-y border-line py-8 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((it, i) => (
              <div key={`${it.label}-${i}`}>
                <dt className="text-xs text-muted">{it.label}</dt>
                <dd className="mt-1 font-display text-3xl font-bold">{toFa(it.value)}</dd>
              </div>
            ))}
          </dl>
        </Wrap>,
      );
    }
  }

  return <>{rendered}</>;
}
