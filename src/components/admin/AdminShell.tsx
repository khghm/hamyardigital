"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Building2,
  ExternalLink,
  FileText,
  FolderKanban,
  History,
  Images,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircleQuestion,
  Newspaper,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Modal } from "@/components/admin/Modal";
import { apiRequest, ApiClientError } from "@/lib/client-api";
import { ROLE_LABEL } from "@/lib/constants";

export type ShellUser = {
  id: string;
  username: string;
  name: string;
  role: string;
  isDemo: boolean;
  mustChangePassword: boolean;
};

const NAV = [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard, exact: true, perm: null },
  { href: "/admin/portfolio", label: "نمونه‌کارها", icon: FolderKanban, perm: "portfolio:read" },
  { href: "/admin/media", label: "کتابخانه رسانه", icon: Images, perm: "media:read" },
  { href: "/admin/services", label: "خدمات", icon: Wrench, perm: "service:read" },
  { href: "/admin/industries", label: "صنایع", icon: Building2, perm: "industry:read" },
  { href: "/admin/pages", label: "صفحات", icon: FileText, perm: "page:read" },
  { href: "/admin/blog", label: "وبلاگ", icon: Newspaper, perm: "post:read" },
  { href: "/admin/faq", label: "پرسش‌های متداول", icon: MessageCircleQuestion, perm: "faq:read" },
  { href: "/admin/leads", label: "سرنخ‌های فروش", icon: Inbox, perm: "lead:read" },
  { href: "/admin/customers", label: "مشتریان", icon: Users, perm: "customer:read" },
  { href: "/admin/users", label: "کاربران و نقش‌ها", icon: ShieldCheck, perm: "user:read" },
  { href: "/admin/activity", label: "گزارش فعالیت", icon: History, perm: "activity:read" },
  { href: "/admin/settings", label: "تنظیمات سایت", icon: Settings, perm: "setting:read" },
] as const;

export function AdminShell({ user, allowed, children }: { user: ShellUser; allowed: string[]; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwDone, setPwDone] = useState(false);

  const navItems = NAV.filter((n) => !n.perm || allowed.includes(n.perm));

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } catch {
      // Even if the request fails, continue to the login page.
    }
    router.replace("/admin/login");
    router.refresh();
  }

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPwError("");
    const fd = new FormData(e.currentTarget);
    const payload = {
      currentPassword: String(fd.get("currentPassword") || ""),
      newPassword: String(fd.get("newPassword") || ""),
      confirmPassword: String(fd.get("confirmPassword") || ""),
    };
    if (payload.newPassword.length < 8 || !/[A-Za-z]/.test(payload.newPassword) || !/[0-9]/.test(payload.newPassword)) {
      setPwError("رمز جدید باید حداقل ۸ کاراکتر و شامل حرف و عدد باشد.");
      return;
    }
    if (payload.newPassword !== payload.confirmPassword) {
      setPwError("تکرار رمز جدید مطابقت ندارد.");
      return;
    }
    setPwBusy(true);
    try {
      await apiRequest("/api/auth/password", { method: "POST", body: payload });
      setPwDone(true);
      setPwOpen(false);
      router.refresh();
    } catch (err) {
      setPwError(err instanceof ApiClientError ? err.message : "تغییر رمز ناموفق بود.");
    } finally {
      setPwBusy(false);
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-line px-5">
        <Logo />
        <button type="button" onClick={() => setMobileOpen(false)} className="grid size-9 place-items-center rounded-[2px] border border-line lg:hidden" aria-label="بستن منو">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="ناوبری پنل مدیریت" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-0.5">
          {navItems.map((item) => {
            const active = isActive(item.href, "exact" in item ? Boolean(item.exact) : false);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-10 items-center gap-2.5 rounded-[3px] px-3 py-2 text-[0.82rem] font-medium transition-colors ${
                    active ? "bg-ink text-cream" : "text-ink-3 hover:bg-paper-2"
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.6} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="border-t border-line p-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-cream">{user.name.slice(0, 1)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold">{user.name}</p>
            <p className="truncate text-[0.68rem] text-muted">{ROLE_LABEL[user.role] || user.role} · {user.username}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          <button type="button" onClick={() => { setPwDone(false); setPwError(""); setPwOpen(true); }} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[2px] border border-line bg-cream px-2 text-[0.7rem] font-semibold hover:border-ink">
            <KeyRound className="size-3.5" aria-hidden="true" />
            تغییر رمز
          </button>
          <button type="button" onClick={logout} disabled={loggingOut} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[2px] border border-line bg-cream px-2 text-[0.7rem] font-semibold hover:border-[#b42318] hover:text-[#b42318] disabled:opacity-50">
            <LogOut className="size-3.5" aria-hidden="true" />
            {loggingOut ? "در حال خروج…" : "خروج"}
          </button>
          <Link href="/" target="_blank" className="col-span-2 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[2px] px-2 text-[0.7rem] font-medium text-muted hover:text-ink">
            <ExternalLink className="size-3.5" aria-hidden="true" />
            مشاهده وب‌سایت
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper-2/50">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[100] focus:rounded-[2px] focus:bg-ink focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-cream">پرش به محتوای اصلی</a>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 right-0 z-30 hidden w-64 border-l border-line bg-paper lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 right-0 w-[86%] max-w-xs border-l border-line bg-paper shadow-[var(--shadow-frame)]">{sidebar}</aside>
        </div>
      )}

      <div className="lg:mr-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} className="grid size-10 place-items-center rounded-[2px] border border-line bg-cream lg:hidden" aria-label="باز کردن منو" aria-expanded={mobileOpen}>
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <span className="hidden text-xs text-muted sm:inline">پنل مدیریت همیار</span>
          </div>
          <div className="flex items-center gap-2">
            {user.isDemo && <span className="chip !border-signal/40 !bg-signal/10 !text-signal-dark">حساب نمایشی (توسعه)</span>}
            <Link href="/" target="_blank" className="hidden items-center gap-1.5 text-xs font-medium text-muted hover:text-ink sm:inline-flex">
              <ExternalLink className="size-3.5" aria-hidden="true" />
              وب‌سایت
            </Link>
          </div>
        </header>

        <main id="admin-main" className="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-6 md:py-8">
          {user.mustChangePassword && (
            <div className="mb-5 rounded-[4px] border border-[#b26a00]/35 bg-[#b26a00]/[0.08] px-4 py-3 text-xs leading-6 text-[#7a4a00]">
              برای امنیت حساب، رمز عبور خود را از بخش «تغییر رمز» در پایین منو عوض کنید.
            </div>
          )}
          {pwDone && (
            <div role="status" className="mb-5 rounded-[4px] border border-moss/35 bg-moss/[0.08] px-4 py-3 text-xs leading-6 text-moss">
              رمز عبور تغییر کرد و حساب نمایشی غیرفعال شد. نشست‌های قبلی باطل شدند.
            </div>
          )}
          {children}
        </main>
        <footer className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-2 text-[0.7rem] text-muted md:px-6">
          استودیوی توسعه کسب‌وکار همیار — پنل مدیریت
        </footer>
      </div>

      <Modal open={pwOpen} onClose={() => { if (!pwBusy) setPwOpen(false); }} title="تغییر رمز عبور" description="پس از تغییر رمز، همه نشست‌های قبلی باطل می‌شوند." size="sm">
        <form onSubmit={changePassword} className="space-y-4">
          {pwError && <p role="alert" className="rounded-[3px] border border-[#b42318]/30 bg-[#b42318]/[0.06] px-3 py-2 text-xs leading-6 text-[#8f1b12]">{pwError}</p>}
          <div>
            <label htmlFor="pw-current" className="label-base">رمز فعلی</label>
            <input id="pw-current" name="currentPassword" type="password" autoComplete="current-password" required className="input-base" />
          </div>
          <div>
            <label htmlFor="pw-new" className="label-base">رمز جدید</label>
            <input id="pw-new" name="newPassword" type="password" autoComplete="new-password" required minLength={8} className="input-base" />
            <p className="mt-1.5 text-[0.7rem] text-muted">حداقل ۸ کاراکتر، شامل حرف و عدد.</p>
          </div>
          <div>
            <label htmlFor="pw-confirm" className="label-base">تکرار رمز جدید</label>
            <input id="pw-confirm" name="confirmPassword" type="password" autoComplete="new-password" required className="input-base" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPwOpen(false)} disabled={pwBusy} className="inline-flex min-h-10 items-center rounded-[2px] border border-line bg-cream px-4 text-xs font-semibold hover:border-ink">انصراف</button>
            <button type="submit" disabled={pwBusy} className="inline-flex min-h-10 items-center rounded-[2px] bg-ink px-4 text-xs font-semibold text-cream hover:bg-signal disabled:opacity-60">
              {pwBusy ? "در حال ذخیره…" : "ذخیره رمز جدید"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
