import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

export const BASE = process.env.E2E_BASE_URL || "http://127.0.0.1:3300";
export const CSRF = { "X-Requested-With": "hamyar-fetch" };

export const FIXTURE_DIR = path.join(os.tmpdir(), "hamyar-e2e-fixtures");
fs.mkdirSync(FIXTURE_DIR, { recursive: true });

export async function makeImage(name: string, width = 1280, height = 800, color = "#335577"): Promise<string> {
  const file = path.join(FIXTURE_DIR, name);
  // Add a tiny random marker so every generated fixture has unique bytes.
  // Without it, the media dedupe (by content hash) would return an older asset with a different original name.
  const nonce = crypto.randomInt(0, 0xffffff);
  const marker = { r: (nonce >> 16) & 255, g: (nonce >> 8) & 255, b: nonce & 255 };
  const left = crypto.randomInt(0, Math.max(1, width - 4));
  const top = crypto.randomInt(0, Math.max(1, height - 4));
  await sharp({ create: { width, height, channels: 3, background: color } })
    .composite([{ input: { create: { width: 4, height: 4, channels: 3, background: marker } }, left, top }])
    .png()
    .toFile(file);
  return file;
}

export function makePdf(name: string): string {
  const file = path.join(FIXTURE_DIR, name);
  const content = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`;
  fs.writeFileSync(file, content, "latin1");
  return file;
}

export async function login(page: import("@playwright/test").Page, username = "admin", password = "admin123") {
  await page.goto("/admin/login", { waitUntil: "networkidle" });
  const submit = page.locator('form button[type="submit"]').first();
  const deadline = Date.now() + 60_000;
  // Hydration can reset controlled inputs on a cold dev compile, so re-fill until the submit is enabled and the navigation happens.
  // Next's client-side navigation uses history.replaceState, which Playwright's waitForURL can miss, so poll page.url() instead.
  while (Date.now() < deadline) {
    if (!page.url().includes("/admin/login")) break;
    const u = await page.inputValue("#login-username").catch(() => "");
    const p = await page.inputValue("#login-password").catch(() => "");
    if (u !== username || p !== password) {
      await page.fill("#login-username", username).catch(() => {});
      await page.fill("#login-password", password).catch(() => {});
    }
    if (await submit.isEnabled().catch(() => false)) {
      await submit.click({ timeout: 6_000 }).catch(() => {});
      for (let i = 0; i < 40; i++) {
        await page.waitForTimeout(300);
        if (!page.url().includes("/admin/login")) {
          await page.waitForLoadState("networkidle").catch(() => {});
          return;
        }
      }
    }
    await page.waitForTimeout(300);
  }
  if (!page.url().includes("/admin/login")) {
    await page.waitForLoadState("networkidle").catch(() => {});
    return;
  }
  throw new Error("login failed: the submit button stayed disabled or navigation did not happen");
}

export async function logout(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "خروج" }).click();
  // Logout is a soft navigation (history.replaceState); poll the URL instead of waiting for a load event.
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (page.url().includes("/admin/login")) {
      await page.waitForLoadState("networkidle").catch(() => {});
      return;
    }
    await page.waitForTimeout(200);
  }
  throw new Error(`logout failed: still at ${page.url()}`);
}

/** Uploads one or more files through the admin media API using the page's session cookies. */
export async function apiUpload(page: import("@playwright/test").Page, files: { file: string; name?: string }[], opts: { allowPdf?: boolean } = {}) {
  const results: { id: string; mimeType: string; url: string }[] = [];
  for (const f of files) {
    const buffer = fs.readFileSync(f.file);
    const ext = path.extname(f.file).toLowerCase();
    const mimeType = ext === ".pdf" ? "application/pdf" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/png";
    // next dev can answer with an HTML error page while it compiles routes on demand; retry those transient failures.
    let lastError = "";
    let uploaded: { id: string; mimeType: string; url: string } | null = null;
    for (let attempt = 1; attempt <= 3 && !uploaded; attempt++) {
      const res = await page.request.post("/api/media/upload", {
        headers: CSRF,
        multipart: {
          files: { name: f.name || path.basename(f.file), mimeType, buffer },
          ...(opts.allowPdf ? { allowPdf: "true" } : {}),
        },
      });
      const body = await res.text();
      let json: { ok?: boolean; data?: { assets?: { id: string; mimeType: string; url: string }[] }; error?: string } | null = null;
      try {
        json = JSON.parse(body);
      } catch {
        lastError = `upload returned non-JSON (HTTP ${res.status()}): ${body.slice(0, 120)}`;
        await new Promise((r) => setTimeout(r, 2500));
        continue;
      }
      if (res.ok() && json?.ok && json.data?.assets?.[0]) {
        uploaded = json.data.assets[0];
        break;
      }
      lastError = `upload failed (HTTP ${res.status()}): ${JSON.stringify(json)}`;
      // 4xx is a deliberate rejection (bad type/size/auth); only 5xx is worth retrying.
      if (res.status() < 500) break;
      await new Promise((r) => setTimeout(r, 2500));
    }
    if (!uploaded) throw new Error(lastError || "upload failed");
    results.push(uploaded);
  }
  return results;
}

export function unique(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
}
