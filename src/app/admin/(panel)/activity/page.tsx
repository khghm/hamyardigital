import Link from "next/link";
import { redirect } from "next/navigation";
import { History } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { formatDateTime, toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

const ACTION_LABEL: Record<string, string> = {
  create: "ایجاد",
  update: "ویرایش",
  delete: "حذف",
  publish: "انتشار",
  unpublish: "لغو انتشار",
  archive: "بایگانی",
  reorder: "ترتیب نمایش",
  upload: "بارگذاری",
  replace: "جایگزینی",
  login: "ورود",
  logout: "خروج",
  note: "یادداشت",
  convert: "تبدیل",
  seed: "Seed",
  settings: "تنظیمات",
  password: "تغییر رمز",
};

const ENTITY_LABEL: Record<string, string> = {
  product: "نمونه‌کار",
  media: "رسانه",
  service: "خدمت",
  industry: "صنعت",
  page: "صفحه",
  post: "مقاله",
  faq: "پرسش",
  lead: "سرنخ",
  customer: "مشتری",
  user: "کاربر",
  setting: "تنظیمات",
  auth: "احراز هویت",
  system: "سیستم",
};

function actionCls(action: string) {
  if (action === "delete") return "border-[#b42318]/30 bg-[#b42318]/10 text-[#8f1b12]";
  if (action === "publish" || action === "create") return "border-[#1e7b34]/30 bg-[#1e7b34]/10 text-[#1e7b34]";
  if (action === "login" || action === "logout") return "border-cobalt/25 bg-cobalt/10 text-cobalt";
  return "border-line bg-cream text-ink-3";
}

export default async function AdminActivityPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, "activity:read")) redirect("/admin");
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);
  const pageSize = 30;

  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { name: true, username: true } } },
    }),
    prisma.activityLog.count(),
  ]);
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <AdminPageHeader
        eyebrow="شفافیت و حسابرسی"
        title="گزارش فعالیت"
        description="همه عملیات مدیریتی مهم — ایجاد، ویرایش، انتشار، حذف، بارگذاری رسانه، ورود و تغییر تنظیمات — در این گزارش ثبت می‌شوند. رمزها و داده‌های محرمانه در گزارش ثبت نمی‌شوند."
      >
        <span className="chip">{toFa(total)} رویداد</span>
      </AdminPageHeader>

      {logs.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-line bg-cream/60 px-6 py-14 text-center">
          <History className="mx-auto size-7 text-muted" aria-hidden="true" />
          <p className="mt-3 font-display text-lg font-bold">هنوز رویدادی ثبت نشده است</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[4px] border border-line bg-paper">
          <table className="w-full min-w-[760px] border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-line bg-cream text-[0.68rem] text-muted">
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">زمان</th>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">کاربر</th>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">عملیات</th>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">موجودیت</th>
                <th scope="col" className="px-3 py-2.5 text-start font-semibold">شرح</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-line/70 last:border-0 hover:bg-cream/60">
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink-3">{formatDateTime(log.createdAt)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span className="font-medium">{log.user?.name || "سیستم"}</span>
                    {log.user && <span className="mt-0.5 block text-[0.62rem] text-muted" dir="ltr">{log.user.username}</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[0.64rem] font-semibold ${actionCls(log.action)}`}>{ACTION_LABEL[log.action] || log.action}</span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink-3">
                    {ENTITY_LABEL[log.entityType] || log.entityType}
                    {log.entityId && <span className="mt-0.5 block max-w-[110px] truncate font-mono text-[0.6rem] text-muted" dir="ltr">{log.entityId}</span>}
                  </td>
                  <td className="px-3 py-2.5 leading-6 text-ink-3">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="صفحه‌بندی گزارش فعالیت" className="mt-4 flex items-center justify-between gap-2 text-xs">
          {page > 1 ? (
            <Link href={`/admin/activity?page=${page - 1}`} className="inline-flex min-h-9 items-center rounded-[2px] border border-line bg-cream px-3 font-semibold hover:border-ink">صفحه قبل</Link>
          ) : (
            <span className="inline-flex min-h-9 items-center rounded-[2px] border border-line px-3 text-muted opacity-50">صفحه قبل</span>
          )}
          <span className="text-muted">صفحه {toFa(page)} از {toFa(pages)}</span>
          {page < pages ? (
            <Link href={`/admin/activity?page=${page + 1}`} className="inline-flex min-h-9 items-center rounded-[2px] border border-line bg-cream px-3 font-semibold hover:border-ink">صفحه بعد</Link>
          ) : (
            <span className="inline-flex min-h-9 items-center rounded-[2px] border border-line px-3 text-muted opacity-50">صفحه بعد</span>
          )}
        </nav>
      )}
    </div>
  );
}
