import { expect, test } from "@playwright/test";
import { CSRF, apiUpload, login, makeImage, makePdf, unique } from "./helpers";

test.describe("Portfolio engine — catalogs and digital business cards", () => {
  test("creates a digital catalog with cover, pages and a downloaded PDF attachment", async ({ page }) => {
    test.setTimeout(240_000);
    const title = `کاتالوگ آزمایشی ${unique("cat")}`;
    const slug = unique("e2e-catalog");
    const cover = await makeImage(`cat-cover-${slug}.png`, 1000, 1400, "#5a3b2e");
    const comp = await makeImage(`cat-comp-${slug}.png`, 1600, 1000, "#e9e1d2");
    const pages = [
      await makeImage(`cat-p1-${slug}.png`, 1000, 1400, "#a8765a"),
      await makeImage(`cat-p2-${slug}.png`, 1000, 1400, "#c39a7a"),
      await makeImage(`cat-p3-${slug}.png`, 1000, 1400, "#d9b99b"),
    ];
    const pdf = makePdf(`catalog-${slug}.pdf`);

    await login(page);
    await page.goto("/admin/portfolio/new");
    await page.locator("button", { hasText: "کاتالوگ دیجیتال تعاملی و قابل ارائه" }).click();

    await page.fill("#p-title", title);
    await page.fill("#p-slug", slug);
    await page.selectOption("#p-industry", { index: 2 });
    await page.fill("#p-summary", "کاتالوگ دیجیتال آزمایشی با جلد، صفحات داخلی و فایل PDF برای تست خودکار.");
    await page.fill("#content-catalogTopic", "محصولات فصلی");
    await page.fill("#content-pageCount", "24");

    await page.locator('[data-slot="catalog_cover"] input[type="file"]').setInputFiles(cover);
    await expect(page.locator('[data-slot="catalog_cover"] li img').first()).toBeVisible();
    await page.locator('[data-slot="responsive_composition"] input[type="file"]').setInputFiles(comp);
    await expect(page.locator('[data-slot="responsive_composition"] li img').first()).toBeVisible();
    await page.locator('[data-slot="catalog_page"] input[type="file"]').setInputFiles(pages);
    await expect(page.locator('[data-slot="catalog_page"] li')).toHaveCount(3);

    // PDF attachment — the slot accepts PDF files
    await page.locator('[data-slot="attachment"] input[type="file"]').setInputFiles(pdf);
    await expect(page.locator('[data-slot="attachment"] li')).toHaveCount(1);
    await expect(page.locator('[data-slot="attachment"]').getByText("PDF").first()).toBeVisible();

    await page.getByRole("button", { name: "ذخیره و انتشار" }).click();
    await expect(page.getByText("تغییرات ذخیره و پروژه منتشر شد.")).toBeVisible({ timeout: 40_000 });
    await page.waitForTimeout(1500);
    let productId = new URL(page.url()).pathname.split("/").pop() as string;
    if (productId === "new") {
      await page.goto("/admin/portfolio");
      await page.fill("#portfolio-search", title);
      const href = await page.locator('a[href^="/admin/portfolio/"]:not([href="/admin/portfolio/new"])').first().getAttribute("href");
      productId = (href || "").split("/").pop() as string;
    }
    expect(productId).not.toBe("new");
    expect(productId.length).toBeGreaterThan(5);

    // Public case study shows the catalog and offers the PDF
    await page.goto(`/portfolio/${slug}`);
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(page.getByText("کاتالوگ دیجیتال").first()).toBeVisible();
    const pdfLink = page.locator('a[href*="/api/media/"]').filter({ hasText: /PDF|دانلود|کاتالوگ/ }).first();
    await expect(pdfLink).toBeVisible();
    const href = await pdfLink.getAttribute("href");
    const fileRes = await page.request.get(href as string);
    expect(fileRes.status()).toBe(200);
    expect(fileRes.headers()["content-type"]).toContain("application/pdf");
    expect((await fileRes.body()).subarray(0, 5).toString("latin1")).toBe("%PDF-");

    const del = await page.request.delete(`/api/admin/portfolio/${productId}`, { headers: CSRF });
    expect(del.status()).toBe(200);
  });

  test("creates a digital business card with QR and publishes it (API flow)", async ({ page }) => {
    test.setTimeout(180_000);
    const title = `کارت ویزیت آزمایشی ${unique("card")}`;
    const slug = unique("e2e-card");

    await login(page);
    const uploaded = await apiUpload(page, [
      { file: await makeImage(`card-cover-${slug}.png`, 1200, 900, "#1d2b2a") },
      { file: await makeImage(`card-mobile-${slug}.png`, 390, 844, "#f4f0e7") },
      { file: await makeImage(`card-part-${slug}.png`, 390, 600, "#e6dfd0") },
      { file: await makeImage(`card-part2-${slug}.png`, 390, 600, "#d8d0bf") },
      { file: await makeImage(`card-qr-${slug}.png`, 400, 400, "#111310") },
    ]);
    const [cover, mobile, part1, part2, qr] = uploaded;

    const createRes = await page.request.post("/api/admin/portfolio", {
      headers: CSRF,
      data: {
        title,
        slug,
        type: "digital_business_card",
        origin: "concept",
        industryId: null,
        summary: "کارت ویزیت دیجیتال آزمایشی با تصاویر بخش‌ها و کد QR برای تست خودکار.",
        content: { ownerName: "سارا محمدی", ownerRole: "مشاور برند", capabilities: ["ذخیره مخاطب", "QR Code"] },
        images: [
          { mediaId: cover.id, role: "cover", sortOrder: 0 },
          { mediaId: mobile.id, role: "mobile_preview", sortOrder: 1 },
          { mediaId: part1.id, role: "page_screenshot", title: "بخش پروفایل", sortOrder: 2 },
          { mediaId: part2.id, role: "page_screenshot", title: "اطلاعات تماس", sortOrder: 3 },
          { mediaId: qr.id, role: "qr_preview", title: "کد QR کارت", sortOrder: 4 },
        ],
      },
    });
    expect(createRes.status()).toBe(201);
    const productId = (await createRes.json()).data.product.id as string;

    // Publishing fails while the industry is missing
    const badPublish = await page.request.post(`/api/admin/portfolio/${productId}/publish`, { headers: CSRF });
    expect(badPublish.status()).toBe(422);

    // Assign an industry, then publish
    const listRes = await page.request.get("/api/media?type=image");
    expect(listRes.status()).toBe(200);
    await page.goto("/admin/portfolio/" + productId);
    await page.selectOption("#p-industry", { index: 1 });
    await page.getByRole("button", { name: "ذخیره و انتشار" }).click();
    await expect(page.getByText("تغییرات ذخیره و پروژه منتشر شد.")).toBeVisible({ timeout: 30_000 });

    await page.goto(`/portfolio/${slug}`);
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(page.getByText("کارت ویزیت دیجیتال").first()).toBeVisible();
    await expect(page.locator('main img[alt*="QR"], main img[src*="/api/media/"]').first()).toBeVisible();
    await expect(page.getByText("کد QR کارت").first()).toBeVisible();

    const del = await page.request.delete(`/api/admin/portfolio/${productId}`, { headers: CSRF });
    expect(del.status()).toBe(200);
  });
});
