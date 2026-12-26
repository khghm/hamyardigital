import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { PortfolioTable, type PortfolioRow } from "@/components/admin/PortfolioTable";

export const dynamic = "force-dynamic";

export default async function AdminPortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; type?: string; origin?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const canWrite = can(user.role, "portfolio:write");
  const sp = await searchParams;

  const products = await prisma.product.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }, { id: "asc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      type: true,
      origin: true,
      status: true,
      featured: true,
      updatedAt: true,
      industry: { select: { name: true } },
      images: { select: { role: true, mediaId: true }, orderBy: { sortOrder: "asc" } },
    },
  });

  const rows: PortfolioRow[] = products.map((p) => {
    const cover = p.images.find((i) => i.role === "cover" || i.role === "catalog_cover") || p.images[0];
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      type: p.type,
      origin: p.origin,
      status: p.status,
      industryName: p.industry?.name || null,
      coverMediaId: cover?.mediaId || null,
      imageCount: p.images.length,
      featured: p.featured,
      updatedAt: p.updatedAt.toISOString(),
    };
  });

  return (
    <div>
      <AdminPageHeader
        eyebrow="مدیریت نمونه‌کارها"
        title="محصولات دیجیتال"
        description="وب‌سایت، فروشگاه، وب‌اپلیکیشن، داشبورد، کاتالوگ، کارت ویزیت و سایر محصولات دیجیتال را در یک سیستم یکپارچه مدیریت کنید. ترتیب نمایش نمونه‌کارها در هیرو و گالری را از همین فهرست با دکمه‌های بالا و پایین تغییر دهید."
      />
      <PortfolioTable
        initialItems={rows}
        canWrite={canWrite}
        initialStatus={sp.status || "all"}
        initialType={sp.type || "all"}
        initialOrigin={sp.origin || "all"}
      />
    </div>
  );
}
