import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { CrudManager, type CrudColumnDef, type CrudFieldDef, type CrudItem } from "@/components/admin/CrudManager";

export const dynamic = "force-dynamic";

const columns: CrudColumnDef[] = [
  { key: "question", label: "پرسش", max: 70 },
  { key: "category", label: "دسته", type: "chip" },
  { key: "sortOrder", label: "ترتیب", type: "number" },
  { key: "published", label: "وضعیت", type: "bool", trueLabel: "منتشرشده", falseLabel: "پیش‌نویس" },
];

const fields: CrudFieldDef[] = [
  { name: "question", label: "پرسش", type: "textarea", required: true, rows: 2, full: true, maxLength: 300 },
  { name: "answer", label: "پاسخ", type: "textarea", required: true, rows: 4, full: true, maxLength: 3000 },
  { name: "category", label: "دسته‌بندی", type: "text", required: true, placeholder: "عمومی، همکاری، فنی…" },
  { name: "sortOrder", label: "ترتیب نمایش", type: "number", hint: "عدد کمتر = بالاتر" },
  { name: "published", label: "انتشار", type: "checkbox", placeholder: "در سایت نمایش داده شود" },
];

export default async function AdminFaqPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const canWrite = can(user.role, "faq:write");
  const rows = await prisma.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  const items: CrudItem[] = rows.map((f) => ({ ...f }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="مدیریت محتوا"
        title="پرسش‌های متداول"
        description="پرسش‌های واقعی مشتریان را با پاسخ روشن و بدون اغراق مدیریت کنید. ترتیب نمایش و انتشار هر مورد مستقل است."
      />
      <CrudManager
        resource="faqs"
        itemKey="faq"
        items={items}
        columns={columns}
        fields={fields}
        canWrite={canWrite}
        entityLabel="پرسش"
        titleKey="question"
        searchKeys={["question", "answer", "category"]}
        searchPlaceholder="جست‌وجو در پرسش یا پاسخ…"
        defaults={{ published: true, sortOrder: 0, category: "عمومی" }}
        createLabel="پرسش جدید"
      />
    </div>
  );
}
