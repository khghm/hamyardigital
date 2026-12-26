import { NextRequest } from "next/server";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { productReorderSchema } from "@/lib/validation";
import { reorderProducts } from "@/lib/product-service";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("portfolio:write");
    const body = await parseBody(req, productReorderSchema);
    const result = await reorderProducts(body.ids, user.id);
    return ok(result);
  });
}
