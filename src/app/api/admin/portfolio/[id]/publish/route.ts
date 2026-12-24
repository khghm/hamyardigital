import { NextRequest } from "next/server";
import { assertCsrf, handleApi, ok, requirePermission } from "@/lib/http";
import { publishProduct } from "@/lib/product-service";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("portfolio:write");
    const { id } = await params;
    const product = await publishProduct(id, user.id);
    return ok({ product });
  });
}
