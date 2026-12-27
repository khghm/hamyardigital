"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ImagePlus, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Modal } from "@/components/admin/Modal";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";
import { Field } from "@/components/admin/ui";
import { apiRequest, ApiClientError, errorDetailsToMap, extractErrorList } from "@/lib/client-api";
import { formatDate, formatDateTime, toFa, truncate } from "@/lib/format";

export type CrudFieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "number" | "checkbox" | "select" | "list" | "pairs" | "media" | "password" | "date";
  options?: { value: string; label: string }[];
  hint?: string;
  placeholder?: string;
  required?: boolean;
  full?: boolean;
  rows?: number;
  ltr?: boolean;
  createOnly?: boolean;
  editOnly?: boolean;
  nullable?: boolean;
  maxLength?: number;
};

export type CrudColumnDef = {
  key: string;
  label: string;
  type?: "text" | "bool" | "date" | "datetime" | "number" | "chip" | "image" | "muted" | "status";
  trueLabel?: string;
  falseLabel?: string;
  max?: number;
};

export type CrudItem = Record<string, unknown>;

type Props = {
  resource: string;
  itemKey: string;
  items: CrudItem[];
  columns: CrudColumnDef[];
  fields: CrudFieldDef[];
  canWrite: boolean;
  entityLabel: string;
  titleKey?: string;
  searchKeys?: string[];
  searchPlaceholder?: string;
  idKey?: string;
  defaults?: CrudItem;
  createLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  headerActions?: ReactNode;
};

type Row = Record<string, unknown>;

function toFormValues(fields: CrudFieldDef[], item: CrudItem | null, defaults: CrudItem): Row {
  const out: Row = {};
  for (const f of fields) {
    const raw = item && item[f.name] !== undefined ? item[f.name] : defaults[f.name];
    if (f.type === "list") {
      out[f.name] = Array.isArray(raw) ? raw.join("\n") : typeof raw === "string" ? raw : "";
    } else if (f.type === "pairs") {
      if (Array.isArray(raw)) {
        out[f.name] = (raw as { title?: string; description?: string }[]).map((p) => `${p.title || ""} | ${p.description || ""}`).join("\n");
      } else out[f.name] = "";
    } else if (f.type === "checkbox") {
      out[f.name] = Boolean(raw);
    } else if (f.type === "date") {
      out[f.name] = typeof raw === "string" && raw ? raw.slice(0, 10) : "";
    } else if (f.type === "media") {
      out[f.name] = typeof raw === "string" ? raw : "";
    } else if (f.type === "password") {
      out[f.name] = "";
    } else if (raw === null || raw === undefined) {
      out[f.name] = "";
    } else {
      out[f.name] = String(raw);
    }
  }
  return out;
}

function buildPayload(fields: CrudFieldDef[], values: Row, isEdit: boolean): Row {
  const payload: Row = {};
  for (const f of fields) {
    if (f.createOnly && isEdit) continue;
    if (f.editOnly && !isEdit) continue;
    const raw = values[f.name];
    if (f.type === "list") {
      payload[f.name] = String(raw || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    } else if (f.type === "pairs") {
      payload[f.name] = String(raw || "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [title, ...rest] = line.split("|");
          return { title: title.trim(), description: rest.join("|").trim() };
        })
        .filter((p) => p.title);
    } else if (f.type === "checkbox") {
      payload[f.name] = Boolean(raw);
    } else if (f.type === "number") {
      payload[f.name] = String(raw ?? "").trim() === "" ? 0 : Number(raw);
    } else if (f.type === "media") {
      payload[f.name] = raw ? String(raw) : null;
    } else if (f.type === "date") {
      payload[f.name] = raw ? new Date(String(raw)).toISOString() : null;
    } else if (f.type === "password") {
      const str = String(raw || "");
      if (str.trim()) payload[f.name] = str;
    } else {
      const str = String(raw ?? "").trim();
      payload[f.name] = str === "" && f.nullable ? null : str;
    }
  }
  return payload;
}

export function CrudManager({
  resource,
  itemKey,
  items: initialItems,
  columns,
  fields,
  canWrite,
  entityLabel,
  titleKey = "title",
  searchKeys = [],
  searchPlaceholder = "جست‌وجو…",
  idKey = "id",
  defaults = {},
  createLabel,
  emptyTitle,
  emptyDescription,
  headerActions,
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState<CrudItem[]>(initialItems);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<CrudItem | "new" | null>(null);
  const [values, setValues] = useState<Row>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [pickerField, setPickerField] = useState<string | null>(null);

  const isEdit = editing !== null && editing !== "new";
  const isOpen = editing !== null;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return items;
    const keys = searchKeys.length ? searchKeys : [titleKey];
    return items.filter((it) =>
      keys.some((k) => {
        const v = it[k];
        if (Array.isArray(v)) return v.join(" ").toLowerCase().includes(term);
        return String(v ?? "").toLowerCase().includes(term);
      }),
    );
  }, [items, query, searchKeys, titleKey]);

  function openNew() {
    setValues(toFormValues(fields, null, defaults));
    setFieldErrors({});
    setErrors([]);
    setEditing("new");
  }

  function openEdit(item: CrudItem) {
    setValues(toFormValues(fields, item, defaults));
    setFieldErrors({});
    setErrors([]);
    setEditing(item);
  }

  function close() {
    if (busy) return;
    setEditing(null);
    setPickerField(null);
  }

  function setValue(name: string, value: unknown) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    setErrors([]);
    setFieldErrors({});
    try {
      const payload = buildPayload(fields, values, isEdit);
      if (isEdit) {
        const id = String((editing as CrudItem)[idKey]);
        const data = await apiRequest<Record<string, CrudItem>>(`/api/admin/${resource}/${id}`, { method: "PATCH", body: payload });
        const updated = data[itemKey];
        setItems((prev) => prev.map((it) => (String(it[idKey]) === id ? { ...it, ...updated } : it)));
        setNotice(`${entityLabel} با موفقیت به‌روزرسانی شد.`);
      } else {
        const data = await apiRequest<Record<string, CrudItem>>(`/api/admin/${resource}`, { method: "POST", body: payload });
        const created = data[itemKey];
        setItems((prev) => [created, ...prev]);
        setNotice(`${entityLabel} جدید ایجاد شد.`);
      }
      setEditing(null);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.details) {
        setFieldErrors(errorDetailsToMap(err.details));
        const list = extractErrorList(err.details);
        if (list.length) setErrors(list);
        else setErrors([err.message]);
      } else {
        setErrors([err instanceof Error ? err.message : "خطا در ذخیره اطلاعات."]);
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: CrudItem) {
    const id = String(item[idKey]);
    try {
      await apiRequest(`/api/admin/${resource}/${id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((it) => String(it[idKey]) !== id));
      setEditing(null);
      setNotice(`${entityLabel} حذف شد.`);
      router.refresh();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "حذف ناموفق بود.");
    }
  }

  function renderCell(item: CrudItem, col: CrudColumnDef) {
    const value = item[col.key];
    switch (col.type) {
      case "bool":
        return (
          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[0.66rem] font-semibold ${value ? "border-[#1e7b34]/25 bg-[#1e7b34]/10 text-[#1e7b34]" : "border-[#6b7280]/25 bg-[#6b7280]/10 text-[#4b5563]"}`}>
            {value ? col.trueLabel || "فعال" : col.falseLabel || "غیرفعال"}
          </span>
        );
      case "chip":
        return <span className="chip">{String(value ?? "—")}</span>;
      case "date":
        return <span className="whitespace-nowrap">{formatDate(typeof value === "string" || value instanceof Date ? value : null)}</span>;
      case "datetime":
        return <span className="whitespace-nowrap">{formatDateTime(typeof value === "string" || value instanceof Date ? value : null)}</span>;
      case "number":
        return <span>{toFa(Number(value) || 0)}</span>;
      case "image":
        return value ? (
          <span className="block h-11 w-16 overflow-hidden rounded-[2px] border border-line bg-paper-2">
            <img src={`/api/media/${String(value)}/file`} alt="" className="h-full w-full object-cover" loading="lazy" />
          </span>
        ) : (
          <span className="grid h-11 w-16 place-items-center rounded-[2px] border border-dashed border-line text-[0.6rem] text-muted">بدون تصویر</span>
        );
      case "status":
        return (
          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[0.66rem] font-semibold ${value === "published" ? "border-[#1e7b34]/25 bg-[#1e7b34]/10 text-[#1e7b34]" : "border-[#6b7280]/25 bg-[#6b7280]/10 text-[#4b5563]"}`}>
            {value === "published" ? "منتشرشده" : "پیش‌نویس"}
          </span>
        );
      case "muted":
        return <span className="text-muted">{truncate(String(value ?? "—"), col.max || 60)}</span>;
      default:
        return <span className="font-medium">{truncate(String(value ?? "—"), col.max || 80)}</span>;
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

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor={`crud-search-${resource}`} className="sr-only">جست‌وجو در {entityLabel}</label>
          <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id={`crud-search-${resource}`} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={searchPlaceholder} className="input-base !bg-cream pe-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {headerActions}
          {canWrite && (
            <button type="button" onClick={openNew} className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] bg-signal px-4 text-xs font-semibold text-white hover:bg-signal-dark">
              <Plus className="size-4" aria-hidden="true" /> {createLabel || `${entityLabel} جدید`}
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-line bg-cream/60 px-6 py-12 text-center">
          <p className="font-display text-lg font-bold">{emptyTitle || (query ? "موردی پیدا نشد" : `هنوز ${entityLabel}ی ثبت نشده است`)}</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">{emptyDescription || (query ? "عبارت دیگری را جست‌وجو کنید." : "برای شروع یک مورد جدید ایجاد کنید.")}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[4px] border border-line bg-paper">
          <table className="w-full min-w-[680px] border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-line bg-cream text-[0.68rem] text-muted">
                {columns.map((c) => (
                  <th key={c.key} scope="col" className="px-3 py-2.5 text-start font-semibold whitespace-nowrap">{c.label}</th>
                ))}
                {canWrite && <th scope="col" className="px-3 py-2.5 text-start font-semibold">عملیات</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={String(item[idKey])} className="border-b border-line/70 last:border-0 hover:bg-cream/60">
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-2.5 align-middle">{renderCell(item, c)}</td>
                  ))}
                  {canWrite && (
                    <td className="px-3 py-2.5 align-middle">
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => openEdit(item)} className="inline-flex min-h-8 items-center gap-1 rounded-[2px] border border-line bg-cream px-2.5 text-[0.7rem] font-semibold hover:border-ink">
                          <Pencil className="size-3" aria-hidden="true" /> ویرایش
                        </button>
                        <ConfirmButton
                          title={`حذف ${entityLabel}`}
                          description={`«${truncate(String(item[titleKey] ?? item.name ?? ""), 80)}» برای همیشه حذف می‌شود. در صورت استفاده در بخش‌های دیگر، ابتدا آن ارجاع‌ها را بردارید.`}
                          confirmLabel="حذف قطعی"
                          onConfirm={() => remove(item)}
                          trigger={<><Trash2 className="size-3" aria-hidden="true" /> حذف</>}
                          triggerClassName="inline-flex min-h-8 items-center gap-1 rounded-[2px] border border-[#b42318]/30 bg-cream px-2.5 text-[0.7rem] font-semibold text-[#b42318] hover:bg-[#b42318]/[0.06]"
                        />
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2.5 text-[0.68rem] text-muted">{toFa(filtered.length)} مورد از {toFa(items.length)} مورد نمایش داده می‌شود{!canWrite ? " · دسترسی شما فقط مشاهده است" : ""}</p>

      {/* Editor modal */}
      <Modal
        open={isOpen}
        onClose={close}
        title={isEdit ? `ویرایش ${entityLabel}` : `${entityLabel} جدید`}
        description={isEdit ? "تغییرات پس از ذخیره بلافاصله در سایت اعمال می‌شود." : undefined}
        size="lg"
        footer={
          canWrite && (
            <>
              {isEdit && editing !== null && (
                <div className="me-auto">
                  <ConfirmButton
                    title={`حذف ${entityLabel}`}
                    description="این مورد برای همیشه حذف می‌شود. در صورت استفاده در بخش‌های دیگر، ابتدا آن ارجاع‌ها را بردارید."
                    confirmLabel="حذف قطعی"
                    onConfirm={() => remove(editing as CrudItem)}
                    trigger={<><Trash2 className="size-3.5" aria-hidden="true" /> حذف</>}
                    triggerClassName="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-[#b42318]/30 px-3 text-xs font-semibold text-[#b42318] hover:bg-[#b42318]/[0.06]"
                  />
                </div>
              )}
              <button type="button" onClick={close} disabled={busy} className="inline-flex min-h-10 items-center rounded-[2px] border border-line bg-cream px-4 text-xs font-semibold hover:border-ink disabled:opacity-50">انصراف</button>
              <button type="button" onClick={save} disabled={busy} className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal disabled:opacity-50">
                {busy && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
                {isEdit ? "ذخیره تغییرات" : "ایجاد و ذخیره"}
              </button>
            </>
          )
        }
      >
        {errors.length > 0 && (
          <div role="alert" className="mb-4 rounded-[3px] border border-[#b42318]/30 bg-[#b42318]/[0.06] px-3 py-2.5">
            <ul className="space-y-1 text-xs leading-6 text-[#8f1b12]">
              {errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => {
            if (f.createOnly && isEdit) return null;
            if (f.editOnly && !isEdit) return null;
            const id = `crud-${resource}-${f.name}`;
            const value = values[f.name];
            const error = fieldErrors[f.name];
            const span = f.full || f.type === "textarea" || f.type === "list" || f.type === "pairs" || f.type === "media" ? "sm:col-span-2" : "";
            const common = { id, "aria-invalid": error ? true : undefined };
            return (
              <Field key={f.name} label={f.label} htmlFor={id} required={f.required && !(f.editOnly && !isEdit)} error={error} hint={f.hint} className={span}>
                {f.type === "textarea" || f.type === "list" || f.type === "pairs" ? (
                  <textarea
                    {...common}
                    value={String(value ?? "")}
                    onChange={(e) => setValue(f.name, e.target.value)}
                    rows={f.rows || (f.type === "textarea" ? 4 : 3)}
                    placeholder={f.placeholder}
                    className="input-base resize-y"
                  />
                ) : f.type === "select" ? (
                  <select {...common} value={String(value ?? "")} onChange={(e) => setValue(f.name, e.target.value)} className="input-base">
                    {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === "checkbox" ? (
                  <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-[2px] border border-line bg-cream px-3 text-sm">
                    <input {...common} type="checkbox" checked={Boolean(value)} onChange={(e) => setValue(f.name, e.target.checked)} className="size-4 accent-[#f14b1a]" />
                    <span className="text-xs">{f.placeholder || "فعال باشد"}</span>
                  </label>
                ) : f.type === "media" ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="block h-20 w-28 overflow-hidden rounded-[3px] border border-line bg-paper-2">
                      {value ? (
                        <img src={`/api/media/${String(value)}/file`} alt="پیش‌نمایش تصویر" className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-[0.65rem] text-muted">بدون تصویر</span>
                      )}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => setPickerField(f.name)} className="inline-flex min-h-9 items-center gap-1.5 rounded-[2px] border border-line bg-cream px-3 text-[0.72rem] font-semibold hover:border-ink">
                        <ImagePlus className="size-3.5" aria-hidden="true" /> {value ? "تغییر تصویر" : "انتخاب از کتابخانه"}
                      </button>
                      {value ? (
                        <button type="button" onClick={() => setValue(f.name, "")} className="inline-flex min-h-9 items-center gap-1 rounded-[2px] px-2 text-[0.7rem] font-medium text-[#b42318] hover:bg-[#b42318]/10">
                          <X className="size-3.5" aria-hidden="true" /> حذف تصویر
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : f.type === "date" ? (
                  <input {...common} type="date" value={String(value ?? "")} onChange={(e) => setValue(f.name, e.target.value)} className="input-base" />
                ) : (
                  <input
                    {...common}
                    type={f.type === "number" ? "number" : f.type === "password" ? "password" : "text"}
                    value={String(value ?? "")}
                    onChange={(e) => setValue(f.name, e.target.value)}
                    placeholder={f.placeholder}
                    maxLength={f.maxLength}
                    dir={f.ltr ? "ltr" : undefined}
                    autoComplete={f.type === "password" ? "new-password" : undefined}
                    className={`input-base ${f.ltr ? "text-start" : ""}`}
                  />
                )}
              </Field>
            );
          })}
        </div>
      </Modal>

      <MediaPickerModal
        open={Boolean(pickerField)}
        onClose={() => setPickerField(null)}
        multiple={false}
        title="انتخاب تصویر"
        onSelect={(assets) => {
          if (pickerField && assets[0]) setValue(pickerField, assets[0].id);
        }}
      />
    </div>
  );
}
