import { expect, test } from "@playwright/test";
import { BASE, login, unique } from "./helpers";

test.describe("Leads, content and public pages", () => {
  test("contact form saves a real lead that the admin can track, note and convert", async ({ page }) => {
    const tag = unique("lead");
    const name = `کاربر آزمایشی ${tag}`;
    await page.goto("/contact");
    await page.fill("#lead-name", name);
    await page.fill("#lead-email", `${tag}@example.com`);
    await page.fill("#lead-phone", `0912${String(Date.now()).slice(-7)}`);
    await page.fill("#lead-subject", "درخواست آزمایشی از تست خودکار");
    await page.fill("#lead-message", "سلام، این یک پیام آزمایشی برای بررسی کامل فرم تماس و مدیریت سرنخ است.");
    await page.locator('form button[type="submit"]').first().click();
    await expect(page.getByRole("status").filter({ hasText: "پیام شما ثبت شد" })).toBeVisible({ timeout: 20_000 });

    await login(page);
    await page.goto("/admin/leads");
    await page.fill("#leads-search", name);
    await page.getByRole("link", { name: new RegExp(name) }).click();
    await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
    await expect(page.getByText("درخواست آزمایشی از تست خودکار")).toBeVisible();

    await page.selectOption("#lead-status", "contacted");
    await page.selectOption("#lead-priority", "high");
    await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(page.getByText("تغییرات سرنخ ذخیره شد.")).toBeVisible();
    await expect(page.getByText("وضعیت سرنخ به «تماس گرفته شد» تغییر کرد.")).toBeVisible();

    await page.fill("#note-content", "یادداشت آزمایشی: مشتری برای جلسه هفته آینده هماهنگ شد.");
    await page.fill("#note-outcome", "جلسه هماهنگ شد");
    await page.getByRole("button", { name: "ثبت در تاریخچه" }).click();
    await expect(page.getByText("یادداشت آزمایشی: مشتری برای جلسه هفته آینده هماهنگ شد.")).toBeVisible();

    await page.getByRole("button", { name: "تبدیل به مشتری" }).click();
    await expect(page.getByText(/تبدیل شد/).first()).toBeVisible({ timeout: 15_000 });

    await page.goto("/admin/customers");
    await page.fill("#crud-search-customers", name);
    await expect(page.getByRole("cell", { name: new RegExp(tag) })).toBeVisible();
    await expect(page.getByText(`${tag}@example.com`)).toBeVisible();
  });

  test("a new service created in the admin panel appears on the public services page", async ({ page }) => {
    test.setTimeout(120_000);
    const title = `خدمت آزمایشی ${unique("svc")}`;
    await login(page);
    await page.goto("/admin/services");
    await page.getByRole("button", { name: "خدمت جدید" }).click();
    const dialog = page.getByRole("dialog", { name: "خدمت جدید" });
    await dialog.locator("#crud-services-title").fill(title);
    await dialog.locator("#crud-services-tagline").fill("شعار آزمایشی خدمت جدید");
    await dialog.locator("#crud-services-summary").fill("خلاصه آزمایشی خدمت جدید که در تست خودکار ساخته شده است.");
    await dialog.locator("#crud-services-features").fill("قابلیت اول\nقابلیت دوم");
    await dialog.getByRole("button", { name: "ایجاد و ذخیره" }).click();
    await expect(page.getByText("خدمت جدید ایجاد شد.")).toBeVisible();

    await page.goto("/services");
    await expect(page.getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();

    // cleanup through the UI
    await page.goto("/admin/services");
    const row = page.locator("tr", { hasText: title });
    await row.getByRole("button", { name: "ویرایش" }).click();
    const editDialog = page.getByRole("dialog", { name: "ویرایش خدمت" });
    await editDialog.getByRole("button", { name: "حذف", exact: true }).click();
    await page.getByRole("dialog", { name: "حذف خدمت" }).getByRole("button", { name: "حذف قطعی" }).click();
    await expect(page.getByText("خدمت حذف شد.")).toBeVisible();
  });

  test("publishing a blog post makes it readable on the public blog", async ({ page }) => {
    test.setTimeout(120_000);
    const title = `مقاله آزمایشی ${unique("post")}`;
    const slug = unique("e2e-post");
    await login(page);
    await page.goto("/admin/blog");
    await page.getByRole("button", { name: "مقاله جدید" }).click();
    const dialog = page.getByRole("dialog", { name: "مقاله جدید" });
    await dialog.locator("#crud-posts-title").fill(title);
    await dialog.locator("#crud-posts-slug").fill(slug);
    await dialog.locator("#crud-posts-excerpt").fill("خلاصه آزمایشی مقاله برای تست خودکار انتشار محتوا در وبلاگ.");
    await dialog.locator("#crud-posts-content").fill("## تیتر آزمایشی\n\nاین متن آزمایشی مقاله است که با **تأکید** و فهرست نمایش داده می‌شود.\n\n- مورد اول\n- مورد دوم");
    await dialog.locator("#crud-posts-status").selectOption("published");
    await dialog.getByRole("button", { name: "ایجاد و ذخیره" }).click();
    await expect(page.getByText("مقاله جدید ایجاد شد.")).toBeVisible();

    await page.goto(`/blog/${slug}`);
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "تیتر آزمایشی" })).toBeVisible();

    await page.goto("/admin/blog");
    const row = page.locator("tr", { hasText: title });
    await row.getByRole("button", { name: "ویرایش" }).click();
    const editDialog = page.getByRole("dialog", { name: "ویرایش مقاله" });
    await editDialog.getByRole("button", { name: "حذف", exact: true }).click();
    await page.getByRole("dialog", { name: "حذف مقاله" }).getByRole("button", { name: "حذف قطعی" }).click();
    await expect(page.getByText("مقاله حذف شد.")).toBeVisible();
  });

  test("FAQ accordion works, sitemap and robots are served, and unknown routes show the 404 page", async ({ page, request }) => {
    await page.goto("/faq");
    const firstItem = page.locator("main details.faq-item").first();
    await expect(firstItem).toBeVisible();
    await expect(firstItem).not.toHaveAttribute("open", "");
    await firstItem.locator("summary").click();
    await expect(firstItem).toHaveAttribute("open", "");
    await expect(firstItem.locator("div")).toBeVisible();

    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    expect((await health.json()).ok).toBe(true);

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    expect(xml).toContain("/portfolio/arka-architecture");
    expect(xml).not.toContain(`${BASE}/admin`);
    expect(xml).not.toContain("/admin/login");

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Disallow: /admin");

    const missing = await page.goto("/this-page-does-not-exist-e2e");
    expect(missing?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("این صفحه پیدا نشد");
    await expect(page.getByRole("link", { name: "صفحه اصلی" })).toBeVisible();

    const missingProject = await page.goto("/portfolio/no-such-project-e2e");
    expect(missingProject?.status()).toBe(404);
  });

  test("public page SEO: title, description, canonical, Open Graph and structured data", async ({ page }) => {
    await page.goto("/portfolio/arka-architecture");
    await expect(page).toHaveTitle(/آرکا/);
    const desc = await page.locator('meta[name="description"]').getAttribute("content");
    expect(desc && desc.length).toBeGreaterThan(20);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toContain("/portfolio/arka-architecture");
    const og = await page.locator('meta[property="og:title"]').getAttribute("content");
    expect(og).toBeTruthy();
    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(jsonLd).toBeTruthy();
    const parsed = JSON.parse(jsonLd as string);
    expect(JSON.stringify(parsed)).toMatch(/Organization|BreadcrumbList|CreativeWork|WebSite/);

    // images from the case study are served locally with dimension attributes
    const img = page.locator('main img[src*="/api/media/"]').first();
    await expect(img).toBeVisible();
    const res = await page.request.get((await img.getAttribute("src")) as string);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/image\/webp/);
  });
});
