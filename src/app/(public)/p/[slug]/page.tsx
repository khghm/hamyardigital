import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/public/PageHero";
import { BlockRenderer, parseBlocks } from "@/components/public/BlockRenderer";
import { CtaBand } from "@/components/public/CtaBand";
import { getPageBySlug } from "@/lib/data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

const RESERVED = new Set(["about", "privacy", "terms"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug).catch(() => null);
  if (!page) return { title: "صفحه پیدا نشد" };
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.excerpt || undefined,
    alternates: { canonical: `/p/${page.slug}` },
  };
}

export default async function CustomPage({ params }: Props) {
  const { slug } = await params;
  if (RESERVED.has(slug)) notFound();
  const page = await getPageBySlug(slug).catch(() => null);
  if (!page) notFound();
  const blocks = parseBlocks(page.blocks);
  return (
    <>
      <PageHero
        eyebrow="همیار"
        title={page.seoTitle || page.title}
        description={page.excerpt || undefined}
        crumbs={[{ label: page.title }]}
      />
      {blocks.length > 0 && <BlockRenderer blocks={blocks} />}
      <CtaBand />
    </>
  );
}
