import { NextRequest } from "next/server";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { productSchema } from "@/lib/validation";
import { createProduct } from "@/lib/product-service";

export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("portfolio:write");
    const body = await parseBody(req, productSchema);
    const product = await createProduct(body, user.id);
    return ok({ product }, 201);
  });
}
