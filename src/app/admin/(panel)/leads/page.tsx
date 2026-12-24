import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { AdminPageHeader } from "@/components/admin/ui";
import { LeadsTable, type LeadRow } from "@/components/admin/LeadsTable";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage({ searchParams }: { searchParams: Promise<{ status?: string; source?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const sp = await searchParams;

  const [leads, consultations, projects] = await Promise.all([
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, include: { owner: { select: { name: true } } } }),
    prisma.lead.count({ where: { source: "consultation" } }),
    prisma.lead.count({ where: { source: "project" } }),
  ]);

  const rows: LeadRow[] = leads.map((l) => ({
    id: l.id,
    name: l.name,
    company: l.company,
    subject: l.subject,
    message: l.message,
    email: l.email,
    phone: l.phone,
    source: l.source,
    status: l.status,
    priority: l.priority,
    budget: l.budget,
    serviceInterest: l.serviceInterest,
    ownerName: l.owner?.name || null,
    createdAt: l.createdAt.toISOString(),
    nextFollowUpAt: l.nextFollowUpAt ? l.nextFollowUpAt.toISOString() : null,
  }));

  return (
    <div>
      <AdminPageHeader
        eyebrow="ارتباط با مشتری"
        title="سرنخ‌های فروش و درخواست‌ها"
        description={`همه پیام‌های فرم تماس، درخواست مشاوره (${toFa(consultations)} مورد) و درخواست شروع پروژه (${toFa(projects)} مورد). وضعیت، مسئول پیگیری، تاریخ پیگیری بعدی و تاریخچه تعاملات هر سرنخ را مدیریت کنید.`}
      />
      <LeadsTable items={rows} initialStatus={sp.status} initialSource={sp.source} />
    </div>
  );
}
