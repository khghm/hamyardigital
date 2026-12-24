import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  MessageSquareText,
  Plus,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader, StatusPill } from "@/components/admin/ui";
import { LEAD_STATUSES, PRODUCT_TYPES } from "@/lib/constants";
import { formatDateTime, toFa, truncate } from "@/lib/format";
import { getProductTypeLabel } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(startOfToday.getTime() - 6 * 86400000);

  const [
    statusGroups,
    typeGroups,
    mediaCount,
    serviceCount,
    postCount,
    postPublished,
    industryCount,
    faqCount,
    customerCount,
    leadCount,
    consultationCount,
    newLeadCount,
    usersCount,
    recentProducts,
    recentLeads,
    recentActivity,
    weekLeads,
    leadStatusGroups,
  ] = await Promise.all([
    prisma.product.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.product.groupBy({ by: ["type"], _count: { _all: true } }),
    prisma.mediaAsset.count(),
    prisma.service.count(),
    prisma.post.count(),
    prisma.post.count({ where: { status: "published" } }),
    prisma.industry.count(),
    prisma.faq.count(),
    prisma.customer.count(),
    prisma.lead.count(),
    prisma.lead.count({ where: { source: "consultation" } }),
    prisma.lead.count({ where: { status: "new" } }),
    prisma.user.count(),
    prisma.product.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, title: true, slug: true, type: true, status: true, updatedAt: true, images: { where: { role: { in: ["cover", "catalog_cover"] } }, take: 1, select: { mediaId: true } } },
    }),
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, subject: true, message: true, source: true, status: true, createdAt: true } }),
    prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { name: true, username: true } } } }),
    prisma.lead.findMany({ where: { createdAt: { gte: weekStart } }, select: { createdAt: true } }),
    prisma.lead.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const totalProducts = statusGroups.reduce((n, g) => n + g._count._all, 0);
  const byStatus = Object.fromEntries(statusGroups.map((g) => [g.status, g._count._all])) as Record<string, number>;
  const published = byStatus.published || 0;
  const drafts = byStatus.draft || 0;
  const archived = byStatus.archived || 0;

  const typeRows = PRODUCT_TYPES.map((t) => ({ label: t.label, value: typeGroups.find((g) => g.type === t.value)?._count._all || 0 })).filter((r) => r.value > 0);
  const maxType = Math.max(1, ...typeRows.map((r) => r.value));

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart.getTime() + i * 86400000);
    const key = dayKey(d);
    return {
      key,
      label: new Intl.DateTimeFormat("fa-IR", { weekday: "short" }).format(d),
      count: weekLeads.filter((l) => dayKey(new Date(l.createdAt)) === key).length,
    };
  });
  const maxDay = Math.max(1, ...days.map((d) => d.count));
  const weekTotal = days.reduce((n, d) => n + d.count, 0);

  const leadStatusRows = LEAD_STATUSES.map((s) => ({ label: s.label, value: leadStatusGroups.find((g) => g.status === s.value)?._count._all || 0, color: s.color })).filter((r) => r.value > 0);

  const stats = [
    { label: "پروژه‌های منتشرشده", value: published, hint: `از ${toFa(totalProducts)} محصول دیجیتال`, icon: FolderOpen, href: "/admin/portfolio?status=published" },
    { label: "پیش‌نویس‌ها", value: drafts, hint: `${toFa(archived)} مورد بایگانی`, icon: Layers, href: "/admin/portfolio?status=draft" },
    { label: "کل محصولات دیجیتال", value: totalProducts, hint: `${toFa(typeRows.length)} نوع فعال`, icon: Briefcase, href: "/admin/portfolio" },
    { label: "فایل‌های رسانه", value: mediaCount, hint: "تصویر و PDF", icon: ImageIcon, href: "/admin/media" },
    { label: "سرنخ‌های جدید", value: newLeadCount, hint: `از ${toFa(leadCount)} سرنخ`, icon: MessageSquareText, href: "/admin/leads?status=new" },
    { label: "درخواست‌های مشاوره", value: consultationCount, hint: `${toFa(weekTotal)} سرنخ در ۷ روز اخیر`, icon: Users, href: "/admin/leads?source=consultation" },
    { label: "خدمات و صنایع", value: serviceCount + industryCount, hint: `${toFa(serviceCount)} خدمت · ${toFa(industryCount)} صنعت`, icon: Layers, href: "/admin/services" },
    { label: "مقالات وبلاگ", value: postCount, hint: `${toFa(postPublished)} منتشرشده · ${toFa(faqCount)} پرسش متداول`, icon: FileText, href: "/admin/blog" },
  ];

  return (
    <div>
      <AdminPageHeader
        eyebrow="نمای کلی"
        title="داشبورد"
        description={`سلام ${user.name}؛ این اعداد از داده‌های واقعی پایگاه داده خوانده می‌شوند. ${toFa(customerCount)} مشتری و ${toFa(usersCount)} کاربر در سیستم ثبت شده است.`}
      >
        <Link href="/" target="_blank" className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-4 text-xs font-semibold hover:border-ink">
          <ArrowUpRight className="size-4" aria-hidden="true" /> مشاهده سایت
        </Link>
        {can(user.role, "portfolio:write") && (
          <Link href="/admin/portfolio/new" className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] bg-signal px-4 text-xs font-semibold text-white hover:bg-signal-dark">
            <Plus className="size-4" aria-hidden="true" /> افزودن نمونه‌کار
          </Link>
        )}
      </AdminPageHeader>

      {/* Stat grid */}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="group block h-full rounded-[4px] border border-line bg-cream p-4 transition-all hover:border-ink hover:shadow-[var(--shadow-lift)]">
              <span className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-muted">{s.label}</span>
                <s.icon className="size-4 text-muted transition-colors group-hover:text-signal" aria-hidden="true" />
              </span>
              <span className="mt-2 block font-display text-3xl font-bold leading-none">{toFa(s.value)}</span>
              <span className="mt-2 block text-[0.68rem] leading-5 text-muted">{s.hint}</span>
            </Link>
          </li>
        ))}
      </ul>

      {/* Charts */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <section className="card-surface p-4 md:p-5 lg:col-span-7" aria-labelledby="chart-leads-title">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="chart-leads-title" className="font-display text-lg font-bold">سرنخ‌های ۷ روز اخیر</h2>
              <p className="mt-1 text-xs text-muted">تعداد درخواست‌های ثبت‌شده از فرم‌های تماس، مشاوره و شروع پروژه در هر روز</p>
            </div>
            <span className="chip">{toFa(weekTotal)} سرنخ</span>
          </div>
          <div className="mt-6 flex h-44 items-end gap-2 sm:gap-3" role="img" aria-label={`نمودار میله‌ای سرنخ‌های هفت روز اخیر؛ مجموع ${toFa(weekTotal)} سرنخ`}>
            {days.map((d) => (
              <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-[0.68rem] font-semibold text-ink-3">{toFa(d.count)}</span>
                <div className="flex w-full max-w-12 flex-1 items-end">
                  <div
                    className={`w-full rounded-t-[2px] transition-[height] ${d.count > 0 ? "bg-ink group-hover:bg-signal" : "bg-paper-3"}`}
                    style={{ height: `${Math.max(d.count > 0 ? 8 : 2, Math.round((d.count / maxDay) * 100))}%` }}
                  />
                </div>
                <span className="text-[0.65rem] text-muted">{d.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card-surface p-4 md:p-5 lg:col-span-5" aria-labelledby="chart-types-title">
          <h2 id="chart-types-title" className="font-display text-lg font-bold">ترکیب محصولات دیجیتال</h2>
          <p className="mt-1 text-xs text-muted">{toFa(totalProducts)} محصول در {toFa(typeRows.length)} نوع</p>
          {typeRows.length === 0 ? (
            <p className="mt-6 text-sm text-muted">هنوز محصولی ثبت نشده است.</p>
          ) : (
            <ul className="mt-5 space-y-3">
              {typeRows.sort((a, b) => b.value - a.value).map((r) => (
                <li key={r.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{r.label}</span>
                    <span className="text-muted">{toFa(r.value)}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-3">
                    <div className="h-full rounded-full bg-signal" style={{ width: `${Math.max(4, Math.round((r.value / maxType) * 100))}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {leadStatusRows.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-xs font-bold">وضعیت سرنخ‌ها</p>
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {leadStatusRows.map((r) => (
                  <li key={r.label} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 text-[0.68rem]">
                    <span className="size-2 rounded-full" style={{ backgroundColor: r.color }} aria-hidden="true" />
                    {r.label} <span className="font-bold">{toFa(r.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* Lists */}
      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <section className="card-surface min-w-0 p-4 md:p-5 xl:col-span-5" aria-labelledby="recent-products-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="recent-products-title" className="font-display text-lg font-bold">آخرین نمونه‌کارها</h2>
            <Link href="/admin/portfolio" className="text-xs font-semibold text-signal hover:underline">همه نمونه‌کارها</Link>
          </div>
          {recentProducts.length === 0 ? (
            <p className="mt-4 text-sm text-muted">هنوز محصولی ثبت نشده است.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recentProducts.map((p) => (
                <li key={p.id} className="py-3 first:pt-0 last:pb-0">
                  <Link href={`/admin/portfolio/${p.id}`} className="group flex items-center gap-3">
                    <span className="block h-14 w-20 shrink-0 overflow-hidden rounded-[3px] border border-line bg-paper-2">
                      {p.images[0] ? (
                        <img src={`/api/media/${p.images[0].mediaId}/file`} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-[0.6rem] text-muted">بدون تصویر</span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold group-hover:text-signal">{p.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.65rem] text-muted">
                        <span>{getProductTypeLabel(p.type)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateTime(p.updatedAt)}</span>
                      </span>
                    </span>
                    <StatusPill status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card-surface min-w-0 p-4 md:p-5 xl:col-span-4" aria-labelledby="recent-leads-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="recent-leads-title" className="font-display text-lg font-bold">آخرین سرنخ‌ها</h2>
            <Link href="/admin/leads" className="text-xs font-semibold text-signal hover:underline">مدیریت سرنخ‌ها</Link>
          </div>
          {recentLeads.length === 0 ? (
            <p className="mt-4 text-sm text-muted">هنوز سرنخی ثبت نشده است.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recentLeads.map((l) => {
                const st = LEAD_STATUSES.find((s) => s.value === l.status);
                const src = l.source === "consultation" ? "مشاوره" : l.source === "project" ? "شروع پروژه" : "تماس";
                return (
                  <li key={l.id} className="py-3 first:pt-0 last:pb-0">
                    <Link href={`/admin/leads/${l.id}`} className="group block">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold group-hover:text-signal">{l.name}</span>
                        <span className="shrink-0 rounded-full px-2 py-0.5 text-[0.62rem] font-semibold" style={{ backgroundColor: `${st?.color || "#6b7280"}18`, color: st?.color || "#6b7280" }}>{st?.label || l.status}</span>
                      </span>
                      <span className="mt-1 block truncate text-xs text-ink-3">{truncate(l.subject || l.message, 60)}</span>
                      <span className="mt-1 block text-[0.65rem] text-muted">{src} · {formatDateTime(l.createdAt)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card-surface min-w-0 p-4 md:p-5 xl:col-span-3" aria-labelledby="recent-activity-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="recent-activity-title" className="flex items-center gap-1.5 font-display text-lg font-bold"><Activity className="size-4" aria-hidden="true" /> فعالیت‌های اخیر</h2>
          </div>
          {recentActivity.length === 0 ? (
            <p className="mt-4 text-sm text-muted">فعالیتی ثبت نشده است.</p>
          ) : (
            <ol className="mt-4 space-y-3.5 border-s border-line ps-4">
              {recentActivity.map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute -start-[21px] top-1.5 size-2 rounded-full bg-signal ring-4 ring-paper" aria-hidden="true" />
                  <p className="text-xs leading-5 text-ink-3">{a.summary}</p>
                  <p className="mt-0.5 text-[0.65rem] text-muted">{a.user?.name || "سیستم"} · {formatDateTime(a.createdAt)}</p>
                </li>
              ))}
            </ol>
          )}
          {can(user.role, "activity:read") && (
            <Link href="/admin/activity" className="mt-4 inline-flex text-xs font-semibold text-signal hover:underline">مشاهده همه فعالیت‌ها</Link>
          )}
        </section>
      </div>
    </div>
  );
}
