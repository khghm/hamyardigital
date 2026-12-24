import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { productSchema } from "@/lib/validation";
import {
  archiveProduct,
  createProduct,
  deleteProduct,
  publishProduct,
  unpublishProduct,
  updateProduct,
} from "@/lib/product-service";
import { deleteMediaAsset } from "@/lib/media";

let userId = "";
let industryId = "";

async function expectApiError(promise: Promise<unknown>, status: number) {
  try {
    await promise;
    throw new Error(`Expected ApiError ${status} but the call succeeded`);
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(status);
    return error as ApiError;
  }
}

async function makeMedia(tag: string, mimeType = "image/webp") {
  return prisma.mediaAsset.create({
    data: {
      originalName: `${tag}.webp`,
      storedName: `${tag}.webp`,
      mimeType,
      size: 1234,
      width: 1600,
      height: 1000,
      hash: `hash-${tag}-${Math.random().toString(36).slice(2)}`,
      storageKey: `test/${tag}-${Math.random().toString(36).slice(2)}.webp`,
      visibility: "public",
      uploadedById: userId,
    },
  });
}

async function makeWebsiteMedia() {
  const roles = ["cover", "responsive_composition", "desktop_preview", "mobile_preview", "page_screenshot", "page_screenshot", "page_screenshot"];
  const rows = [];
  for (let i = 0; i < roles.length; i++) {
    const m = await makeMedia(`site-${roles[i]}-${i}`);
    rows.push({ mediaId: m.id, role: roles[i], sortOrder: i });
  }
  return rows;
}

function websiteInput(overrides: Record<string, unknown> = {}) {
  return productSchema.parse({
    title: "وب‌سایت آزمایشی یکپارچه",
    type: "website",
    origin: "concept",
    industryId,
    summary: "این یک خلاصه آزمایشی برای تست یکپارچه انتشار پروژه است.",
    content: { brief: "بریف آزمایشی", features: ["یک", "دو"] },
    ...overrides,
  });
}

beforeEach(async () => {
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.service.deleteMany();
  await prisma.post.deleteMany();
  await prisma.industry.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.user.deleteMany();
  const user = await prisma.user.create({ data: { username: "tester", name: "کاربر تست", passwordHash: "x", role: "ADMIN" } });
  userId = user.id;
  const industry = await prisma.industry.create({ data: { slug: "test-industry", name: "صنعت آزمایشی", description: "توضیح صنعت آزمایشی" } });
  industryId = industry.id;
});

describe("product service (integration with SQLite)", () => {
  it("creates a draft product with a unique slug and normalizes content", async () => {
    const created = await createProduct(websiteInput({ slug: "my-test-site", content: { brief: "b", evil: "<script>" } }), userId);
    expect(created.status).toBe("draft");
    expect(created.slug).toBe("my-test-site");
    expect(created.content).toContain("brief");
    expect(created.content).not.toContain("evil");

    const second = await createProduct(websiteInput({ slug: "my-test-site" }), userId);
    expect(second.slug).toBe("my-test-site-2");
  });

  it("rejects publishing when required image slots are missing and succeeds after they are added", async () => {
    const created = await createProduct(websiteInput(), userId);
    const noImages = await expectApiError(publishProduct(created.id, userId), 422);
    expect((noImages.details as { errors: string[] }).errors.join(" ")).toContain("حداقل یک تصویر");

    const images = await makeWebsiteMedia();
    const onlyCover = await expectApiError(updateProduct(created.id, websiteInput({ images: images.slice(0, 1) }), userId).then(() => publishProduct(created.id, userId)), 422);
    const slotErrors = (onlyCover.details as { errors: string[] }).errors.join(" ");
    expect(slotErrors).toContain("ترکیب واکنش‌گرا");
    expect(slotErrors).toContain("صفحه‌های داخلی");

    const updated = await updateProduct(created.id, websiteInput({ images }), userId);
    expect(updated.images.length).toBe(7);

    const published = await publishProduct(created.id, userId);
    expect(published.status).toBe("published");
    expect(published.publishedAt).not.toBeNull();

    const draft = await unpublishProduct(created.id, userId);
    expect(draft.status).toBe("draft");

    const archived = await archiveProduct(created.id, userId);
    expect(archived.status).toBe("archived");
  });

  it("blocks edits that would break publish requirements of an already published product", async () => {
    const images = await makeWebsiteMedia();
    const created = await createProduct(websiteInput({ images }), userId);
    await publishProduct(created.id, userId);

    const err = await expectApiError(updateProduct(created.id, websiteInput({ images: images.slice(0, 2) }), userId), 422);
    expect(err.message).toContain("منتشر شده");

    expect(await prisma.product.findFirst({ where: { id: created.id } })).toBeTruthy();
  });

  it("rejects PDF files used outside the attachment role and unknown industries", async () => {
    const pdf = await makeMedia("doc", "application/pdf");
    const err = await expectApiError(
      createProduct(websiteInput({ images: [{ mediaId: pdf.id, role: "cover", sortOrder: 0 }] }), userId),
      422,
    );
    expect(err.message).toContain("PDF");

    await expectApiError(createProduct(websiteInput({ industryId: "does-not-exist" }), userId), 422);
  });

  it("deletes a product but keeps its media assets in the library", async () => {
    const images = await makeWebsiteMedia();
    const created = await createProduct(websiteInput({ images }), userId);
    await deleteProduct(created.id, userId);
    expect(await prisma.product.findUnique({ where: { id: created.id } })).toBeNull();
    expect(await prisma.productImage.count()).toBe(0);
    expect(await prisma.mediaAsset.count()).toBe(7);
  });
});

describe("safe media deletion (integration)", () => {
  it("refuses to delete media that is still used, then deletes it after detaching", async () => {
    const images = await makeWebsiteMedia();
    const created = await createProduct(websiteInput({ images }), userId);
    const used = images[0].mediaId;
    const unused = (await makeMedia("unused")).id;

    const err = await expectApiError(deleteMediaAsset(used), 409);
    expect(err.message).toContain("استفاده");

    await deleteMediaAsset(unused);
    expect(await prisma.mediaAsset.findUnique({ where: { id: unused } })).toBeNull();

    await deleteProduct(created.id, userId);
    await deleteMediaAsset(used);
    expect(await prisma.mediaAsset.findUnique({ where: { id: used } })).toBeNull();
  });
});
