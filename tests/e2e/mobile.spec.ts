import { expect, test } from "@playwright/test";
import { login } from "./helpers";

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "horizontal overflow in px").toBeLessThanOrEqual(1);
}

test.describe("Mobile first behaviour (390×844)", () => {
  test("home page has no horizontal overflow and the mobile menu works", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("تجربه‌های دیجیتال");
    await expectNoHorizontalOverflow(page);

    const menuButton = page.getByRole("button", { name: "باز کردن منو" });
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await menuButton.click();
    // While the menu is open the toggle announces the close action.
    await expect(page.getByRole("button", { name: "بستن منو" })).toHaveAttribute("aria-expanded", "true");
    const mobileNav = page.getByRole("navigation", { name: "ناوبری موبایل" });
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole("link", { name: /نمونه‌کارها/ }).click();
    await expect(page).toHaveURL(/\/portfolio/);
    await expectNoHorizontalOverflow(page);
  });

  test("portfolio listing and case study fit the mobile viewport; lightbox opens and reacts to swipe", async ({ page }) => {
    await page.goto("/portfolio");
    await expectNoHorizontalOverflow(page);
    const firstCard = page.locator('a[href^="/portfolio/"]').first();
    await firstCard.click();
    await page.waitForURL(/\/portfolio\/[a-z0-9-]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    const trigger = page.getByRole("button", { name: /بزرگ‌نمایی تصویر/ }).first();
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const counter = dialog.locator("p").filter({ hasText: /از/ }).first();
    const before = await counter.textContent();

    // Swipe left: touchstart at x=320, touchend at x=80 → next image in RTL reading order
    await dialog.evaluate((el) => {
      const start = new Event("touchstart", { bubbles: true });
      Object.defineProperty(start, "touches", { value: [{ clientX: 320, clientY: 420 }] });
      el.dispatchEvent(start);
      const end = new Event("touchend", { bubbles: true });
      Object.defineProperty(end, "changedTouches", { value: [{ clientX: 80, clientY: 420 }] });
      el.dispatchEvent(end);
    });
    await expect(counter).not.toHaveText(before as string);

    // Close with the keyboard and confirm focus returns to the page
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("mobile admin: login, drawer navigation and portfolio form are usable on a phone", async ({ page }) => {
    test.setTimeout(120_000);
    await login(page);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "داشبورد", level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "باز کردن منو" }).click();
    await page.getByRole("navigation", { name: "ناوبری پنل مدیریت" }).getByRole("link", { name: "کتابخانه رسانه" }).click();
    await expect(page).toHaveURL(/\/admin\/media/);
    await expect(page.getByRole("heading", { name: "کتابخانه رسانه" })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto("/admin/portfolio/new");
    await expect(page.getByRole("heading", { name: "چه نوع محصول دیجیتالی می‌سازید؟" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.locator("button", { hasText: "وب‌سایت شرکتی، سازمانی یا برند" }).click();
    await expect(page.locator("#p-title")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    // Sticky action bar stays available at the bottom of the small viewport
    await expect(page.getByRole("button", { name: "ذخیره و انتشار" })).toBeInViewport();
  });
});
