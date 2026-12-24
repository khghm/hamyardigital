import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { CrudManager, type CrudColumnDef, type CrudFieldDef, type CrudItem } from "@/components/admin/CrudManager";
import { parseJson } from "@/lib/json";

export const dynamic = "force-dynamic";

const columns: CrudColumnDef[] = [
  { key: "coverId", label: "تصویر", type: "image" },
  { key: "title", label: "عنوان خدمت", max: 46 },
  { key: "category", label: "دسته", type: "chip" },
  { key: "sortOrder", label: "ترتیب", type: "number" },
  { key: "published", label: "وضعیت", type: "bool", trueLabel: "منتشرشده", falseLabel: "پیش‌نویس" },
  { key: "featured", label: "ویژه", type: "bool", trueLabel: "بله", falseLabel: "خیر" },
];

const fields: CrudFieldDef[] = [
  { name: "title", label: "عنوان خدمت", type: "text", required: true, maxLength: 160, placeholder: "مثلاً طراحی وب‌سایت شرکتی" },
  { name: "slug", label: "نامک (Slug)", type: "text", ltr: true, nullable: true, hint: "خالی بگذارید تا از عنوان ساخته شود." },
  { name: "tagline", label: "شعار کوتاه", type: "text", required: true, full: true, maxLength: 220, placeholder: "یک جمله که ارزش اصلی خدمت را می‌گوید" },
  { name: "summary", label: "خلاصه", type: "textarea", required: true, rows: 3 },
  { name: "category", label: "دسته‌بندی", type: "text", placeholder: "توسعه وب، تجارت الکترونیک، اتوماسیون…" },
  { name: "icon", label: "نام آیکون", type: "text", nullable: true, hint: "نام آیکون از مجموعه Lucide؛ اختیاری" },
  { name: "coverId", label: "تصویر خدمت", type: "media" },
  { name: "problem", label: "مسئله کسب‌وکار", type: "textarea", rows: 3, full: true },
  { name: "solution", label: "راهکار همیار", type: "textarea", rows: 3, full: true },
  { name: "features", label: "قابلیت‌ها", type: "list", rows: 5, hint: "هر قابلیت در یک خط" },
  { name: "deliverables", label: "خروجی‌ها", type: "list", rows: 4, hint: "هر خروجی در یک خط" },
  { name: "process", label: "مراحل اجرا", type: "pairs", rows: 4, hint: "هر مرحله در یک خط با قالب: عنوان مرحله | توضیح کوتاه" },
  { name: "sortOrder", label: "ترتیب نمایش", type: "number", hint: "عدد کمتر = بالاتر" },
  { name: "published", label: "انتشار", type: "checkbox", placeholder: "در سایت نمایش داده شود" },
  { name: "featured", label: "ویژه", type: "checkbox", placeholder: "در صفحه اصلی برجسته شود" },
  { name: "seoTitle", label: "عنوان سئو", type: "text", maxLength: 180 },
  { name: "seoDescription", label: "توضیح متا", type: "textarea", rows: 2, maxLength: 320 },
];

export default async function AdminServicesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const canWrite = can(user.role, "service:write");
  const rows = await prisma.service.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  const items: CrudItem[] = rows.map((s) => ({
    ...s,
    features: parseJson<string[]>(s.features, []),
    deliverables: parseJson<string[]>(s.deliverables, []),
    process: parseJson<{ title: string; description: string }[]>(s.process, []),
    seoTitle: s.seoTitle || "",
    seoDescription: s.seoDescription || "",
    icon: s.icon || "",
  }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="مدیریت محتوا"
        title="خدمات"
        description="خدمات استودیو را بر اساس مسئله و ارزش کسب‌وکار مدیریت کنید: شعار، مسئله، راهکار، قابلیت‌ها، خروجی‌ها، مراحل اجرا، تصویر و سئو."
      />
      <CrudManager
        resource="services"
        itemKey="service"
        items={items}
        columns={columns}
        fields={fields}
        canWrite={canWrite}
        entityLabel="خدمت"
        searchKeys={["title", "category", "tagline"]}
        searchPlaceholder="جست‌وجو در عنوان، دسته یا شعار…"
        defaults={{ published: true, featured: false, sortOrder: 0, category: "توسعه وب" }}
        createLabel="خدمت جدید"
      />
    </div>
  );
}
