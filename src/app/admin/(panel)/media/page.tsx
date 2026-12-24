import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { AdminPageHeader } from "@/components/admin/ui";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { getAllMediaUsage } from "@/lib/media-usage-batch";
import { mediaToBase, type MediaView } from "@/lib/media-view";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const canWrite = can(user.role, "media:write");

  const [assets, total, usageMap] = await Promise.all([
    prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 300 }),
    prisma.mediaAsset.count(),
    getAllMediaUsage(),
  ]);
  const views: MediaView[] = assets.map((a) => ({ ...mediaToBase(a), usages: usageMap[a.id] || [] }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="مدیریت رسانه"
        title="کتابخانه رسانه"
        description="همه تصاویر و فایل‌های PDF سایت در یک‌جا. فایل‌ها بیرون از پوشه عمومی ذخیره می‌شوند و فقط از مسیر امن سرو می‌شوند. پیش از حذف، موارد استفاده بررسی می‌شود."
      />
      <MediaLibrary initialAssets={views} canWrite={canWrite} total={total} />
    </div>
  );
}
