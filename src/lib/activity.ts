import "server-only";
import { prisma } from "@/lib/db";

export async function logActivity(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  meta?: Record<string, unknown>;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId || null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId || null,
        summary: params.summary.slice(0, 300),
        meta: JSON.stringify(params.meta || {}),
      },
    });
  } catch (error) {
    console.error("[activity] failed to write log:", error instanceof Error ? error.message : "unknown");
  }
}
