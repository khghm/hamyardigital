"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, ArrowDown, ArrowUp, CheckCircle2, ExternalLink, Pencil, Plus, Search, Send, Trash2, Undo2, X } from "lucide-react";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { StatusPill } from "@/components/admin/ui";
import { apiRequest, ApiClientError, extractErrorList } from "@/lib/client-api";
import { PRODUCT_ORIGINS, PRODUCT_TYPES } from "@/lib/constants";
import { getOriginLabel } from "@/lib/portfolio";
import { formatDateTime, toFa } from "@/lib/format";

export type PortfolioRow = {
  id: string;
  title: string;
  slug: string;
  type: string;
  origin: string;
  status: string;
  industryName: string | null;
  coverMediaId: string | null;
  imageCount: number;
  featured: boolean;
  updatedAt: string;
};

export function PortfolioTable({
  initialItems,
  canWrite,
  initialStatus = "all",
  initialType = "all",
  initialOrigin = "all",
}: {
  initialItems: PortfolioRow[];
  canWrite: boolean;
  initialStatus?: string;
  initialType?: string;
  initialOrigin?: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<PortfolioRow[]>(initialItems);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [type, setType] = useState(initialType);
  const [origin, setOrigin] = useState(initialOrigin);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Keep the local list in sync when the server component refreshes (status changes, reorder conflicts, ...).
  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((p) => {
      if (status !== "all" && p.status !== status) return false;
      if (type !== "all" && p.type !== type) return false;
      if (origin !== "all" && p.origin !== origin) return false;
      if (!term) return true;
      return p.title.toLowerCase().includes(term) || p.slug.toLowerCase().includes(term) || (p.industryName || "").toLowerCase().includes(term);
    });
  }, [items, q, status, type, origin]);

  const orderIndexById = useMemo(() => new Map(items.map((it, i) => [it.id, i])), [items]);
  const isFiltered = q.trim() !== "" || status !== "all" || type !== "all" || origin !== "all";
  const reorderLocked = isFiltered || reordering;

  const counts = useMemo(
    () => ({
      all: items.length,
      published: items.filter((p) => p.status === "published").length,
      draft: items.filter((p) => p.status === "draft").length,
      archived: items.filter((p) => p.status === "archived").length,
    }),
    [items],
  );

  function updateRow(id: string, patch: Partial<PortfolioRow>) {
    setItems((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  async function move(p: PortfolioRow, dir: -1 | 1) {
    if (reordering || isFiltered) return;
    const from = items.findIndex((it) => it.id === p.id);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= items.length) return;
    const previous = items;
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    setItems(next);
    setReordering(true);
    setError("");
    setNotice("");
    try {
      await apiRequest("/api/admin/portfolio/reorder", { method: "POST", body: { ids: next.map((it) => it.id) } });
      setNotice(`«${p.title}» به ${dir < 0 ? "بالا" : "پایین"} منتقل شد و ترتیب نمایش به‌روزرسانی شد.`);
      router.refresh();
    } catch (err) {
      setItems(previous);
      setError(err instanceof Error ? err.message : "تغییر ترتیب ناموفق بود.");
      router.refresh();
    } finally {
      setReordering(false);
    }
  }

  async function publish(p: PortfolioRow) {
    if (busyId) return;
    setBusyId(p.id);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/portfolio/${p.id}/publish`, { method: "POST" });
      updateRow(p.id, { status: "published" });
      setNotice(`«${p.title}» منتشر شد و در سایت عمومی نمایش داده می‌شود.`);
      router.refresh();
    } catch (err) {
      const list = err instanceof ApiClientError ? extractErrorList(err.details) : [];
      setError(list.length ? `انتشار «${p.title}» ممکن نیست: ${list.join(" ")}` : err instanceof Error ? err.message : "انتشار ناموفق بود.");
    } finally {
      setBusyId(null);
    }
  }

  async function changeStatus(p: PortfolioRow, next: "draft" | "archived") {
    if (busyId) return;
    setBusyId(p.id);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/admin/portfolio/${p.id}/status`, { method: "POST", body: { status: next } });
      updateRow(p.id, { status: next });
      setNotice(next === "archived" ? `«${p.title}» بایگانی شد.` : `انتشار «${p.title}» لغو شد و به پیش‌نویس برگشت.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تغییر وضعیت ناموفق بود.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(p: PortfolioRow) {
    try {
      await apiRequest(`/api/admin/portfolio/${p.id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((it) => it.id !== p.id));
      setNotice(`«${p.title}» حذف شد.`);
      router.refresh();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "حذف ناموفق بود.");
    }
  }

  return (
    <div>
      {notice && (
        <div role="status" className="mb-4 flex items-center gap-2 rounded-[4px] border border-moss/35 bg-moss/[0.08] px-4 py-2.5 text-xs text-moss">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> {notice}
          <button type="button" onClick={() => setNotice("")} className="ms-auto rounded p-1 hover:bg-moss/10" aria-label="بستن پیام"><X className="size-3.5" aria-hidden="true" /></button>
        </div>
      )}
      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-[4px] border border-[#b42318]/30 bg-[#b42318]/[0.06] px-4 py-2.5 text-xs leading-6 text-[#8f1b12]">
          <span className="min-w-0 flex-1">{error}</span>
          <button type="button" onClick={() => setError("")} className="rounded p-1 hover:bg-[#b42318]/10" aria-label="بستن پیام"><X className="size-3.5" aria-hidden="true" /></button>
        </div>
      )}

      {/* Status tabs */}
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="فیلتر وضعیت">
        {[
          { value: "all", label: "همه", count: counts.all },
          { value: "published", label: "منتشرشده", count: counts.published },
          { value: "draft", label: "پیش‌نویس", count: counts.draft },
          { value: "archived", label: "بایگانی", count: counts.archived },
        ].map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={status === t.value}
            onClick={() => setStatus(t.value)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
              status === t.value ? "border-ink bg-ink text-cream" : "border-line bg-cream text-ink-3 hover:border-ink"
            }`}
          >
            {t.label} <span className={status === t.value ? "text-cream/70" : "text-muted"}>{toFa(t.count)}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 rounded-[4px] border border-line bg-cream p-3 md:flex-row md:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="portfolio-search" className="sr-only">جست‌وجو در نمونه‌کارها</label>
          <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="portfolio-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو در عنوان، نامک یا صنعت…" className="input-base !bg-paper pe-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="فیلتر نوع محصول" value={type} onChange={(e) => setType(e.target.value)} className="input-base !w-auto !bg-paper !py-2 text-xs">
            <option value="all">همه انواع</option>
            {PRODUCT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <select aria-label="فیلتر منشأ پروژه" value={origin} onChange={(e) => setOrigin(e.target.value)} className="input-base !w-auto !bg-paper !py-2 text-xs">
            <option value="all">همه منشأها</option>
            {PRODUCT_ORIGINS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {canWrite && (
            <Link href="/admin/portfolio/new" className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] bg-signal px-4 text-xs font-semibold text-white hover:bg-signal-dark">
              <Plus className="size-4" aria-hidden="true" /> نمونه‌کار جدید
            </Link>
          )}
        </div>
      </div>

      {canWrite && isFiltered && (
        <p className="mb-3 rounded-[3px] border border-line bg-cream px-3 py-2 text-[0.68rem] leading-5 text-muted">
          برای تغییر ترتیب نمایش، فیلترها و جست‌وجو را پاک کنید.
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-line bg-cream/60 px-6 py-12 text-center">
          <p className="font-display text-lg font-bold">موردی پیدا نشد</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">فیلترها را تغییر دهید یا نمونه‌کار جدیدی ایجاد کنید.</p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((p) => {
            const orderIndex = orderIndexById.get(p.id) ?? 0;
            return (
            <li key={p.id} className="rounded-[4px] border border-line bg-paper p-3 transition-colors hover:border-ink/40">
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                {canWrite && (
                  <div className="flex shrink-0 items-center gap-1 md:flex-col" role="group" aria-label={`جابه‌جایی ترتیب «${p.title}»`}>
                    <button
                      type="button"
                      onClick={() => move(p, -1)}
                      disabled={reorderLocked || orderIndex === 0}
                      title={isFiltered ? "برای تغییر ترتیب، فیلترها و جست‌وجو را پاک کنید" : "انتقال به بالا"}
                      aria-label={`انتقال «${p.title}» به بالا`}
                      className="grid size-8 place-items-center rounded-[2px] border border-line bg-cream text-ink-3 transition-colors hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowUp className="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(p, 1)}
                      disabled={reorderLocked || orderIndex === items.length - 1}
                      title={isFiltered ? "برای تغییر ترتیب، فیلترها و جست‌وجو را پاک کنید" : "انتقال به پایین"}
                      aria-label={`انتقال «${p.title}» به پایین`}
                      className="grid size-8 place-items-center rounded-[2px] border border-line bg-cream text-ink-3 transition-colors hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowDown className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="block h-16 w-24 shrink-0 overflow-hidden rounded-[3px] border border-line bg-paper-2">
                    {p.coverMediaId ? (
                      <img src={`/api/media/${p.coverMediaId}/file`} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-[0.6rem] text-muted">بدون تصویر</span>
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link href={`/admin/portfolio/${p.id}`} className="truncate text-sm font-bold hover:text-signal">{p.title}</Link>
                      {p.featured && <span className="rounded-full border border-signal/35 bg-signal/10 px-2 py-0.5 text-[0.6rem] font-semibold text-signal-dark">منتخب</span>}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.68rem] text-muted">
                      <span className="font-semibold text-ink-3">ترتیب {toFa(orderIndex + 1)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{PRODUCT_TYPES.find((t) => t.value === p.type)?.label || p.type}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getOriginLabel(p.origin)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.industryName || "بدون صنعت"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{toFa(p.imageCount)} تصویر</span>
                    </p>
                    <p className="mt-1 text-[0.65rem] text-muted" dir="ltr">/portfolio/{p.slug}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  <div className="flex flex-col items-start gap-1 md:items-end">
                    <StatusPill status={p.status} />
                    <span className="text-[0.62rem] text-muted">{formatDateTime(p.updatedAt)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {canWrite && (
                      <Link href={`/admin/portfolio/${p.id}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-[0.7rem] font-semibold hover:border-ink">
                        <Pencil className="size-3.5" aria-hidden="true" /> ویرایش
                      </Link>
                    )}
                    {p.status === "published" && (
                      <Link href={`/portfolio/${p.slug}`} target="_blank" className="grid size-9 place-items-center rounded-[2px] border border-line bg-cream hover:border-ink" title="مشاهده در سایت" aria-label="مشاهده در سایت">
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </Link>
                    )}
                    {canWrite && p.status !== "published" && (
                      <button type="button" onClick={() => publish(p)} disabled={busyId === p.id} className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] bg-ink px-3 text-[0.7rem] font-semibold text-cream hover:bg-signal disabled:opacity-50">
                        <Send className="size-3.5" aria-hidden="true" /> {busyId === p.id ? "…" : "انتشار"}
                      </button>
                    )}
                    {canWrite && p.status === "published" && (
                      <button type="button" onClick={() => changeStatus(p, "draft")} disabled={busyId === p.id} className="grid size-9 place-items-center rounded-[2px] border border-line bg-cream hover:border-ink disabled:opacity-50" title="لغو انتشار" aria-label="لغو انتشار">
                        <Undo2 className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {canWrite && p.status !== "archived" && (
                      <button type="button" onClick={() => changeStatus(p, "archived")} disabled={busyId === p.id} className="grid size-9 place-items-center rounded-[2px] border border-line bg-cream hover:border-ink disabled:opacity-50" title="بایگانی" aria-label="بایگانی">
                        <Archive className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {canWrite && (
                      <ConfirmButton
                        title="حذف نمونه‌کار"
                        description={`«${p.title}» و اتصال تصاویر آن حذف می‌شود. فایل‌های رسانه در کتابخانه باقی می‌مانند.`}
                        confirmLabel="حذف قطعی"
                        onConfirm={() => remove(p)}
                        trigger={<Trash2 className="size-3.5" aria-hidden="true" />}
                        triggerClassName="grid size-9 place-items-center rounded-[2px] border border-[#b42318]/25 text-[#b42318] hover:bg-[#b42318]/[0.06]"
                      />
                    )}
                  </div>
                </div>
              </div>
            </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-[0.68rem] text-muted">{toFa(filtered.length)} مورد از {toFa(items.length)} محصول دیجیتال نمایش داده می‌شود{!canWrite ? " · دسترسی شما فقط مشاهده است" : ""}</p>
    </div>
  );
}
