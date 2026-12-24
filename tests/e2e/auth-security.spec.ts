import { expect, test } from "@playwright/test";
import { BASE, CSRF, login, logout, unique } from "./helpers";

test.describe("Authentication and admin access", () => {
  test("demo admin account signs in during development and shows the real dashboard", async ({ page }) => {
    await login(page);
    await expect(page.getByRole("heading", { name: "داشبورد", level: 1 })).toBeVisible();
    await expect(page.getByText("پروژه‌های منتشرشده")).toBeVisible();
    await expect(page.getByText("حساب نمایشی (توسعه)")).toBeVisible();
  });

  test("wrong password and unknown user are rejected with a clear message", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill("#login-username", "admin");
    await page.fill("#login-password", "wrong-password");
    await page.click('button[type="submit"]');
    await expect(page.getByRole("alert").filter({ hasText: "نام کاربری یا رمز عبور" })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("anonymous visitors are redirected from admin pages and API returns 401", async ({ page, request }) => {
    for (const path of ["/admin", "/admin/portfolio", "/admin/media", "/admin/leads", "/admin/settings"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login\?next=/);
    }
    expect((await request.get("/api/media")).status()).toBe(401);
    expect((await request.post("/api/admin/portfolio", { headers: CSRF, data: {} })).status()).toBe(401);
    expect((await request.post("/api/admin/faqs", { headers: CSRF, data: {} })).status()).toBe(401);
    expect((await request.put("/api/admin/settings", { headers: CSRF, data: {} })).status()).toBe(401);
    expect((await request.delete("/api/admin/pages/any-id", { headers: CSRF })).status()).toBe(401);
    expect((await request.patch("/api/admin/leads/any-id", { headers: CSRF, data: {} })).status()).toBe(401);
  });

  test("logout revokes the session on the server", async ({ page }) => {
    await login(page);
    expect((await page.request.get("/api/media")).status()).toBe(200);
    await logout(page);
    const after = await page.request.get("/api/media");
    expect(after.status()).toBe(401);
    await page.goto("/admin/leads");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("editor can manage content but cannot change settings or users", async ({ page }) => {
    await login(page, "editor", "editor123");
    await page.goto("/admin/services");
    await expect(page.getByRole("button", { name: "خدمت جدید" })).toBeVisible();

    const settings = await page.request.put("/api/admin/settings", { headers: CSRF, data: { brand: { nameFa: "Hacked" } } });
    expect(settings.status()).toBe(403);
    const users = await page.request.post("/api/admin/users", {
      headers: CSRF,
      data: { name: "X", username: "x_user", role: "ADMIN", password: "Passw0rd1" },
    });
    expect(users.status()).toBe(403);

    // the settings section is not readable for editors at all (server-side redirect)
    await page.goto("/admin/settings");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("navigation", { name: "ناوبری پنل مدیریت" }).getByRole("link", { name: "تنظیمات سایت" })).toHaveCount(0);
  });

  test("viewer has read-only access in the UI and in the API", async ({ page }) => {
    await login(page, "viewer", "viewer123");
    await page.goto("/admin/portfolio");
    await expect(page.getByRole("heading", { name: "محصولات دیجیتال" })).toBeVisible();
    await expect(page.getByRole("link", { name: "نمونه‌کار جدید" })).toHaveCount(0);
    await page.goto("/admin/services");
    await expect(page.getByRole("button", { name: "خدمت جدید" })).toHaveCount(0);

    const post = await page.request.post("/api/admin/faqs", {
      headers: CSRF,
      data: { question: "آیا بیننده می‌تواند بسازد؟", answer: "خیر، این درخواست باید رد شود.", category: "عمومی" },
    });
    expect(post.status()).toBe(403);
    // viewer cannot even open users or settings sections (server-side redirect)
    await page.goto("/admin/users");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "کاربران و نقش‌ها" })).toHaveCount(0);
    await page.goto("/admin/settings");
    await expect(page).toHaveURL(/\/admin$/);
  });
});

test.describe("Security controls", () => {
  test("CSRF: mutations without same-origin or custom header are rejected", async ({ page, request }) => {
    // public lead endpoint without CSRF header → 403
    const anon = await request.post("/api/leads", {
      data: { name: "بدون هدر", email: "a@b.co", message: "پیام آزمایشی برای بررسی CSRF", source: "contact" },
      headers: { "Content-Type": "application/json" },
    });
    expect(anon.status()).toBe(403);

    await login(page);
    const noHeader = await page.request.post("/api/admin/faqs", {
      data: { question: "پرسش بدون هدر", answer: "این درخواست باید رد شود.", category: "عمومی" },
      headers: { "Content-Type": "application/json" },
    });
    expect(noHeader.status()).toBe(403);

    const evilOrigin = await page.request.post("/api/admin/faqs", {
      data: { question: "پرسش مبدأ نامعتبر", answer: "این درخواست باید رد شود.", category: "عمومی" },
      headers: { "Content-Type": "application/json", Origin: "https://evil.example", "X-Requested-With": "hamyar-fetch" },
    });
    expect(evilOrigin.status()).toBe(403);

    const ok = await page.request.post("/api/admin/faqs", {
      headers: CSRF,
      data: { question: "پرسش معتبر برای پاک‌سازی", answer: "این مورد فقط برای تست CSRF ساخته شده است.", category: "عمومی", sortOrder: 99 },
    });
    expect(ok.status()).toBe(201);
    const created = (await ok.json()).data.faq;
    const del = await page.request.delete(`/api/admin/faqs/${created.id}`, { headers: CSRF });
    expect(del.status()).toBe(200);
  });

  test("upload endpoint enforces CSRF and authentication", async ({ page, request }) => {
    const buffer = Buffer.from("fake");
    const anon = await request.post("/api/media/upload", {
      multipart: { files: { name: "x.png", mimeType: "image/png", buffer } },
    });
    expect(anon.status()).toBe(403);
    const anonWithHeader = await request.post("/api/media/upload", {
      headers: CSRF,
      multipart: { files: { name: "x.png", mimeType: "image/png", buffer } },
    });
    expect(anonWithHeader.status()).toBe(401);

    await login(page);
    const noHeader = await page.request.post("/api/media/upload", {
      multipart: { files: { name: "x.png", mimeType: "image/png", buffer } },
    });
    expect(noHeader.status()).toBe(403);
  });

  test("open redirect is blocked after login", async ({ page }) => {
    await page.goto("/admin/login?next=https://evil.example/steal");
    await page.fill("#login-username", "admin");
    await page.fill("#login-password", "admin123");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin", { timeout: 30_000 });
    expect(page.url().startsWith(BASE)).toBe(true);
    expect(page.url()).not.toContain("evil.example");
  });

  test("stored XSS in leads is rendered as inert text and honeypot submissions are dropped", async ({ page, request }) => {
    const xssName = unique("xss");
    const payload = '<script>window.__hamyarXss=1</script><img src=x onerror="window.__hamyarXss=2">';
    const res = await request.post("/api/leads", {
      headers: { ...CSRF, "Content-Type": "application/json", Origin: BASE },
      data: { name: xssName, email: "xss@example.com", message: `پیام آزمایشی ${payload} پایان`, source: "project" },
    });
    expect(res.status()).toBe(201);

    const honeypotName = unique("bot");
    const bot = await request.post("/api/leads", {
      headers: { ...CSRF, "Content-Type": "application/json", Origin: BASE },
      data: { name: honeypotName, email: "bot@example.com", message: "پیام ربات که نباید ذخیره شود", source: "contact", website: "http://spam.example" },
    });
    expect(bot.status()).toBe(200);

    await login(page);
    await page.goto("/admin/leads");
    await page.fill("#leads-search", xssName);
    await page.getByRole("link", { name: new RegExp(xssName) }).click();
    await expect(page.getByRole("heading", { name: xssName, level: 1 })).toBeVisible();
    await expect(page.getByText("window.__hamyarXss=1", { exact: false })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).__hamyarXss)).toBeUndefined();

    await page.goto("/admin/leads");
    await page.fill("#leads-search", honeypotName);
    await expect(page.getByText("سرنخی با این فیلترها پیدا نشد")).toBeVisible();
  });

  test("security headers are present on public pages", async ({ request }) => {
    const res = await request.get("/");
    expect(res.status()).toBe(200);
    const headers = res.headers();
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  });
});
