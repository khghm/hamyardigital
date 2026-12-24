import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.APP_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const staticPaths = ["", "/about", "/services", "/industries", "/process", "/portfolio", "/contact", "/consultation", "/faq", "/blog", "/privacy", "/terms"];

  const entries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" || path === "/portfolio" || path === "/blog" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/portfolio" ? 0.9 : 0.7,
  }));

  try {
    const [products, services, posts, pages] = await Promise.all([
      prisma.product.findMany({ where: { status: "published" }, select: { slug: true, updatedAt: true } }),
      prisma.service.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
      prisma.post.findMany({ where: { status: "published" }, select: { slug: true, updatedAt: true } }),
      prisma.page.findMany({ where: { status: "published", slug: { notIn: ["about", "privacy", "terms"] } }, select: { slug: true, updatedAt: true } }),
    ]);
    for (const p of products) entries.push({ url: `${base}/portfolio/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "monthly", priority: 0.8 });
    for (const s of services) entries.push({ url: `${base}/services/${s.slug}`, lastModified: s.updatedAt, changeFrequency: "monthly", priority: 0.7 });
    for (const p of posts) entries.push({ url: `${base}/blog/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "monthly", priority: 0.6 });
    for (const p of pages) entries.push({ url: `${base}/p/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "monthly", priority: 0.4 });
  } catch {
    // Database unavailable: still return static routes.
  }
  return entries;
}
