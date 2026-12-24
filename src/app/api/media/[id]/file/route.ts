import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getStorage } from "@/lib/storage";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const notFound = () => new NextResponse("Not Found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) return notFound();

  if (asset.visibility === "private") {
    const user = await getCurrentUser();
    if (!user) return notFound();
  }

  // Versioned URLs (used by the admin after replacing a file) can be cached forever.
  // Unversioned URLs must revalidate so a replaced file is never served stale from cache.
  const versioned = req.nextUrl.searchParams.has("v");
  const etag = `"${asset.hash}"`;
  const cacheControl =
    asset.visibility === "private"
      ? "private, no-store"
      : versioned
        ? "public, max-age=31536000, immutable"
        : "public, max-age=0, must-revalidate";

  if (!versioned && asset.visibility !== "private" && req.headers.get("if-none-match") === etag) {
    return new NextResponse(null, { status: 304, headers: { ETag: etag, "Cache-Control": cacheControl } });
  }

  try {
    const buffer = await getStorage().get(asset.storageKey);
    const headers = new Headers({
      "Content-Type": asset.mimeType,
      "Content-Length": String(buffer.length),
      ETag: etag,
      "Cache-Control": cacheControl,
      "Content-Disposition": `inline; filename="${asset.storedName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    });
    return new NextResponse(new Blob([new Uint8Array(buffer)], { type: asset.mimeType }), { status: 200, headers });
  } catch {
    return notFound();
  }
}
