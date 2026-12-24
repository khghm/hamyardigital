import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { CrudManager, type CrudColumnDef, type CrudFieldDef, type CrudItem } from "@/components/admin/CrudManager";
import { ROLE_LABEL, USER_ROLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

const columns: CrudColumnDef[] = [
  { key: "name", label: "نام", max: 26 },
  { key: "username", label: "نام کاربری", type: "muted" },
  { key: "roleLabel", label: "نقش", type: "chip" },
  { key: "accountType", label: "نوع حساب", type: "muted" },
  { key: "active", label: "وضعیت", type: "bool", trueLabel: "فعال", falseLabel: "غیرفعال" },
  { key: "lastLoginAt", label: "آخرین ورود", type: "datetime" },
];

const fields: CrudFieldDef[] = [
  { name: "name", label: "نام و نام خانوادگی", type: "text", required: true, maxLength: 120 },
  { name: "username", label: "نام کاربری", type: "text", ltr: true, required: true, createOnly: true, hint: "حروف انگلیسی، عدد، نقطه، خط تیره و زیرخط؛ پس از ایجاد قابل تغییر نیست." },
  { name: "email", label: "ایمیل", type: "text", ltr: true, maxLength: 160 },
  {
    name: "role",
    label: "نقش و سطح دسترسی",
    type: "select",
    options: USER_ROLES.map((r) => ({ value: r.value, label: `${r.label} — ${r.description}` })),
    hint: "مدیر کل: همه بخش‌ها · ویرایشگر: محتوا و سرنخ‌ها بدون کاربران و تنظیمات · بیننده: فقط مشاهده",
  },
  { name: "active", label: "وضعیت حساب", type: "checkbox", placeholder: "حساب فعال باشد" },
  { name: "password", label: "رمز عبور", type: "password", required: true, hint: "برای کاربر جدید الزامی است (حداقل ۸ کاراکتر، شامل حرف و عدد). در ویرایش خالی بگذارید تا رمز تغییر نکند." },
];

export default async function AdminUsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, "user:read")) redirect("/admin");
  const canWrite = can(user.role, "user:write");
  const rows = await prisma.user.findMany({
    orderBy: [{ createdAt: "asc" }],
    select: { id: true, name: true, username: true, email: true, role: true, active: true, isDemo: true, lastLoginAt: true },
  });
  const items: CrudItem[] = rows.map((u) => ({
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email || "",
    role: u.role,
    roleLabel: ROLE_LABEL[u.role] || u.role,
    accountType: u.isDemo ? "نمایشی (فقط توسعه)" : "واقعی",
    active: u.active,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
  }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="امنیت و دسترسی"
        title="کاربران و نقش‌ها"
        description="دسترسی‌ها بر پایه نقش کنترل می‌شوند و در سرور اعمال می‌شوند، نه فقط با پنهان‌کردن دکمه‌ها. حساب‌های نمایشی فقط در محیط توسعه می‌توانند وارد شوند."
      />
      <div className="mb-4 grid gap-3 md:grid-cols-3">
        {USER_ROLES.map((r) => (
          <div key={r.value} className="rounded-[4px] border border-line bg-cream p-3.5">
            <p className="text-xs font-bold">{r.label}</p>
            <p className="mt-1 text-[0.7rem] leading-6 text-muted">{r.description}</p>
          </div>
        ))}
      </div>
      <CrudManager
        resource="users"
        itemKey="user"
        items={items}
        columns={columns}
        fields={fields}
        canWrite={canWrite}
        entityLabel="کاربر"
        searchKeys={["name", "username", "email"]}
        searchPlaceholder="جست‌وجو در نام، نام کاربری یا ایمیل…"
        defaults={{ role: "EDITOR", active: true }}
        createLabel="کاربر جدید"
      />
    </div>
  );
}
