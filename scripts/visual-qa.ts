/**
 * Visual QA capture: 14 public pages (+ 4 admin screens) × 8 viewports.
 * Output: docs/visual-qa/<viewport>/<page>.png (full page).
 * Run: npx tsx scripts/visual-qa.ts   (dev server must be running on APP_URL)
 */
import { chromium, type BrowserContext, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.APP_URL || "http://127.0.0.1:3300";
const OUT = path.join(process.cwd(), "docs", "visual-qa");

const VIEWPORTS = [
  { name: "360x800", width: 360, height: 800 },
  { name: "390x844", width: 390, height: 844 },
  { name: "430x932", width: 430, height: 932 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "1280x900", width: 1280, height: 900 },
  { name: "1440x1000", width: 1440, height: 1000 },
  { name: "1920x1080", width: 1920, height: 1080 },
];

type PageDef = { name: string; path: string; auth?: boolean; waitFor?: string };

const PAGES: PageDef[] = [
  { name: "01-home", path: "/" },
  { name: "02-about", path: "/about" },
  { name: "03-services", path: "/services" },
  { name: "04-service-detail", path: "/services/website-design" },
  { name: "05-industries", path: "/industries" },
  { name: "06-process", path: "/process" },
  { name: "07-portfolio", path: "/portfolio" },
  { name: "08-case-study", path: "/portfolio/arka-architecture" },
  { name: "09-contact", path: "/contact" },
  { name: "10-consultation", path: "/consultation" },
  { name: "11-faq", path: "/faq" },
  { name: "12-blog", path: "/blog" },
  { name: "13-blog-post", path: "/blog/why-admin-panel-matters" },
  { name: "14-privacy", path: "/privacy" },
  { name: "15-admin-dashboard", path: "/admin", auth: true, waitFor: "داشبورد" },
  { name: "16-admin-portfolio-new", path: "/admin/portfolio/new", auth: true },
  { name: "17-admin-media", path: "/admin/media", auth: true, waitFor: "کتابخانه رسانه" },
  { name: "18-admin-leads", path: "/admin/leads", auth: true, waitFor: "سرنخ" },
];

async function login(context: BrowserContext) {
  const res = await context.request.post(`${BASE}/api/auth/login`, {
    headers: { Origin: BASE },
    data: { username: process.env.VQA_USER || "admin", password: process.env.VQA_PASS || "admin123" },
  });
  if (!res.ok()) throw new Error(`visual-qa login failed: ${res.status()}`);
}

async function settle(page: Page) {
  // Force lazy images to load eagerly, then scroll through the page so reveal animations finish.
  await page.evaluate(async () => {
    document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => { img.loading = "eager"; });
    const step = Math.max(400, window.innerHeight * 0.9);
    const max = Math.min(document.documentElement.scrollHeight, 16000);
    for (let y = 0; y < max; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 45));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle", { timeout: 1500 }).catch(() => {});
  await page.evaluate(async () => {
    const imgs = Array.from(document.images).filter((i) => !i.complete);
    await Promise.race([
      Promise.all(imgs.map((i) => new Promise((r) => { i.onload = i.onerror = r; }))),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
  });
  await page.waitForTimeout(150);
}

async function main() {
  const browser = await chromium.launch();
  const report: { page: string; viewport: string; url: string; status: number; scrollWidth: number; clientWidth: number; overflow: boolean; file: string }[] = [];
  let overflowCount = 0;

  for (const vp of VIEWPORTS) {
    const dir = path.join(OUT, vp.name);
    fs.mkdirSync(dir, { recursive: true });
    const context = await browser.newContext({
      baseURL: BASE,
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      locale: "fa-IR",
    });
    let loggedIn = false;

    for (const def of PAGES) {
      if (def.auth && !loggedIn) {
        await login(context);
        loggedIn = true;
      }
      const page = await context.newPage();
      let status = 0;
      try {
        const res = await page.goto(def.path, { waitUntil: "domcontentloaded", timeout: 60_000 });
        status = res?.status() ?? 0;
        if (def.waitFor) await page.getByText(def.waitFor).first().waitFor({ timeout: 15_000 }).catch(() => {});
        await settle(page);
        const dims = await page.evaluate(() => {
          const doc = document.documentElement;
          // Find elements that stick out horizontally (common mobile overflow cause).
          const offenders: string[] = [];
          if (doc.scrollWidth > doc.clientWidth + 1) {
            for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
              const r = el.getBoundingClientRect();
              if (r.width > 0 && r.right > doc.clientWidth + 2 && offenders.length < 5) {
                const style = getComputedStyle(el);
                if (style.position === "fixed") continue;
                offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)} (right=${Math.round(r.right)})`);
              }
            }
          }
          return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, offenders };
        });
        if (dims.scrollWidth > dims.clientWidth + 1) {
          overflowCount += 1;
          console.log(`  ! overflow ${vp.name} ${def.name}: ${dims.scrollWidth}>${dims.clientWidth} :: ${dims.offenders.join(" | ")}`);
        }
        const file = path.join(dir, `${def.name}.png`);
        await page.screenshot({ path: file, fullPage: true, animations: "disabled" });
        report.push({ page: def.name, viewport: vp.name, url: def.path, status, scrollWidth: dims.scrollWidth, clientWidth: dims.clientWidth, overflow: dims.scrollWidth > dims.clientWidth + 1, file: path.relative(process.cwd(), file).replace(/\\/g, "/") });
      } catch (err) {
        console.log(`  ! failed ${vp.name} ${def.name}: ${(err as Error).message.split("\n")[0]}`);
        report.push({ page: def.name, viewport: vp.name, url: def.path, status, scrollWidth: 0, clientWidth: 0, overflow: false, file: "" });
      }
      await page.close();
    }
    await context.close();
    console.log(`done ${vp.name}`);
  }

  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ generatedAt: new Date().toISOString(), base: BASE, viewports: VIEWPORTS.map((v) => `${v.width}x${v.height}`), pageCount: PAGES.length, shots: report }, null, 2));
  await browser.close();
  const bad = report.filter((r) => r.status !== 200 || r.overflow || !r.file);
  console.log(`shots=${report.length} bad=${bad.length}`);
  for (const b of bad) console.log(`  BAD ${b.viewport} ${b.page} status=${b.status} overflow=${b.overflow} ${b.scrollWidth}/${b.clientWidth}`);
  console.log(`overflowCount=${overflowCount}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
