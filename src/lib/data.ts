import { prisma } from "@/lib/db";
import { PORTFOLIO_PAGE_SIZE } from "@/lib/constants";

export type ProductFilters = {
  q?: string;
  type?: string;
  industry?: string; // industry slug
  origin?: string;
  sort?: "newest" | "featured" | "title";
  page?: number;
  pageSize?: number;
  featuredOnly?: boolean;
};

export async function getPublishedProducts(filters: ProductFilters = {}) {
  const page = Math.max(1, filters.page || 1);
  const pageSize = Math.min(48, filters.pageSize || PORTFOLIO_PAGE_SIZE);
  const where: Record<string, unknown> = { status: "published" };
  if (filters.type) where.type = filters.type;
  if (filters.origin) where.origin = filters.origin;
  if (filters.industry) where.industry = { slug: filters.industry };
  if (filters.featuredOnly) where.featured = true;
  if (filters.q) {
    const q = filters.q.slice(0, 80);
    where.OR = [
      { title: { contains: q } },
      { summary: { contains: q } },
      { description: { contains: q } },
      { clientName: { contains: q } },
    ];
  }
  const orderBy =
    filters.sort === "title"
      ? [{ title: "asc" as const }]
      : filters.sort === "newest"
        ? [{ publishedAt: "desc" as const }]
        : [{ featured: "desc" as const }, { sortOrder: "asc" as const }, { publishedAt: "desc" as const }];

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        industry: { select: { name: true, slug: true } },
        images: {
          orderBy: { sortOrder: "asc" },
          include: { media: true },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);
  return { items, total, page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getFeaturedProducts(limit?: number) {
  return prisma.product.findMany({
    where: { status: "published", featured: true },
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
    ...(limit && limit > 0 ? { take: limit } : {}),
    include: { industry: { select: { name: true, slug: true } }, images: { orderBy: { sortOrder: "asc" }, include: { media: true } } },
  });
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, status: "published" },
    include: {
      industry: true,
      images: { orderBy: { sortOrder: "asc" }, include: { media: true } },
    },
  });
}

export async function getRelatedProducts(productId: string, industryId: string | null, type: string, limit = 3) {
  const or = [];
  if (industryId) or.push({ industryId });
  or.push({ type });
  return prisma.product.findMany({
    where: { status: "published", id: { not: productId }, OR: or },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }],
    take: limit,
    include: { industry: { select: { name: true, slug: true } }, images: { orderBy: { sortOrder: "asc" }, include: { media: true } } },
  });
}

export async function getAllPublishedSlugs() {
  return prisma.product.findMany({ where: { status: "published" }, select: { slug: true, updatedAt: true } });
}

export async function getServices(options: { includeUnpublished?: boolean } = {}) {
  return prisma.service.findMany({
    where: options.includeUnpublished ? {} : { published: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { cover: true },
  });
}

export async function getServiceBySlug(slug: string) {
  return prisma.service.findFirst({ where: { slug, published: true }, include: { cover: true } });
}

export async function getIndustries(options: { includeUnpublished?: boolean } = {}) {
  return prisma.industry.findMany({
    where: options.includeUnpublished ? {} : { published: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { image: true, _count: { select: { products: true } } },
  });
}

export async function getPosts(options: { includeUnpublished?: boolean; limit?: number } = {}) {
  return prisma.post.findMany({
    where: options.includeUnpublished ? {} : { status: "published" },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: options.limit,
    include: { cover: true },
  });
}

export async function getPostBySlug(slug: string) {
  return prisma.post.findFirst({ where: { slug, status: "published" }, include: { cover: true } });
}

export async function getFaqs(includeUnpublished = false) {
  return prisma.faq.findMany({
    where: includeUnpublished ? {} : { published: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export async function getPageBySlug(slug: string, includeDraft = false) {
  return prisma.page.findFirst({
    where: includeDraft ? { slug } : { slug, status: "published" },
  });
}
