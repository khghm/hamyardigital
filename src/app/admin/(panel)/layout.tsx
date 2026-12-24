import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { can, type Permission } from "@/lib/rbac";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

const PERMISSIONS: Permission[] = [
  "portfolio:read",
  "media:read",
  "service:read",
  "industry:read",
  "page:read",
  "post:read",
  "faq:read",
  "lead:read",
  "customer:read",
  "user:read",
  "activity:read",
  "setting:read",
];

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const allowed = PERMISSIONS.filter((p) => can(user.role, p));
  return (
    <AdminShell
      user={{ id: user.id, username: user.username, name: user.name, role: user.role, isDemo: user.isDemo, mustChangePassword: user.mustChangePassword }}
      allowed={allowed}
    >
      {children}
    </AdminShell>
  );
}
