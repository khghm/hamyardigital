import type { ReactNode } from "react";

export const inputCls = "input-base";
export const labelCls = "label-base";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className={labelCls}>
        {label}
        {required && <span className="text-signal"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-[0.7rem] leading-5 text-muted">{hint}</p>}
      {error && (
        <p className="mt-1.5 text-xs font-medium text-[#b42318]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function AdminPageHeader({
  title,
  description,
  children,
  eyebrow,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-line pb-5 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <p className="text-[0.7rem] font-semibold text-signal">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-bold md:text-[1.8rem]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-7 text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rounded-[4px] border border-dashed border-line bg-cream/60 px-6 py-12 text-center">
      <p className="font-display text-lg font-bold">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    draft: { label: "پیش‌نویس", cls: "bg-[#6b7280]/12 text-[#4b5563] border-[#6b7280]/25" },
    published: { label: "منتشرشده", cls: "bg-[#1e7b34]/10 text-[#1e7b34] border-[#1e7b34]/25" },
    archived: { label: "بایگانی", cls: "bg-[#b26a00]/10 text-[#8a5200] border-[#b26a00]/25" },
  };
  const item = map[status] || { label: status, cls: "bg-ink/5 text-ink-3 border-line" };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold leading-none ${item.cls}`}>{item.label}</span>;
}
