/**
 * Lightweight structural accessibility audit (no third-party dependency).
 * Checks per page: lang/dir, single h1, heading order, image alt, accessible names for controls/links,
 * form labels, duplicate ids, landmarks, skip link.
 * Output: docs/a11y-audit.json + console summary.
 * Run: npx tsx scripts/a11y-audit.ts   (dev or prod server on APP_URL)
 */
import { chromium, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.APP_URL || "http://127.0.0.1:3300";
const OUT = path.join(process.cwd(), "docs", "a11y-audit.json");

const PAGES: { name: string; path: string; auth?: boolean }[] = [
  { name: "home", path: "/" },
  { name: "about", path: "/about" },
  { name: "services", path: "/services" },
  { name: "service-detail", path: "/services/website-design" },
  { name: "industries", path: "/industries" },
  { name: "process", path: "/process" },
  { name: "portfolio", path: "/portfolio" },
  { name: "case-study", path: "/portfolio/arka-architecture" },
  { name: "contact", path: "/contact" },
  { name: "consultation", path: "/consultation" },
  { name: "faq", path: "/faq" },
  { name: "blog", path: "/blog" },
  { name: "blog-post", path: "/blog/why-admin-panel-matters" },
  { name: "privacy", path: "/privacy" },
  { name: "terms", path: "/terms" },
  { name: "not-found", path: "/this-page-does-not-exist" },
  { name: "admin-login", path: "/admin/login" },
  { name: "admin-dashboard", path: "/admin", auth: true },
  { name: "admin-portfolio-new", path: "/admin/portfolio/new", auth: true },
  { name: "admin-media", path: "/admin/media", auth: true },
  { name: "admin-leads", path: "/admin/leads", auth: true },
];

type Issue = { rule: string; detail: string };
type Result = { page: string; url: string; issues: Issue[] };

async function audit(page: Page): Promise<Issue[]> {
  return page.evaluate(() => {
    // tsx/esbuild injects __name(...) helpers into named inner functions; provide it inside the page context.
    (globalThis as unknown as { __name: (fn: unknown) => unknown }).__name = (fn) => fn;
    const issues: { rule: string; detail: string }[] = [];
    const doc = document;
    const html = doc.documentElement;
    if (html.getAttribute("lang") !== "fa") issues.push({ rule: "html-lang", detail: `lang=${html.getAttribute("lang")}` });
    if (html.getAttribute("dir") !== "rtl") issues.push({ rule: "html-dir", detail: `dir=${html.getAttribute("dir")}` });

    const h1s = Array.from(doc.querySelectorAll("h1"));
    if (h1s.length !== 1) issues.push({ rule: "single-h1", detail: `h1 count=${h1s.length}` });

    // Heading order: no skipped levels
    const headings = Array.from(doc.querySelectorAll("h1,h2,h3,h4,h5,h6")).filter((h) => h.getClientRects().length > 0);
    let prev = 0;
    for (const h of headings) {
      const level = Number(h.tagName[1]);
      if (prev && level > prev + 1) {
        issues.push({ rule: "heading-order", detail: `h${prev} → h${level}: "${(h.textContent || "").trim().slice(0, 40)}"` });
        break;
      }
      prev = level;
    }

    const imgs = Array.from(doc.querySelectorAll("img"));
    const noAlt = imgs.filter((i) => !i.hasAttribute("alt"));
    if (noAlt.length) issues.push({ rule: "img-alt-attr", detail: `${noAlt.length} img without alt attribute` });
    const emptyAltOnContent = imgs.filter((i) => i.getAttribute("alt") === "" && (i.getAttribute("src") || "").includes("/api/media/") && !i.closest("button,a") && !i.closest("[aria-hidden='true']"));
    if (emptyAltOnContent.length) issues.push({ rule: "img-alt-empty", detail: `${emptyAltOnContent.length} content img with empty alt` });

    const nameOf = (el: Element) => (el.getAttribute("aria-label") || el.getAttribute("title") || (el.textContent || "")).trim();
    const buttons = Array.from(doc.querySelectorAll("button"));
    const unnamedButtons = buttons.filter((b) => !nameOf(b) && b.getClientRects().length > 0);
    if (unnamedButtons.length) issues.push({ rule: "button-name", detail: `${unnamedButtons.length} button without accessible name` });

    const links = Array.from(doc.querySelectorAll("a"));
    const unnamedLinks = links.filter((a) => !nameOf(a) && !a.querySelector("img[alt]") && a.getClientRects().length > 0);
    if (unnamedLinks.length) issues.push({ rule: "link-name", detail: `${unnamedLinks.length} link without accessible name` });

    const controls = Array.from(doc.querySelectorAll("input,select,textarea")).filter((c) => (c as HTMLInputElement).type !== "hidden");
    const unlabeled = controls.filter((c) => {
      const id = c.getAttribute("id");
      if (c.getAttribute("aria-label") || c.getAttribute("aria-labelledby") || c.getAttribute("title")) return false;
      if (id && doc.querySelector(`label[for="${CSS.escape(id)}"]`)) return false;
      if (c.closest("label")) return false;
      return true;
    });
    // Hidden/sr-only file inputs wrapped in a label are handled by closest("label"); report the rest.
    const visibleUnlabeled = unlabeled.filter((c) => c.getClientRects().length > 0 && !c.classList.contains("sr-only"));
    if (visibleUnlabeled.length) issues.push({ rule: "control-label", detail: `${visibleUnlabeled.length} visible control without label` });

    const ids = Array.from(doc.querySelectorAll("[id]")).map((e) => e.id);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dup.length) issues.push({ rule: "duplicate-id", detail: dup.slice(0, 5).join(", ") });

    const landmarks = { main: doc.querySelectorAll("main").length, nav: doc.querySelectorAll("nav").length };
    if (landmarks.main !== 1) issues.push({ rule: "landmark-main", detail: `main count=${landmarks.main}` });
    if (!doc.querySelector("header") && !doc.querySelector("[role='banner']")) issues.push({ rule: "landmark-header", detail: "no header" });
    if (!doc.querySelector("footer") && !doc.querySelector("[role='contentinfo']")) issues.push({ rule: "landmark-footer", detail: "no footer" });
    const navs = Array.from(doc.querySelectorAll("nav"));
    const unnamedNavs = navs.filter((n) => !n.getAttribute("aria-label") && !n.getAttribute("aria-labelledby"));
    if (navs.length > 1 && unnamedNavs.length) issues.push({ rule: "nav-name", detail: `${unnamedNavs.length} of ${navs.length} nav without name` });

    const skip = doc.querySelector("a[href^='#']");
    const hasSkip = !!skip && /پرش|رفتن به محتوا|محتوا/.test(skip.textContent || "");
    if (!hasSkip) issues.push({ rule: "skip-link", detail: "no skip-to-content link" });

    return issues;
  });
}

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 1000 }, locale: "fa-IR" });
  const page = await ctx.newPage();
  const results: Result[] = [];
  let loggedIn = false;

  for (const def of PAGES) {
    if (def.auth && !loggedIn) {
      const res = await ctx.request.post(`${BASE}/api/auth/login`, { headers: { Origin: BASE }, data: { username: "admin", password: "admin123" } });
      if (!res.ok()) throw new Error(`a11y login failed ${res.status()}`);
      loggedIn = true;
    }
    const res = await page.goto(def.path, { waitUntil: "networkidle", timeout: 60_000 }).catch(() => null);
    await page.waitForTimeout(400);
    const status = res?.status() ?? 0;
    const issues = await audit(page);
    if (status !== 200 && def.name !== "not-found") issues.unshift({ rule: "http-status", detail: `status=${status}` });
    if (def.name === "not-found" && status !== 404) issues.unshift({ rule: "http-status", detail: `status=${status} (expected 404)` });
    results.push({ page: def.name, url: def.path, issues });
    await page.goto("about:blank");
  }

  fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), base: BASE, results }, null, 2));
  await browser.close();
  let total = 0;
  for (const r of results) {
    total += r.issues.length;
    console.log(`${r.issues.length === 0 ? "OK  " : "ISSUE"} ${r.page}${r.issues.length ? " :: " + r.issues.map((i) => `${i.rule} (${i.detail})`).join("; ") : ""}`);
  }
  console.log(`pages=${results.length} totalIssues=${total}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
