import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function AdminPortfolioNewPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, "portfolio:write")) redirect("/admin/portfolio");
  const sp = await searchParams;

  const industries = await prisma.industry.findMany({ orderBy: [{ sortOrder: "asc" }], select: { id: true, name: true } });

  return (
    <div>
      <Link href="/admin/portfolio" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowRight className="size-3.5" aria-hidden="true" /> بازگشت به فهرست محصولات
      </Link>
      <ProductForm industries={industries} defaultType={sp.type} />
    </div>
  );
}
