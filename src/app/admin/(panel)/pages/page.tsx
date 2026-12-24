import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { parseBlocks } from "@/components/public/BlockRenderer";
import { formatDateTime, toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminPagesListPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const canWrite = can(user.role, "page:write");
  const pages = await prisma.page.findMany({ orderBy: [{ slug: "asc" }] });

  return (
    <div>
      <AdminPageHeader
        eyebrow="مدیریت محتوا"
        title="صفحه‌های سایت"
        description="صفحه‌های محتوایی مانند درباره همیار، فرایند همکاری و صفحه‌های سفارشی. هر صفحه از بلوک‌های کنترل‌شده ساخته می‌شود و در نشانی /p/نامک منتشر می‌شود."
      >
        {canWrite && (
          <Link href="/admin/pages/new" className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] bg-signal px-4 text-xs font-semibold text-white hover:bg-signal-dark">
            <Plus className="size-4" aria-hidden="true" /> صفحه جدید
          </Link>
        )}
      </AdminPageHeader>

      {pages.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-line bg-cream/60 px-6 py-12 text-center">
          <p className="font-display text-lg font-bold">هنوز صفحه‌ای ثبت نشده است</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">یک صفحه جدید با بلوک‌های کنترل‌شده بسازید.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[4px] border border-line bg-paper">
          <table className="w-full min-w-[680px] border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-line bg-cream text-[0.68rem] text-muted">
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">عنوان</th>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">نشانی</th>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">بلوک‌ها</th>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">وضعیت</th>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">آخرین ویرایش</th>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => {
                const blockCount = parseBlocks(p.blocks).length;
                return (
                  <tr key={p.id} className="border-b border-line/70 last:border-0 hover:bg-cream/60">
                    <td className="px-3 py-3">
                      <span className="block font-semibold">{p.title}</span>
                      {p.excerpt && <span className="mt-0.5 block max-w-[260px] truncate text-[0.66rem] text-muted">{p.excerpt}</span>}
                    </td>
                    <td className="px-3 py-3 text-muted" dir="ltr">/p/{p.slug}</td>
                    <td className="px-3 py-3">{toFa(blockCount)}</td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[0.66rem] font-semibold ${p.status === "published" ? "border-[#1e7b34]/25 bg-[#1e7b34]/10 text-[#1e7b34]" : "border-[#6b7280]/25 bg-[#6b7280]/10 text-[#4b5563]"}`}>
                        {p.status === "published" ? "منتشرشده" : "پیش‌نویس"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink-3">{formatDateTime(p.updatedAt)}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <Link href={`/admin/pages/${p.id}`} className="inline-flex min-h-8 items-center gap-1 rounded-[2px] border border-line bg-cream px-2.5 text-[0.7rem] font-semibold hover:border-ink">
                          <Pencil className="size-3" aria-hidden="true" /> {canWrite ? "ویرایش" : "مشاهده"}
                        </Link>
                        {p.status === "published" && (
                          <a href={`/p/${p.slug}`} target="_blank" rel="noreferrer" className="grid size-8 place-items-center rounded-[2px] border border-line bg-cream hover:border-ink" title="مشاهده در سایت" aria-label="مشاهده در سایت">
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
