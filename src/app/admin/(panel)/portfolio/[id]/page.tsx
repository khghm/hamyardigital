import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { ProductForm, type ProductFormInitial } from "@/components/admin/ProductForm";
import { parseProductContent } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export default async function AdminPortfolioEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; published?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const canWrite = can(user.role, "portfolio:write");
  const { id } = await params;
  const sp = await searchParams;

  const [product, industries] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        images: {
          orderBy: { sortOrder: "asc" },
          include: { media: { select: { id: true, mimeType: true, width: true, height: true, alt: true, title: true } } },
        },
      },
    }),
    prisma.industry.findMany({ orderBy: [{ sortOrder: "asc" }], select: { id: true, name: true } }),
  ]);

  if (!product) notFound();

  const initial: ProductFormInitial = {
    id: product.id,
    slug: product.slug,
    title: product.title,
    type: product.type,
    origin: product.origin,
    status: product.status,
    industryId: product.industryId,
    summary: product.summary,
    description: product.description,
    siteUrl: product.siteUrl,
    clientName: product.clientName,
    year: product.year,
    featured: product.featured,
    sortOrder: product.sortOrder,
    accent: product.accent,
    content: parseProductContent(product.content) as Record<string, unknown>,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    images: product.images.map((img) => ({
      mediaId: img.mediaId,
      role: img.role,
      title: img.title,
      caption: img.caption,
      alt: img.alt,
      device: img.device,
      media: img.media,
    })),
  };

  return (
    <div>
      <Link href="/admin/portfolio" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowRight className="size-3.5" aria-hidden="true" /> بازگشت به فهرست محصولات
      </Link>
      {!canWrite && (
        <div className="mb-5 rounded-[4px] border border-[#b26a00]/35 bg-[#b26a00]/[0.08] px-4 py-3 text-xs leading-6 text-[#7a4a00]">
          نقش شما فقط اجازه مشاهده دارد. برای تغییر این محصول به نقش ویرایشگر یا مدیر کل نیاز است.
        </div>
      )}
      <ProductForm
        key={product.id}
        product={initial}
        industries={industries}
        justCreated={sp.created === "1" && product.status === "draft"}
        justPublished={sp.published === "1" && product.status === "published"}
      />
    </div>
  );
}
