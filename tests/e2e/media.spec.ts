import { expect, test } from "@playwright/test";
import fs from "node:fs";
import { CSRF, apiUpload, login, makeImage, unique } from "./helpers";

test.describe("Media library", () => {
  test("rejects disguised HTML and oversized files with clear errors", async ({ page }) => {
    await login(page);
    const evil = await page.request.post("/api/media/upload", {
      headers: CSRF,
      multipart: { files: { name: "evil.png", mimeType: "image/png", buffer: Buffer.from("<html><script>alert(1)</script></html>") } },
    });
    expect(evil.status()).toBe(422);
    const evilBody = await evil.json();
    expect(JSON.stringify(evilBody)).toContain("تصویر معتبر");
    expect(evilBody.details.errors[0].name).toBe("evil.png");

    const huge = await page.request.post("/api/media/upload", {
      headers: CSRF,
      multipart: { files: { name: "huge.png", mimeType: "image/png", buffer: Buffer.alloc(9 * 1024 * 1024, 1) } },
    });
    expect(huge.status()).toBe(422);
    expect(JSON.stringify(await huge.json())).toContain("بیشتر از");
  });

  test("upload, replace (versioned URL / ETag changes), and safe delete of shared media", async ({ page }) => {
    await login(page);
    const tag = unique("m");
    const fileA = await makeImage(`a-${tag}.png`, 1200, 800, "#884422");
    const fileB = await makeImage(`b-${tag}.png`, 1000, 1000, "#224488");
    const [asset] = await apiUpload(page, [{ file: fileA }]);

    const fileRes1 = await page.request.get(asset.url);
    expect(fileRes1.status()).toBe(200);
    expect(fileRes1.headers()["content-type"]).toBe("image/webp");
    const etag1 = fileRes1.headers()["etag"];
    expect(etag1).toBeTruthy();
    const revalidate = await page.request.get(asset.url, { headers: { "If-None-Match": etag1 as string } });
    expect(revalidate.status()).toBe(304);

    // Replace the file: same media id, new content and new ETag
    const replaceRes = await page.request.post(`/api/media/${asset.id}/replace`, {
      headers: CSRF,
      multipart: { file: { name: `b-${tag}.png`, mimeType: "image/png", buffer: fs.readFileSync(fileB) } },
    });
    expect(replaceRes.status()).toBe(200);
    const fileRes2 = await page.request.get(asset.url);
    expect(fileRes2.status()).toBe(200);
    expect(fileRes2.headers()["etag"]).not.toBe(etag1);

    // Safe delete: use the media in a project, deletion must be refused with 409
    const productRes = await page.request.post("/api/admin/portfolio", {
      headers: CSRF,
      data: {
        title: `محصول تست رسانه ${tag}`,
        type: "other",
        origin: "internal_demo",
        summary: "محصول آزمایشی برای بررسی حذف امن رسانه مشترک در تست خودکار.",
        images: [{ mediaId: asset.id, role: "cover", sortOrder: 0 }],
      },
    });
    expect(productRes.status()).toBe(201);
    const productId = (await productRes.json()).data.product.id as string;

    const blocked = await page.request.delete(`/api/media/${asset.id}`, { headers: CSRF });
    expect(blocked.status()).toBe(409);
    expect(JSON.stringify(await blocked.json())).toContain("استفاده");

    await page.request.delete(`/api/admin/portfolio/${productId}`, { headers: CSRF });
    const allowed = await page.request.delete(`/api/media/${asset.id}`, { headers: CSRF });
    expect(allowed.status()).toBe(200);
    expect((await page.request.get(asset.url)).status()).toBe(404);
  });

  test("media library UI supports search, preview details and upload", async ({ page }) => {
    test.setTimeout(180_000);
    const tag = unique("lib");
    await login(page);
    const [asset] = await apiUpload(page, [{ file: await makeImage(`searchable-${tag}.png`, 900, 600, "#335533") }]);

    await page.goto("/admin/media");
    await expect(page.getByRole("heading", { name: "کتابخانه رسانه" })).toBeVisible();
    await page.fill("#media-search", tag);
    await expect(page.getByText("۱ فایل نمایش داده می‌شود")).toBeVisible();
    await page.locator("ul button", { hasText: "image/webp" }).first().click().catch(async () => {
      await page.locator("ul li button").first().click();
    });
    const dialog = page.getByRole("dialog", { name: "جزئیات فایل رسانه" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("محل استفاده (۰)")).toBeVisible();
    await dialog.getByLabel("متن جایگزین").fill("متن جایگزین آزمایشی کتابخانه");
    await dialog.getByRole("button", { name: "ذخیره اطلاعات" }).click();
    await expect(page.getByText("اطلاعات فایل ذخیره شد.")).toBeVisible();
    await page.keyboard.press("Escape");

    // Upload through the library modal
    const uploadFile = await makeImage(`via-ui-${tag}.png`, 800, 600, "#553355");
    await page.getByRole("button", { name: "بارگذاری فایل جدید" }).click();
    const uploadDialog = page.getByRole("dialog", { name: "بارگذاری فایل جدید" });
    await expect(uploadDialog).toBeVisible();
    await uploadDialog.locator('input[type="file"]').setInputFiles(uploadFile);
    await expect(uploadDialog.getByText("۱ فایل بارگذاری شد")).toBeVisible({ timeout: 30_000 });
    await uploadDialog.getByRole("button", { name: "بستن", exact: true }).last().click();

    // Cleanup: delete the unused uploaded media
    await page.fill("#media-search", `via-ui-${tag}`);
    await expect(page.getByText("۱ فایل نمایش داده می‌شود")).toBeVisible();
    await page.locator("ul li button").first().click();
    const dialog2 = page.getByRole("dialog", { name: "جزئیات فایل رسانه" });
    await dialog2.getByRole("button", { name: "حذف امن فایل" }).click();
    await expect(page.getByText("فایل حذف شد.")).toBeVisible();

    // Cleanup: remove first uploaded asset via API
    const del = await page.request.delete(`/api/media/${asset.id}`, { headers: CSRF });
    expect(del.status()).toBe(200);
  });
});
