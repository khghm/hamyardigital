"use client";

import { useState, type ReactNode } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/admin/Modal";

export function ConfirmButton({
  onConfirm,
  title,
  description,
  confirmLabel = "تأیید و حذف",
  trigger,
  triggerClassName = "",
  danger = true,
  disabled = false,
}: {
  onConfirm: () => Promise<void> | void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  trigger: ReactNode;
  triggerClassName?: string;
  danger?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در انجام عملیات");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => { setError(""); setOpen(true); }} disabled={disabled}>
        {trigger}
      </button>
      <Modal
        open={open}
        onClose={() => { if (!busy) setOpen(false); }}
        title={title}
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} disabled={busy} className="inline-flex min-h-10 items-center rounded-[2px] border border-line bg-cream px-4 text-xs font-semibold hover:border-ink disabled:opacity-50">
              انصراف
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={busy}
              className={`inline-flex min-h-10 items-center gap-2 rounded-[2px] px-4 text-xs font-semibold text-white disabled:opacity-60 ${danger ? "bg-[#b42318] hover:bg-[#8f1b12]" : "bg-ink hover:bg-signal"}`}
            >
              {busy && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
              {confirmLabel}
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-[#b42318]/10 text-[#b42318]">
            <TriangleAlert className="size-4" aria-hidden="true" />
          </span>
          <div className="text-sm leading-7 text-ink-3">{description || "این عملیات قابل بازگشت نیست. مطمئن هستید؟"}</div>
        </div>
        {error && <p role="alert" className="mt-4 rounded-[3px] border border-[#b42318]/30 bg-[#b42318]/[0.06] px-3 py-2 text-xs leading-6 text-[#8f1b12]">{error}</p>}
      </Modal>
    </>
  );
}
