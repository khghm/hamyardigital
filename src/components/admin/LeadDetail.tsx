"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, CheckCircle2, Loader2, Mail, Phone, Send, UserCheck, UserRound } from "lucide-react";
import { LEAD_STATUSES } from "@/lib/constants";
import { apiRequest, ApiClientError, extractErrorList } from "@/lib/client-api";
import { formatDateTime } from "@/lib/format";

export type LeadDetailNote = {
  id: string;
  type: string;
  content: string;
  outcome: string | null;
  userName: string;
  createdAt: string;
};

export type LeadDetailData = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  subject: string | null;
  message: string;
  source: string;
  serviceInterest: string | null;
  budget: string | null;
  status: string;
  priority: string;
  ownerId: string | null;
  nextFollowUpAt: string | null;
  createdAt: string;
  updatedAt: string;
};

const SOURCE_LABEL: Record<string, string> = { contact: "فرم تماس", consultation: "درخواست مشاوره", project: "درخواست شروع پروژه" };
const NOTE_TYPE_LABEL: Record<string, string> = { note: "یادداشت", call: "نتیجه تماس", followup: "پیگیری", status: "تغییر وضعیت" };
const NOTE_TYPE_STYLE: Record<string, string> = {
  note: "bg-ink/8 text-ink-3",
  call: "bg-cobalt/10 text-cobalt",
  followup: "bg-[#b26a00]/12 text-[#8a5200]",
  status: "bg-moss/12 text-moss",
};

function toDateInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function LeadDetail({
  lead: initialLead,
  notes: initialNotes,
  users,
  canWrite,
}: {
  lead: LeadDetailData;
  notes: LeadDetailNote[];
  users: { id: string; name: string; role: string }[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [lead, setLead] = useState(initialLead);
  const [notes, setNotes] = useState(initialNotes);
  const [status, setStatus] = useState(initialLead.status);
  const [priority, setPriority] = useState(initialLead.priority);
  const [ownerId, setOwnerId] = useState(initialLead.ownerId || "");
  const [followUp, setFollowUp] = useState(toDateInput(initialLead.nextFollowUpAt));
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [noteType, setNoteType] = useState("note");
  const [noteContent, setNoteContent] = useState("");
  const [noteOutcome, setNoteOutcome] = useState("");
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteError, setNoteError] = useState("");

  const [converting, setConverting] = useState(false);

  async function saveLead() {
    if (saving || !canWrite) return;
    setSaving(true);
    setError("");
    setNotice("");
    const prevStatus = lead.status;
    try {
      const data = await apiRequest<{ lead: { status: string; priority: string; ownerId: string | null; nextFollowUpAt: string | null; updatedAt: string } }>(`/api/admin/leads/${lead.id}`, {
        method: "PATCH",
        body: {
          status,
          priority,
          ownerId: ownerId || null,
          nextFollowUpAt: followUp ? new Date(`${followUp}T09:00:00`).toISOString() : null,
        },
      });
      setLead((prev) => ({ ...prev, ...data.lead }));
      setNotice("تغییرات سرنخ ذخیره شد.");
      if (data.lead.status !== prevStatus) {
        const label = LEAD_STATUSES.find((s) => s.value === data.lead.status)?.label || data.lead.status;
        setNotes((prev) => [
          { id: `tmp-${Date.now()}`, type: "status", content: `وضعیت سرنخ به «${label}» تغییر کرد.`, outcome: null, userName: "شما", createdAt: new Date().toISOString() },
          ...prev,
        ]);
        setStatus(data.lead.status);
      }
      router.refresh();
    } catch (err) {
      const list = err instanceof ApiClientError ? extractErrorList(err.details) : [];
      setError(list.length ? list.join(" ") : err instanceof Error ? err.message : "ذخیره ناموفق بود.");
    } finally {
      setSaving(false);
    }
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (noteBusy) return;
    if (noteContent.trim().length < 2) {
      setNoteError("متن یادداشت را وارد کنید.");
      return;
    }
    setNoteBusy(true);
    setNoteError("");
    try {
      const data = await apiRequest<{ note: LeadDetailNote }>(`/api/admin/leads/${lead.id}/notes`, {
        method: "POST",
        body: { type: noteType, content: noteContent.trim(), outcome: noteOutcome.trim() },
      });
      setNotes((prev) => [data.note, ...prev]);
      setNoteContent("");
      setNoteOutcome("");
      router.refresh();
    } catch (err) {
      setNoteError(err instanceof Error ? err.message : "ثبت یادداشت ناموفق بود.");
    } finally {
      setNoteBusy(false);
    }
  }

  async function convert() {
    if (converting) return;
    setConverting(true);
    setError("");
    setNotice("");
    try {
      const data = await apiRequest<{ customer: { id: string; name: string } }>(`/api/admin/leads/${lead.id}/convert`, { method: "POST" });
      setLead((prev) => ({ ...prev, status: "converted" }));
      setStatus("converted");
      setNotes((prev) => [
        { id: `tmp-${Date.now()}`, type: "status", content: `سرنخ به مشتری «${data.customer.name}» تبدیل شد.`, outcome: null, userName: "شما", createdAt: new Date().toISOString() },
        ...prev,
      ]);
      setNotice(`سرنخ به مشتری «${data.customer.name}» تبدیل شد.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تبدیل ناموفق بود.");
    } finally {
      setConverting(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <div className="space-y-5 xl:col-span-8">
        {notice && (
          <div role="status" className="flex items-center gap-2 rounded-[4px] border border-moss/35 bg-moss/[0.08] px-4 py-2.5 text-xs text-moss">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> {notice}
          </div>
        )}
        {error && <div role="alert" className="rounded-[4px] border border-[#b42318]/30 bg-[#b42318]/[0.06] px-4 py-2.5 text-xs leading-6 text-[#8f1b12]">{error}</div>}

        <section className="card-surface p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow">پیام دریافتی</p>
              <h2 className="mt-2 font-display text-xl font-bold">{lead.subject || lead.serviceInterest || SOURCE_LABEL[lead.source] || "درخواست"}</h2>
              <p className="mt-1 text-[0.7rem] text-muted">{SOURCE_LABEL[lead.source] || lead.source} · {formatDateTime(lead.createdAt)}</p>
            </div>
            <span className="rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold" style={{ backgroundColor: `${LEAD_STATUSES.find((s) => s.value === lead.status)?.color || "#6b7280"}14`, borderColor: `${LEAD_STATUSES.find((s) => s.value === lead.status)?.color || "#6b7280"}55`, color: LEAD_STATUSES.find((s) => s.value === lead.status)?.color || "#6b7280" }}>
              {LEAD_STATUSES.find((s) => s.value === lead.status)?.label || lead.status}
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[3px] border border-line bg-cream px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[0.65rem] text-muted"><UserRound className="size-3" aria-hidden="true" /> نام</p>
              <p className="mt-0.5 text-sm font-semibold">{lead.name}</p>
            </div>
            <div className="rounded-[3px] border border-line bg-cream px-3 py-2.5">
              <p className="text-[0.65rem] text-muted">شرکت / برند</p>
              <p className="mt-0.5 text-sm font-semibold">{lead.company || "—"}</p>
            </div>
            <div className="rounded-[3px] border border-line bg-cream px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[0.65rem] text-muted"><Phone className="size-3" aria-hidden="true" /> تلفن</p>
              {lead.phone ? (
                <a href={`tel:${lead.phone.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))}`} dir="ltr" className="mt-0.5 inline-block text-sm font-semibold text-ink hover:text-signal">{lead.phone}</a>
              ) : (
                <p className="mt-0.5 text-sm font-semibold">—</p>
              )}
            </div>
            <div className="rounded-[3px] border border-line bg-cream px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[0.65rem] text-muted"><Mail className="size-3" aria-hidden="true" /> ایمیل</p>
              {lead.email ? (
                <a href={`mailto:${lead.email}`} dir="ltr" className="mt-0.5 inline-block truncate text-sm font-semibold text-ink hover:text-signal">{lead.email}</a>
              ) : (
                <p className="mt-0.5 text-sm font-semibold">—</p>
              )}
            </div>
            {(lead.serviceInterest || lead.budget) && (
              <div className="rounded-[3px] border border-line bg-cream px-3 py-2.5 sm:col-span-2">
                <p className="text-[0.65rem] text-muted">خدمت مورد علاقه و بودجه</p>
                <p className="mt-0.5 text-sm font-semibold">{[lead.serviceInterest, lead.budget ? `بودجه: ${lead.budget}` : null].filter(Boolean).join(" · ")}</p>
              </div>
            )}
          </div>

          <div className="mt-4">
            <p className="text-xs font-bold">متن پیام</p>
            <p className="mt-2 whitespace-pre-line rounded-[3px] border border-line bg-cream px-4 py-3 text-sm leading-8 text-ink-3">{lead.message}</p>
          </div>
        </section>

        <section className="card-surface p-4 md:p-5">
          <h2 className="font-display text-lg font-bold">تاریخچه تعاملات</h2>
          {canWrite && (
            <form onSubmit={addNote} className="mt-4 rounded-[4px] border border-line bg-cream p-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="note-type" className="label-base">نوع تعامل</label>
                  <select id="note-type" value={noteType} onChange={(e) => setNoteType(e.target.value)} className="input-base !bg-paper">
                    <option value="note">یادداشت</option>
                    <option value="call">نتیجه تماس</option>
                    <option value="followup">پیگیری</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="note-outcome" className="label-base">نتیجه (اختیاری)</label>
                  <input id="note-outcome" value={noteOutcome} onChange={(e) => setNoteOutcome(e.target.value)} maxLength={200} placeholder="مثلاً: جلسه هماهنگ شد" className="input-base !bg-paper" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="note-content" className="label-base">متن یادداشت</label>
                  <textarea id="note-content" value={noteContent} onChange={(e) => setNoteContent(e.target.value)} rows={3} maxLength={2000} placeholder="خلاصه گفت‌وگو، نیاز مشتری یا اقدام بعدی…" className="input-base resize-y !bg-paper" />
                </div>
              </div>
              {noteError && <p role="alert" className="mt-2 text-xs text-[#b42318]">{noteError}</p>}
              <div className="mt-3 flex justify-end">
                <button type="submit" disabled={noteBusy} className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal disabled:opacity-50">
                  {noteBusy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Send className="size-3.5" aria-hidden="true" />} ثبت در تاریخچه
                </button>
              </div>
            </form>
          )}

          {notes.length === 0 ? (
            <p className="mt-4 rounded-[3px] border border-dashed border-line px-4 py-6 text-center text-xs text-muted">هنوز تعاملی ثبت نشده است.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {notes.map((n) => (
                <li key={n.id} className="rounded-[4px] border border-line bg-paper p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[0.64rem] font-semibold ${NOTE_TYPE_STYLE[n.type] || NOTE_TYPE_STYLE.note}`}>{NOTE_TYPE_LABEL[n.type] || n.type}</span>
                    <span className="text-[0.65rem] text-muted">{n.userName} · {formatDateTime(n.createdAt)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-7 text-ink-3">{n.content}</p>
                  {n.outcome && <p className="mt-1.5 text-xs text-moss">نتیجه: {n.outcome}</p>}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="space-y-5 xl:col-span-4">
        <section className="card-surface p-4 md:p-5">
          <h2 className="font-display text-lg font-bold">مدیریت سرنخ</h2>
          {!canWrite && <p className="mt-2 rounded-[3px] bg-paper-2 px-3 py-2 text-xs leading-6 text-muted">نقش شما فقط اجازه مشاهده دارد.</p>}
          <div className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="lead-status" className="label-base">وضعیت</label>
              <select id="lead-status" value={status} onChange={(e) => setStatus(e.target.value)} disabled={!canWrite} className="input-base">
                {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="lead-priority" className="label-base">اولویت</label>
              <select id="lead-priority" value={priority} onChange={(e) => setPriority(e.target.value)} disabled={!canWrite} className="input-base">
                <option value="low">کم</option>
                <option value="normal">عادی</option>
                <option value="high">فوری</option>
              </select>
            </div>
            <div>
              <label htmlFor="lead-owner" className="label-base">مسئول پیگیری</label>
              <select id="lead-owner" value={ownerId} onChange={(e) => setOwnerId(e.target.value)} disabled={!canWrite} className="input-base">
                <option value="">بدون مسئول</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="lead-followup" className="label-base">تاریخ پیگیری بعدی</label>
              <input id="lead-followup" type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} disabled={!canWrite} className="input-base" />
              {lead.nextFollowUpAt && (
                <p className="mt-1.5 inline-flex items-center gap-1 text-[0.68rem] text-muted"><CalendarClock className="size-3" aria-hidden="true" /> ثبت‌شده: {formatDateTime(lead.nextFollowUpAt)}</p>
              )}
            </div>
            {canWrite && (
              <button type="button" onClick={saveLead} disabled={saving} className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal disabled:opacity-50">
                {saving && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />} ذخیره تغییرات
              </button>
            )}
          </div>
        </section>

        {canWrite && lead.status !== "converted" && (
          <section className="card-surface p-4 md:p-5">
            <h2 className="font-display text-lg font-bold">تبدیل به مشتری</h2>
            <p className="mt-1.5 text-xs leading-6 text-muted">اگر سرنخ واجد شرایط است، با یک کلیک به فهرست مشتریان اضافه می‌شود. اگر مشتری با همین ایمیل یا تلفن از قبل وجود داشته باشد، به همان مشتری متصل می‌شود.</p>
            <button type="button" onClick={convert} disabled={converting} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-[2px] border border-moss bg-moss px-4 text-xs font-semibold text-cream hover:bg-ink disabled:opacity-50">
              {converting ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <UserCheck className="size-4" aria-hidden="true" />} تبدیل به مشتری
            </button>
            <Link href="/admin/customers" className="mt-2 inline-flex text-[0.7rem] font-medium text-muted hover:text-ink">مشاهده فهرست مشتریان</Link>
          </section>
        )}

        <section className="rounded-[4px] border border-line bg-cream p-4 text-[0.7rem] leading-6 text-muted">
          <p><strong className="text-ink-3">شناسه سرنخ:</strong> <span className="font-mono" dir="ltr">{lead.id}</span></p>
          <p className="mt-1">آخرین به‌روزرسانی: {formatDateTime(lead.updatedAt)}</p>
          <p className="mt-1">ارسال ایمیل یا پیامک خودکار در این نسخه فعال نیست؛ پیگیری به‌صورت دستی انجام می‌شود.</p>
        </section>
      </div>
    </div>
  );
}
