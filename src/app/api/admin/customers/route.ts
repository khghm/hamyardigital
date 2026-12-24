import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { customerSchema } from "@/lib/validation";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("customer:write");
    const body = await parseBody(req, customerSchema);
    const customer = await prisma.customer.create({
      data: {
        name: body.name,
        company: body.company || null,
        email: body.email || null,
        phone: body.phone || null,
        industry: body.industry || null,
        status: body.status,
        notes: body.notes || null,
      },
    });
    await logActivity({ userId: user.id, action: "create", entityType: "customer", entityId: customer.id, summary: `ایجاد مشتری «${customer.name}»` });
    return ok({ customer }, 201);
  });
}
