import { NextRequest } from "next/server";
import { assertCsrf, handleApi, ok, parseBody, requirePermission } from "@/lib/http";
import { productSchema } from "@/lib/validation";
import { deleteProduct, updateProduct } from "@/lib/product-service";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("portfolio:write");
    const { id } = await params;
    const body = await parseBody(req, productSchema);
    const product = await updateProduct(id, body, user.id);
    return ok({ product });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("portfolio:write");
    const { id } = await params;
    await deleteProduct(id, user.id);
    return ok({ deleted: true });
  });
}
