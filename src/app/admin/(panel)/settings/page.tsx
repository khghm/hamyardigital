import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/settings";
import { AdminPageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, "setting:read")) redirect("/admin");
  const settings = await getSettings();

  return (
    <div>
      <AdminPageHeader
        eyebrow="پیکربندی"
        title="تنظیمات سایت"
        description="هویت برند، اطلاعات تماس، شبکه‌های اجتماعی، فوتر، سئوی پیش‌فرض و پیام‌های فرم‌ها. این مقادیر در صفحه‌های عمومی، فوتر و متادیتا استفاده می‌شوند."
      />
      <SettingsForm settings={settings} canWrite={can(user.role, "setting:write")} />
    </div>
  );
}
