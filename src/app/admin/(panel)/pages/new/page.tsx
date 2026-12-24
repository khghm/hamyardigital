import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageEditor } from "@/components/admin/PageEditor";

export const dynamic = "force-dynamic";

export default async function AdminPageNew() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, "page:write")) redirect("/admin/pages");
  return (
    <div>
      <Link href="/admin/pages" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowRight className="size-3.5" aria-hidden="true" /> بازگشت به فهرست صفحه‌ها
      </Link>
      <PageEditor canWrite />
    </div>
  );
}
