/**
 * Dev-only pre-warm for E2E stability.
 * In `next dev`, the first request to a route compiles it and can trigger a full reload in an open browser tab
 * (which resets half-filled forms). This script visits the admin pages and API routes once in a real browser
 * so the later E2E run finds everything already compiled.
 *
 * Run: npx tsx scripts/prewarm.ts   (or: npm run e2e:prewarm)
 */
import { chromium } from "@playwright/test";
import { login, makeImage, CSRF } from "../tests/e2e/helpers";

const BASE = process.env.APP_URL || "http://127.0.0.1:3300";

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 1000 }, locale: "fa-IR" });
  const page = await ctx.newPage();

  // Public pages
  for (const p of ["/", "/portfolio", "/portfolio/arka-architecture", "/services", "/services/website-design", "/contact", "/consultation", "/faq", "/blog", "/blog/why-admin-panel-matters", "/about", "/industries", "/process", "/privacy"]) {
    await page.goto(p, { waitUntil: "networkidle", timeout: 90_000 }).catch(() => {});
  }

  await login(page);
  // Admin pages (client + server bundles)
  for (const p of ["/admin", "/admin/portfolio", "/admin/portfolio/new", "/admin/media", "/admin/leads", "/admin/services", "/admin/industries", "/admin/pages", "/admin/blog", "/admin/faq", "/admin/customers", "/admin/users", "/admin/activity", "/admin/settings"]) {
    await page.goto(p, { waitUntil: "networkidle", timeout: 90_000 }).catch(() => {});
  }

  // API routes used by the E2E suite: upload + portfolio create/update/publish/status + delete
  await page.goto("/admin/portfolio/new", { waitUntil: "networkidle", timeout: 90_000 }).catch(() => {});
  const file = await makeImage("prewarm.png", 64, 64, "#888888");
  const up = await page.request.post("/api/media/upload", { headers: CSRF, multipart: { files: { name: "prewarm.png", mimeType: "image/png", buffer: (await import("node:fs")).readFileSync(file) } } });
  const upJson = await up.json().catch(() => null);
  const mediaId = upJson?.data?.assets?.[0]?.id as string | undefined;

  const created = await page.request.post("/api/admin/portfolio", {
    headers: CSRF,
    data: {
      title: "پیش‌گرم کردن مسیرها",
      type: "other",
      origin: "internal_demo",
      summary: "محصول موقت برای پیش‌گرم کردن مسیرهای سرور در حالت توسعه؛ بلافاصله حذف می‌شود.",
      ...(mediaId ? { images: [{ mediaId, role: "cover", sortOrder: 0 }] } : {}),
    },
  });
  const createdJson = await created.json().catch(() => null);
  const id = createdJson?.data?.product?.id as string | undefined;
  if (id) {
    await page.request.patch(`/api/admin/portfolio/${id}`, { headers: CSRF, data: { summary: "محصول موقت پیش‌گرم؛ این متن برای فعال شدن مسیر ویرایش به‌روز شد." } });
    await page.request.post(`/api/admin/portfolio/${id}/publish`, { headers: CSRF });
    await page.request.post(`/api/admin/portfolio/${id}/status`, { headers: CSRF, data: { status: "draft" } });
    await page.request.delete(`/api/admin/portfolio/${id}`, { headers: CSRF });
  }
  if (mediaId) await page.request.delete(`/api/media/${mediaId}`, { headers: CSRF });

  // Content CRUD routes
  await page.request.post("/api/admin/services", { headers: CSRF, data: { title: "سرویس پیش‌گرم", slug: `prewarm-${Date.now().toString(36)}`, tagline: "موقت", summary: "سرویس موقت برای پیش‌گرم کردن مسیر سرویس‌ها در حالت توسعه.", features: [], deliverables: [], process: [], published: false } }).catch(() => {});
  await page.request.post("/api/admin/faqs", { headers: CSRF, data: { question: "پرسش پیش‌گرم؟", answer: "پاسخ موقت برای پیش‌گرم کردن مسیر پرسش‌های متداول در حالت توسعه.", category: "عمومی", published: false } }).catch(() => {});
  await page.request.post("/api/leads", { headers: { ...CSRF, Origin: BASE }, data: { name: "پیش‌گرم", phone: "09120000001", message: "پیام موقت برای پیش‌گرم کردن مسیر ثبت سرنخ در حالت توسعه.", source: "contact", website: "prewarm-honeypot" } }).catch(() => {});

  console.log("prewarm done");
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
