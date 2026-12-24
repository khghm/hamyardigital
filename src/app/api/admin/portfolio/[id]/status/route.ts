import { NextRequest } from "next/server";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { productStatusSchema } from "@/lib/validation";
import { archiveProduct, unpublishProduct } from "@/lib/product-service";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("portfolio:write");
    const { id } = await params;
    const body = await parseBody(req, productStatusSchema);
    const product = body.status === "archived" ? await archiveProduct(id, user.id) : await unpublishProduct(id, user.id);
    return ok({ product });
  });
}
