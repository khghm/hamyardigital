import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { CrudManager, type CrudColumnDef, type CrudFieldDef, type CrudItem } from "@/components/admin/CrudManager";

export const dynamic = "force-dynamic";

const columns: CrudColumnDef[] = [
  { key: "name", label: "نام", max: 28 },
  { key: "company", label: "شرکت / برند", max: 30 },
  { key: "phone", label: "تلفن" },
  { key: "email", label: "ایمیل", max: 30 },
  { key: "industry", label: "صنعت", type: "chip" },
  { key: "status", label: "وضعیت", type: "bool", trueLabel: "فعال", falseLabel: "غیرفعال" },
  { key: "createdAt", label: "تاریخ ثبت", type: "date" },
];

const fields: CrudFieldDef[] = [
  { name: "name", label: "نام مشتری", type: "text", required: true, maxLength: 120 },
  { name: "company", label: "نام شرکت / برند", type: "text", maxLength: 160 },
  { name: "email", label: "ایمیل", type: "text", ltr: true, maxLength: 160 },
  { name: "phone", label: "تلفن", type: "text", ltr: true, maxLength: 40 },
  { name: "industry", label: "صنعت", type: "text", maxLength: 120 },
  { name: "status", label: "وضعیت مشتری", type: "select", options: [{ value: "active", label: "فعال" }, { value: "inactive", label: "غیرفعال" }] },
  { name: "notes", label: "یادداشت‌ها", type: "textarea", rows: 3, full: true, maxLength: 2000 },
];

export default async function AdminCustomersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const canWrite = can(user.role, "customer:write");
  const rows = await prisma.customer.findMany({ orderBy: { createdAt: "desc" } });
  const items: CrudItem[] = rows.map((c) => ({
    id: c.id,
    name: c.name,
    company: c.company || "",
    email: c.email || "",
    phone: c.phone || "",
    industry: c.industry || "",
    status: c.status === "active",
    notes: c.notes || "",
    createdAt: c.createdAt.toISOString(),
  }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="ارتباط با مشتری"
        title="مشتریان"
        description="فهرست مشتریان ثبت‌شده. سرنخ‌های واجد شرایط را می‌توانید از صفحه سرنخ به مشتری تبدیل کنید."
      />
      <CrudManager
        resource="customers"
        itemKey="customer"
        items={items}
        columns={columns}
        fields={fields}
        canWrite={canWrite}
        entityLabel="مشتری"
        searchKeys={["name", "company", "phone", "email", "industry"]}
        searchPlaceholder="جست‌وجو در نام، شرکت، تلفن یا ایمیل…"
        defaults={{ status: "active" }}
        createLabel="مشتری جدید"
      />
    </div>
  );
}
