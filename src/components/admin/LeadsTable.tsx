"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Inbox, Search } from "lucide-react";
import { LEAD_SOURCES, LEAD_STATUSES } from "@/lib/constants";
import { formatDateTime, toFa, truncate } from "@/lib/format";

export type LeadRow = {
  id: string;
  name: string;
  company: string | null;
  subject: string | null;
  message: string;
  email: string | null;
  phone: string | null;
  source: string;
  status: string;
  priority: string;
  budget: string | null;
  serviceInterest: string | null;
  ownerName: string | null;
  createdAt: string;
  nextFollowUpAt: string | null;
};

const SOURCE_LABEL: Record<string, string> = { contact: "تماس", consultation: "مشاوره", project: "شروع پروژه" };
const PRIORITY_LABEL: Record<string, { label: string; cls: string }> = {
  high: { label: "فوری", cls: "border-[#b42318]/30 bg-[#b42318]/10 text-[#8f1b12]" },
  normal: { label: "عادی", cls: "border-line bg-paper text-muted" },
  low: { label: "کم", cls: "border-line bg-paper text-muted" },
};

export function LeadsTable({ items, initialStatus, initialSource }: { items: LeadRow[]; initialStatus?: string; initialSource?: string }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(initialStatus && LEAD_STATUSES.some((s) => s.value === initialStatus) ? initialStatus : "all");
  const [source, setSource] = useState(initialSource && LEAD_SOURCES.some((s) => s.value === initialSource) ? initialSource : "all");

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { all: items.length };
    for (const l of items) map[l.status] = (map[l.status] || 0) + 1;
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((l) => {
      if (status !== "all" && l.status !== status) return false;
      if (source !== "all" && l.source !== source) return false;
      if (!term) return true;
      return [l.name, l.company, l.subject, l.email, l.phone, l.message].some((v) => (v || "").toLowerCase().includes(term));
    });
  }, [items, q, status, source]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="فیلتر وضعیت سرنخ">
        <button type="button" onClick={() => setStatus("all")} aria-pressed={status === "all"} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold ${status === "all" ? "border-ink bg-ink text-cream" : "border-line bg-cream text-ink-3 hover:border-ink"}`}>
          همه <span className={status === "all" ? "text-cream/70" : "text-muted"}>{toFa(items.length)}</span>
        </button>
        {LEAD_STATUSES.map((s) => (
          <button key={s.value} type="button" onClick={() => setStatus(s.value)} aria-pressed={status === s.value} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold ${status === s.value ? "border-ink bg-ink text-cream" : "border-line bg-cream text-ink-3 hover:border-ink"}`}>
            <span className="size-2 rounded-full" style={{ backgroundColor: s.color }} aria-hidden="true" />
            {s.label} <span className={status === s.value ? "text-cream/70" : "text-muted"}>{toFa(statusCounts[s.value] || 0)}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 rounded-[4px] border border-line bg-cream p-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="leads-search" className="sr-only">جست‌وجو در سرنخ‌ها</label>
          <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="leads-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو در نام، شرکت، ایمیل، تلفن یا متن…" className="input-base !bg-paper pe-9" />
        </div>
        <select aria-label="فیلتر منبع" value={source} onChange={(e) => setSource(e.target.value)} className="input-base !w-auto !bg-paper !py-2 text-xs">
          <option value="all">همه منابع</option>
          {LEAD_SOURCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-line bg-cream/60 px-6 py-12 text-center">
          <Inbox className="mx-auto size-7 text-muted" aria-hidden="true" />
          <p className="mt-3 font-display text-lg font-bold">سرنخی با این فیلترها پیدا نشد</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">فیلترها را تغییر دهید یا عبارت دیگری جست‌وجو کنید.</p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((l) => {
            const st = LEAD_STATUSES.find((s) => s.value === l.status);
            const pr = PRIORITY_LABEL[l.priority] || PRIORITY_LABEL.normal;
            return (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`} className="group block rounded-[4px] border border-line bg-paper p-4 transition-all hover:border-ink hover:shadow-[var(--shadow-lift)]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-bold group-hover:text-signal">
                        {l.name}
                        {l.company && <span className="text-xs font-normal text-muted">· {l.company}</span>}
                      </p>
                      <p className="mt-1 text-xs font-medium text-ink-3">{l.subject || l.serviceInterest || SOURCE_LABEL[l.source] || "درخواست"}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full border px-2 py-0.5 text-[0.62rem] font-semibold" style={{ backgroundColor: `${st?.color || "#6b7280"}14`, borderColor: `${st?.color || "#6b7280"}55`, color: st?.color || "#6b7280" }}>
                        {st?.label || l.status}
                      </span>
                      {l.priority !== "normal" && <span className={`rounded-full border px-2 py-0.5 text-[0.62rem] font-semibold ${pr.cls}`}>{pr.label}</span>}
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-6 text-muted">{truncate(l.message.replace(/\s+/g, " "), 140)}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.68rem] text-muted">
                    <span className="rounded-full bg-paper-2 px-2 py-0.5 font-medium text-ink-3">{SOURCE_LABEL[l.source] || l.source}</span>
                    <span>{formatDateTime(l.createdAt)}</span>
                    {l.phone && <span dir="ltr">{l.phone}</span>}
                    {l.budget && <span>بودجه: {l.budget}</span>}
                    {l.ownerName && <span>مسئول: {l.ownerName}</span>}
                    {l.nextFollowUpAt && (
                      <span className="inline-flex items-center gap-1 text-signal-dark"><CalendarClock className="size-3" aria-hidden="true" /> پیگیری: {formatDateTime(l.nextFollowUpAt)}</span>
                    )}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-[0.68rem] text-muted">{toFa(filtered.length)} سرنخ از {toFa(items.length)} مورد نمایش داده می‌شود.</p>
    </div>
  );
}
