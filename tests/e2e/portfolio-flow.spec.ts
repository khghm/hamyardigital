import { expect, test } from "@playwright/test";
import { CSRF, login, makeImage, unique } from "./helpers";

test.describe("Portfolio engine — website project lifecycle", () => {
  test("creates a website project with uploads from disk, gallery controls, draft, publish and public case study", async ({ page }) => {
    test.setTimeout(240_000);
    const title = `پروژه آزمایشی ${unique("site")}`;
    const slug = unique("e2e-website");
    const cover = await makeImage(`cover-${slug}.png`, 1400, 900, "#1f3a5f");
    const composition = await makeImage(`comp-${slug}.png`, 1600, 1000, "#e3dccb");
    const desktop = await makeImage(`desktop-${slug}.png`, 1440, 900, "#2c4a6e");
    const mobile = await makeImage(`mobile-${slug}.png`, 390, 844, "#f0ebe0");
    const pageA = await makeImage(`page-a-${slug}.png`, 1440, 900, "#496b8a");
    const pageB = await makeImage(`page-b-${slug}.png`, 1440, 900, "#6b8aa8");
    const pageC = await makeImage(`page-c-${slug}.png`, 1440, 900, "#8aa6bf");

    await login(page);
    await page.goto("/admin/portfolio/new");

    // Step 1: choose the product type from the type chooser
    await expect(page.getByRole("heading", { name: "چه نوع محصول دیجیتالی می‌سازید؟" })).toBeVisible();
    await page.locator("button", { hasText: "وب‌سایت شرکتی، سازمانی یا برند" }).click();

    // Step 2: fill the website-specific form
    await page.fill("#p-title", title);
    await page.fill("#p-slug", slug);
    await page.selectOption("#p-industry", { index: 1 });
    await page.fill("#p-summary", "وب‌سایت آزمایشی ساخته‌شده در تست خودکار برای بررسی کامل چرخه انتشار محصول دیجیتال.");
    await page.fill("#content-brief", "بریف آزمایشی برای تست خودکار");
    await page.fill("#content-features", "طراحی واکنش‌گرا\nپنل مدیریت");

    // Step 3: upload every required image slot from disk.
    // In dev mode the first upload compiles the route; a concurrent dev recompile can produce a transient 5xx,
    // so use the uploader's own retry button once if the first attempt fails.
    async function uploadSlot(slot: string, files: string | string[], expectCount = 1) {
      const root = page.locator(`[data-slot="${slot}"]`);
      await root.locator('input[type="file"]').setInputFiles(files);
      const items = root.locator("li");
      try {
        await expect(items).toHaveCount(expectCount, { timeout: 25_000 });
        await expect(root.locator("li img").first()).toBeVisible({ timeout: 10_000 });
      } catch {
        const retry = root.getByRole("button", { name: "تلاش دوباره" });
        await expect(retry).toBeVisible({ timeout: 5_000 });
        await retry.click();
        await expect(items).toHaveCount(expectCount, { timeout: 40_000 });
        await expect(root.locator("li img").first()).toBeVisible();
      }
    }

    await uploadSlot("cover", cover);
    await uploadSlot("responsive_composition", composition);
    await uploadSlot("desktop_preview", desktop);
    await uploadSlot("mobile_preview", mobile);

    // Multiple internal pages in one upload (multi-select)
    await uploadSlot("page_screenshot", [pageA, pageB, pageC], 3);
    await expect(page.locator('[data-slot="page_screenshot"]').getByText("۳ فایل بارگذاری شد")).toBeVisible();

    // Alt text for one internal page
    const altInputs = page.locator('[data-slot="page_screenshot"] li input[id^="img-alt-"]');
    await altInputs.first().fill("صفحه خدمات پروژه آزمایشی");

    // Reorder gallery: move the last page up and confirm order changes
    const titlesBefore = await page.locator('[data-slot="page_screenshot"] li input[id^="img-title-"]').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
    const firstThumbBefore = await page.locator('[data-slot="page_screenshot"] li img').first().getAttribute("src");
    await page.locator('[data-slot="page_screenshot"] li').nth(2).getByRole("button", { name: "انتقال به بالا" }).click();
    await page.locator('[data-slot="page_screenshot"] li').nth(1).getByRole("button", { name: "انتقال به بالا" }).click();
    const firstThumbAfter = await page.locator('[data-slot="page_screenshot"] li img').first().getAttribute("src");
    expect(firstThumbAfter).not.toBe(firstThumbBefore);
    expect(titlesBefore.length).toBe(3);

    // Step 4: save as draft
    await page.getByRole("button", { name: "ذخیره پیش‌نویس" }).click();
    await expect(page).toHaveURL(/\/admin\/portfolio\/[a-z0-9]+\?created=1/, { timeout: 30_000 });
    await expect(page.getByText("ویرایش محصول دیجیتال")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("پیش‌نویس پروژه ذخیره شد")).toBeVisible();
    await expect(page.locator("#p-title")).toHaveValue(title);
    const editUrl = page.url().split("?")[0];
    const productId = editUrl.split("/").pop() as string;
    await expect(page.getByText("پیش‌نویس", { exact: true }).first()).toBeVisible();

    // Draft is not reachable on the public site
    const draftRes = await page.request.get(`/portfolio/${slug}`);
    expect(draftRes.status()).toBe(404);

    // Step 5: edit the draft and publish
    await page.fill("#p-summary", "خلاصه ویرایش‌شده در تست خودکار برای بررسی ویرایش پیش از انتشار نهایی پروژه.");
    await page.getByRole("button", { name: "ذخیره و انتشار" }).click();
    await expect(page.getByText("تغییرات ذخیره و پروژه منتشر شد.")).toBeVisible({ timeout: 30_000 });

    // Step 6: the published project appears on the public portfolio
    await page.goto("/portfolio");
    await page.fill("#filter-q", title);
    await page.locator('form[role="search"] button[type="submit"]').click();
    await page.waitForURL(/\/portfolio\?.*q=/);
    await expect(page.getByRole("link", { name: new RegExp(title) }).first()).toBeVisible({ timeout: 15_000 });

    // Step 7: case study page shows content, gallery and a working lightbox
    await page.goto(`/portfolio/${slug}`);
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(page.getByText("پروژه مفهومی").first()).toBeVisible();
    await expect(page.getByAltText("صفحه خدمات پروژه آزمایشی").first()).toBeAttached();

    await page.getByRole("button", { name: /بزرگ‌نمایی تصویر/ }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    // Step 8: cleanup — delete via API so repeated test runs stay clean
    const del = await page.request.delete(`/api/admin/portfolio/${productId}`, { headers: CSRF });
    expect(del.status()).toBe(200);
    const gone = await page.request.get(`/portfolio/${slug}`);
    expect(gone.status()).toBe(404);
  });

  test("publishing an incomplete project is blocked and the checklist is shown", async ({ page }) => {
    await login(page);
    const title = `ناقص ${unique("draft")}`;
    await page.goto("/admin/portfolio/new?type=website");
    await page.fill("#p-title", title);
    await page.selectOption("#p-industry", { index: 1 });
    await page.fill("#p-summary", "این پروژه عمداً بدون تصویر ساخته شده تا خطای انتشار بررسی شود.");
    await page.getByRole("button", { name: "ذخیره و انتشار" }).click();
    await expect(page).toHaveURL(/\/admin\/portfolio\/[a-z0-9]+\?created=1/, { timeout: 30_000 });
    const dialog = page.getByRole("dialog", { name: "موارد نیازمند اصلاح" });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog.getByText("حداقل یک تصویر").first()).toBeVisible();
    await dialog.getByRole("button", { name: "متوجه شدم" }).click();

    const id = page.url().split("?")[0].split("/").pop() as string;
    const del = await page.request.delete(`/api/admin/portfolio/${id}`, { headers: CSRF });
    expect(del.status()).toBe(200);
  });
});
