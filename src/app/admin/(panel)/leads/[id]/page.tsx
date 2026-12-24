import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { LeadDetail, type LeadDetailData, type LeadDetailNote } from "@/components/admin/LeadDetail";

export const dynamic = "force-dynamic";

export default async function AdminLeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const { id } = await params;

  const [lead, users] = await Promise.all([
    prisma.lead.findUnique({
      where: { id },
      include: { notes: { orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } } },
    }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, role: true } }),
  ]);
  if (!lead) notFound();

  const data: LeadDetailData = {
    id: lead.id,
    name: lead.name,
    company: lead.company,
    email: lead.email,
    phone: lead.phone,
    subject: lead.subject,
    message: lead.message,
    source: lead.source,
    serviceInterest: lead.serviceInterest,
    budget: lead.budget,
    status: lead.status,
    priority: lead.priority,
    ownerId: lead.ownerId,
    nextFollowUpAt: lead.nextFollowUpAt ? lead.nextFollowUpAt.toISOString() : null,
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
  };
  const notes: LeadDetailNote[] = lead.notes.map((n) => ({
    id: n.id,
    type: n.type,
    content: n.content,
    outcome: n.outcome,
    userName: n.user?.name || "سیستم",
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <div>
      <Link href="/admin/leads" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
        <ArrowRight className="size-3.5" aria-hidden="true" /> بازگشت به فهرست سرنخ‌ها
      </Link>
      <div className="mb-5 border-b border-line pb-5">
        <p className="text-[0.7rem] font-semibold text-signal">جزئیات سرنخ</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold md:text-[1.8rem]">{lead.name}</h1>
        {lead.company && <p className="mt-1 text-sm text-muted">{lead.company}</p>}
      </div>
      <LeadDetail lead={data} notes={notes} users={users} canWrite={can(user.role, "lead:write")} />
    </div>
  );
}
