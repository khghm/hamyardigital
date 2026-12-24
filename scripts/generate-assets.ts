/* Generates real UI screenshots (from HTML prototypes) for every demo project.
 * Run: npm run assets:generate
 * Output: seed/assets/** (WebP + 2 PDFs) and seed/assets-manifest.json
 */
import { chromium, type Browser, type Page } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import { SITES_1 } from "./proto-sites-1";
import { SITES_2 } from "./proto-sites-2";
import { CATALOGS, CARDS, DASHBOARDS } from "./proto-other";
import type { CardProject, CatalogProject, DashboardProject } from "./proto-types";
import { art, baseCss, esc, FONT_LINK, renderCollage, renderHome, renderInner } from "./proto-render";

const ASSETS = path.resolve(process.cwd(), "seed/assets");
const MANIFEST_PATH = path.resolve(process.cwd(), "seed/assets-manifest.json");

type MImage = { file: string; role: string; title: string; caption?: string; alt: string; device?: string; width: number; height: number };
type Manifest = { projects: Record<string, { images: MImage[] }>; pdfs: Record<string, string> };

async function openPage(browser: Browser, html: string, width: number, height: number): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: "load", timeout: 90000 });
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await page.waitForTimeout(250);
  return page;
}

async function saveWebp(png: Buffer, relFile: string) {
  const out = path.join(ASSETS, relFile);
  await fs.mkdir(path.dirname(out), { recursive: true });
  const { data, info } = await sharp(png).webp({ quality: 80, effort: 4 }).toBuffer({ resolveWithObject: true });
  await fs.writeFile(out, data);
  return { width: info.width, height: info.height };
}

async function fileToDataUrl(relFile: string): Promise<string> {
  const buf = await fs.readFile(path.join(ASSETS, relFile));
  return `data:image/webp;base64,${buf.toString("base64")}`;
}

async function closePage(page: Page) {
  await page.context().close();
}

/* ------------------------------- WEBSITES ------------------------------- */

async function genWebsite(browser: Browser, p: (typeof SITES_1)[number]): Promise<{ images: MImage[] }> {
  const images: MImage[] = [];
  const dir = p.slug;
  const homeHtml = renderHome(p);

  const deskPage = await openPage(browser, homeHtml, 1440, 900);
  const desktop = await saveWebp(await deskPage.screenshot({ fullPage: true }), `${dir}/desktop.webp`);
  const heroCrop = await saveWebp(await deskPage.locator(".hero, .hero-b, .hero-c").first().screenshot(), `${dir}/detail-hero.webp`);
  const sectionCrop = await saveWebp(await deskPage.locator(".products, .offer").first().screenshot(), `${dir}/detail-section.webp`);
  await closePage(deskPage);

  const mobPage = await openPage(browser, homeHtml, 390, 844);
  const mobile = await saveWebp(await mobPage.screenshot({ fullPage: false }), `${dir}/mobile.webp`);
  await closePage(mobPage);

  const innerFiles: { file: string; page: (typeof p.pages)[number] }[] = [];
  for (let i = 0; i < p.pages.length; i++) {
    const ip = p.pages[i];
    const page = await openPage(browser, renderInner(p, ip, i), 1440, 900);
    const file = `${dir}/page-${i + 1}-${ip.slug}.webp`;
    await saveWebp(await page.screenshot({ fullPage: true }), file);
    await closePage(page);
    innerFiles.push({ file, page: ip });
  }

  const dUrl = await fileToDataUrl(`${dir}/desktop.webp`);
  const mUrl = await fileToDataUrl(`${dir}/mobile.webp`);
  const iUrl = await fileToDataUrl(innerFiles[0].file);

  const coverPage = await openPage(browser, renderCollage(p, { desktop: dUrl, mobile: mUrl, inner: iUrl }, "cover"), 1600, 1000);
  const cover = await saveWebp(await coverPage.screenshot(), `${dir}/cover.webp`);
  await closePage(coverPage);

  const compPage = await openPage(browser, renderCollage(p, { desktop: dUrl, mobile: mUrl, inner: iUrl }, "composition"), 1600, 1000);
  const comp = await saveWebp(await compPage.screenshot(), `${dir}/composition.webp`);
  await closePage(compPage);

  images.push(
    { file: `${dir}/cover.webp`, role: "cover", title: "تصویر شاخص پروژه", caption: `ترکیب اختصاصی دسکتاپ و موبایل — ${p.brand}`, alt: `تصویر شاخص وب‌سایت ${p.brand}`, width: cover.width, height: cover.height },
    { file: `${dir}/composition.webp`, role: "responsive_composition", title: "ترکیب واکنش‌گرا", caption: "نمایش هم‌زمان نسخه دسکتاپ و موبایل", alt: `ترکیب واکنش‌گرای وب‌سایت ${p.brand}`, width: comp.width, height: comp.height },
    { file: `${dir}/desktop.webp`, role: "desktop_preview", title: "صفحه اصلی — نمای دسکتاپ", caption: "اسکرین‌شات کامل صفحه اصلی در عرض ۱۴۴۰ پیکسل", alt: `نمای دسکتاپ وب‌سایت ${p.brand}`, device: "desktop", width: desktop.width, height: desktop.height },
    { file: `${dir}/mobile.webp`, role: "mobile_preview", title: "صفحه اصلی — نمای موبایل", caption: "اسکرین‌شات صفحه اصلی در عرض ۳۹۰ پیکسل", alt: `نمای موبایل وب‌سایت ${p.brand}`, device: "mobile", width: mobile.width, height: mobile.height },
  );
  for (const inner of innerFiles) {
    images.push({
      file: inner.file,
      role: "page_screenshot",
      title: inner.page.label,
      caption: inner.page.title,
      alt: `صفحه ${inner.page.label} وب‌سایت ${p.brand}`,
      device: "desktop",
      width: 1440,
      height: 900,
    });
  }
  images.push(
    { file: `${dir}/detail-hero.webp`, role: "ui_detail", title: "جزئیات — بخش Hero", caption: "تایپوگرافی، دکمه‌ها و ترکیب‌بندی بخش نخست", alt: `جزئیات بخش Hero در ${p.brand}`, width: heroCrop.width, height: heroCrop.height },
    { file: `${dir}/detail-section.webp`, role: "ui_detail", title: "جزئیات — بخش محصولات", caption: "کارت‌ها، فاصله‌گذاری و ریتم بصری", alt: `جزئیات بخش محصولات در ${p.brand}`, width: sectionCrop.width, height: sectionCrop.height },
  );
  // Correct dimensions for element crops (read real metadata).
  for (const img of images) {
    if (img.width === 1440 && img.height === 900 && img.role === "page_screenshot") {
      const meta = await sharp(path.join(ASSETS, img.file)).metadata();
      img.width = meta.width || 1440;
      img.height = meta.height || 900;
    }
  }
  return { images };
}

/* ------------------------------- CATALOGS ------------------------------- */

function catalogCss(cat: CatalogProject): string {
  const p = cat.palette;
  const css = `${baseCss(p, "serif")}
  body{width:1200px;height:1600px;overflow:hidden;position:relative;background:${p.bg}}
  .sheet{position:absolute;inset:0;padding:86px 92px;display:flex;flex-direction:column;width:1200px;height:1600px}
  .pnum{position:absolute;bottom:44px;left:92px;font-size:12px;color:${p.muted};letter-spacing:.1em}
  .brandline{position:absolute;bottom:44px;right:92px;font-size:11px;letter-spacing:.22em;color:${p.muted};font-weight:600}
  .cover{position:absolute;inset:0;padding:96px 92px;display:flex;flex-direction:column;justify-content:space-between;color:#fff;width:1200px;height:1600px;overflow:hidden;background:
    radial-gradient(90% 70% at 80% 10%, ${p.art[0]}dd 0%, transparent 60%), repeating-linear-gradient(140deg, rgba(255,255,255,.07) 0 1px, transparent 1px 34px), linear-gradient(150deg, ${p.art[1]} 0%, ${p.art[2]} 100%)}
  .cover .mono{position:absolute;left:60px;bottom:-70px;font-family:'Noto Serif Arabic',serif;font-size:470px;line-height:1;color:rgba(255,255,255,.10);font-weight:700}
  .cover h1{font-family:'Noto Serif Arabic',serif;font-size:130px;line-height:1.15;margin:0;position:relative}
  .cover .lead{font-size:25px;line-height:1.9;color:rgba(255,255,255,.8);max-width:620px;margin-top:26px;position:relative}
  .cover .top{display:flex;justify-content:space-between;align-items:flex-start;position:relative}
  .cover .badge{border:1px solid rgba(255,255,255,.4);padding:12px 22px;border-radius:999px;font-size:14px;letter-spacing:.06em}
  .cover .foot{display:flex;justify-content:space-between;align-items:flex-end;position:relative;font-size:15px;color:rgba(255,255,255,.75)}
  h2{font-family:'Noto Serif Arabic',serif;font-size:64px;line-height:1.35;margin:16px 0 0}
  .lead{font-size:21px;line-height:2;color:${p.muted};max-width:760px;margin-top:22px}
  .items{margin-top:52px;display:grid;gap:18px}
  .item{display:flex;gap:24px;align-items:baseline;border-top:1px solid ${p.line};padding-top:20px;font-size:23px;line-height:1.8}
  .item b{font-family:'Noto Serif Arabic',serif;color:${p.accent};font-size:20px;min-width:44px}
  .big-grid{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:46px}
  .big-card{background:${p.surface};border:1px solid ${p.line};border-radius:8px;padding:30px;min-height:220px;display:flex;flex-direction:column;justify-content:space-between}
  .big-card b{font-family:'Noto Serif Arabic',serif;font-size:46px;color:${p.accent};line-height:1}
  .big-card span{font-size:20px;line-height:1.8}
  .art-strip{height:330px;margin-top:44px;border-radius:8px;overflow:hidden}
  .kicker{font-size:15px;letter-spacing:.06em}`;
  return css;
}

function catalogInner(cat: CatalogProject, index: number): string {
  const p = cat.palette;
  const page = cat.pages[index];
  let inner = "";
  if (index === 0) {
    inner = `<div class="cover">
      <div class="mono">${esc(cat.brand.slice(0, 1))}</div>
      <div class="top"><span class="badge">${esc(cat.brandEn)}</span><span class="badge">پروژه مفهومی · نسخه ۱۴۰۵</span></div>
      <div><span style="font-size:19px;letter-spacing:.08em;color:${p.art[0]};font-weight:600">${esc(page.kicker)}</span><h1>${esc(page.heading)}</h1><p class="lead">${esc(page.body)}</p></div>
      <div class="foot"><span>${esc(cat.title)}</span><span dir="ltr">${esc(cat.brandEn.split("·")[1]?.trim() || "1405")}</span></div>
    </div>`;
  } else if (index === 1) {
    inner = `<div class="sheet"><span class="kicker">${esc(page.kicker)}</span><h2>${esc(page.heading)}</h2><p class="lead">${esc(page.body)}</p>
      <div class="items">${page.items.map((it, i) => `<div class="item"><b>${String(i + 1).padStart(2, "0")}</b><span>${esc(it)}</span></div>`).join("")}</div>
      <div class="art-strip">${art(p, cat.brand.slice(0, 1), { height: 330, variant: 1, radius: 8 })}</div>
      <span class="pnum">${String(index + 1).padStart(2, "0")} / ${String(cat.pages.length).padStart(2, "0")}</span><span class="brandline">${esc(cat.brandEn.split("·")[0].trim())}</span></div>`;
  } else if (index === 2) {
    inner = `<div class="sheet"><span class="kicker">${esc(page.kicker)}</span><h2>${esc(page.heading)}</h2><p class="lead">${esc(page.body)}</p>
      <div class="big-grid">${page.items.map((it, i) => `<div class="big-card"><b>${String(i + 1).padStart(2, "0")}</b><span>${esc(it)}</span></div>`).join("")}</div>
      <span class="pnum">${String(index + 1).padStart(2, "0")} / ${String(cat.pages.length).padStart(2, "0")}</span><span class="brandline">${esc(cat.brandEn.split("·")[0].trim())}</span></div>`;
  } else {
    inner = `<div class="sheet"><span class="kicker">${esc(page.kicker)}</span><h2>${esc(page.heading)}</h2><p class="lead">${esc(page.body)}</p>
      <div class="items">${page.items.map((it, i) => `<div class="item"><b>${String(i + 1).padStart(2, "0")}</b><span>${esc(it)}</span></div>`).join("")}</div>
      <div class="art-strip">${art(p, cat.brand.slice(0, 1), { height: 330, variant: 2, radius: 8, label: cat.brandEn })}</div>
      <span class="pnum">${String(index + 1).padStart(2, "0")} / ${String(cat.pages.length).padStart(2, "0")}</span><span class="brandline">${esc(cat.brandEn.split("·")[0].trim())}</span></div>`;
  }
  return inner;
}

function catalogPageHtml(cat: CatalogProject, index: number): string {
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT_LINK}<style>${catalogCss(cat)}</style></head><body>${catalogInner(cat, index)}</body></html>`;
}

async function genCatalog(browser: Browser, cat: CatalogProject): Promise<{ images: MImage[]; pdfFile: string }> {
  const dir = cat.slug;
  const images: MImage[] = [];
  const files: string[] = [];
  for (let i = 0; i < cat.pages.length; i++) {
    const page = await openPage(browser, catalogPageHtml(cat, i), 1200, 1600);
    const file = `${dir}/page-${i + 1}.webp`;
    const size = await saveWebp(await page.screenshot(), file);
    files.push(file);
    if (i === 0) {
      images.push({ file, role: "catalog_cover", title: "جلد کاتالوگ", caption: cat.pages[0].heading, alt: `جلد ${cat.title}`, width: size.width, height: size.height });
    } else {
      images.push({ file, role: "catalog_page", title: `صفحه ${i + 1} — ${cat.pages[i].title}`, caption: cat.pages[i].heading, alt: `صفحه ${cat.pages[i].title} از ${cat.title}`, width: size.width, height: size.height });
    }
    await closePage(page);
  }

  // PDF: one page per catalog sheet. A single document with page-break divs
  // (srcdoc iframes do not print reliably).
  const pdfPath = path.join(ASSETS, dir, "catalog.pdf");
  const pdfPages = cat.pages.map((_, i) => `<div class="pdfpage">${catalogInner(cat, i)}</div>`).join("");
  const pdfHtml = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><style>@page{size:1200px 1600px;margin:0}${catalogCss(cat)}
  body{width:1200px!important;height:auto!important;overflow:visible!important}
  .pdfpage{width:1200px;height:1600px;overflow:hidden;position:relative;page-break-after:always;break-after:page}
  .pdfpage:last-child{page-break-after:auto;break-after:auto}</style></head><body>${pdfPages}</body></html>`;
  const pdfBrowserPage = await openPage(browser, pdfHtml, 1200, 1600);
  await pdfBrowserPage.pdf({ path: pdfPath, width: "1200px", height: "1600px", printBackground: true, margin: { top: "0", bottom: "0", left: "0", right: "0" } });
  await closePage(pdfBrowserPage);

  // Device composition
  const p = cat.palette;
  const [d0, d1, d2] = await Promise.all(files.slice(0, 3).map(fileToDataUrl));
  const compHtml = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT_LINK}<style>*{box-sizing:border-box}html,body{margin:0}
  body{width:1600px;height:1000px;overflow:hidden;position:relative;font-family:'Vazirmatn',sans-serif;color:#fff;background:radial-gradient(80% 70% at 85% 10%, ${p.art[0]}dd 0%, transparent 60%), repeating-linear-gradient(140deg, rgba(255,255,255,.06) 0 1px, transparent 1px 36px), linear-gradient(150deg, ${p.art[1]} 0%, ${p.art[2]} 100%)}
  .grid{position:absolute;inset:0;background-image:linear-gradient(to bottom, rgba(255,255,255,.05) 1px, transparent 1px),linear-gradient(to right, rgba(255,255,255,.05) 1px, transparent 1px);background-size:100% 80px, 80px 100%}
  .title{position:absolute;right:72px;top:60px;max-width:760px}.title span{font-size:14px;color:${p.art[0]};font-weight:600;letter-spacing:.05em}
  .title h1{font-family:'Noto Serif Arabic',serif;font-size:56px;line-height:1.3;margin:10px 0 0}
  .title p{font-size:15px;color:rgba(255,255,255,.72);margin:10px 0 0}
  .pg{position:absolute;border-radius:6px;overflow:hidden;box-shadow:0 40px 80px -30px rgba(0,0,0,.7), 0 0 0 1px rgba(255,255,255,.18);background:#fff}
  .pg img{display:block;width:100%;height:100%;object-fit:cover}
  .p0{left:96px;top:200px;width:430px;height:573px;z-index:3;transform:rotate(-3deg)}
  .p1{left:470px;top:110px;width:400px;height:533px;z-index:2;transform:rotate(2.5deg)}
  .p2{left:760px;top:330px;width:400px;height:533px;z-index:1;transform:rotate(6deg)}
  .badge{position:absolute;left:96px;top:96px;display:flex;gap:10px}.badge span{font-size:12px;padding:8px 15px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(0,0,0,.25)}
  .badge .hot{background:${p.accent};color:${p.accentInk};border-color:transparent;font-weight:700}
  .foot{position:absolute;right:72px;bottom:38px;font-size:12px;color:rgba(255,255,255,.6)}
  </style></head><body><div class="grid"></div>
  <div class="badge"><span class="hot">کاتالوگ دیجیتال · پروژه مفهومی</span><span>${cat.pages.length} صفحه · PDF + نسخه وب</span></div>
  <div class="title"><span>${esc(cat.brandEn)}</span><h1>${esc(cat.title)}</h1><p>${esc(cat.seed.summary)}</p></div>
  <div class="pg p2"><img src="${d2}"></div><div class="pg p1"><img src="${d1}"></div><div class="pg p0"><img src="${d0}"></div>
  <div class="foot">صفحات واقعی کاتالوگ — رندر شده از فایل طراحی</div></body></html>`;
  const compPage = await openPage(browser, compHtml, 1600, 1000);
  const comp = await saveWebp(await compPage.screenshot(), `${dir}/composition.webp`);
  await closePage(compPage);
  images.splice(1, 0, { file: `${dir}/composition.webp`, role: "responsive_composition", title: "نمایش کاتالوگ روی دستگاه‌ها", caption: "جلد و صفحات داخلی کاتالوگ", alt: `ترکیب نمایشی ${cat.title}`, width: comp.width, height: comp.height });

  // Detail crop of first inner page
  const innerPage = await openPage(browser, catalogPageHtml(cat, 1), 1200, 1600);
  const crop = await saveWebp(await innerPage.locator(".items").first().screenshot(), `${dir}/detail-list.webp`);
  await closePage(innerPage);
  images.push({ file: `${dir}/detail-list.webp`, role: "ui_detail", title: "جزئیات — فهرست صفحات", caption: "تایپوگرافی و ریتم فهرست", alt: `جزئیات فهرست ${cat.title}`, width: crop.width, height: crop.height });

  return { images, pdfFile: `${dir}/catalog.pdf` };
}

/* ----------------------------- BUSINESS CARDS ----------------------------- */

function cardHtml(c: CardProject, qrSvg: string): string {
  const p = c.palette;
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${FONT_LINK}<style>
  ${baseCss(p, "sans")}
  body{width:390px;background:${p.bg};font-size:13px}
  .card{max-width:390px;margin:0 auto;min-height:844px;display:flex;flex-direction:column;gap:14px;padding:0 16px 20px}
  .hero{position:relative;overflow:hidden;border-radius:0 0 22px 22px;background:radial-gradient(100% 90% at 80% 0%, ${p.art[0]}cc, transparent 60%), linear-gradient(150deg, ${p.art[1]}, ${p.art[2]});color:#fff;padding:34px 22px 26px;margin:0 -16px;text-align:center}
  .hero .ring{position:absolute;width:220px;height:220px;border-radius:50%;border:1px solid rgba(255,255,255,.22);right:-70px;top:-80px}
  .avatar{width:84px;height:84px;border-radius:50%;margin:0 auto;display:grid;place-items:center;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.4);font-family:'Noto Serif Arabic',serif;font-size:34px;font-weight:700;backdrop-filter:blur(4px)}
  .hero h1{font-size:22px;margin:14px 0 0;font-weight:700;position:relative}
  .hero .role{font-size:12.5px;opacity:.85;margin-top:2px;position:relative}
  .hero .brand{display:inline-flex;align-items:center;gap:7px;margin-top:12px;font-size:11px;border:1px solid rgba(255,255,255,.3);padding:5px 12px;border-radius:999px;position:relative}
  .actions{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:-26px;position:relative;z-index:2}
  .actions a{display:flex;flex-direction:column;align-items:center;gap:5px;padding:11px 4px;border-radius:10px;background:${p.surface};border:1px solid ${p.line};font-size:11px;font-weight:600;box-shadow:0 10px 24px -16px rgba(0,0,0,.35)}
  .actions a.primary{background:${p.accent};color:${p.accentInk};border-color:transparent}
  .actions .ico{width:18px;height:18px;border-radius:50%;background:currentColor;opacity:.18}
  .sec{background:${p.surface};border:1px solid ${p.line};border-radius:12px;padding:14px 15px}
  .sec h2{font-size:11px;color:${p.muted};font-weight:600;margin:0 0 8px;letter-spacing:.02em}
  .rowc{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid ${p.line};font-size:12.5px}
  .rowc:first-of-type{border-top:0}
  .rowc .k{width:26px;height:26px;border-radius:7px;background:${p.bg};display:grid;place-items:center;color:${p.accent};font-size:11px;font-weight:700;flex:none}
  .rowc .v{color:${p.ink};line-height:1.7;word-break:break-word}
  .rowc .v small{display:block;color:${p.muted};font-size:10.5px}
  .socials{display:flex;flex-wrap:wrap;gap:6px}
  .socials span{display:inline-flex;flex-direction:column;padding:7px 11px;border-radius:8px;background:${p.bg};font-size:11px;font-weight:600}
  .socials span small{font-weight:400;color:${p.muted};font-size:10px;direction:ltr}
  .about{font-size:12px;line-height:1.95;color:${p.muted}}
  .qr-box{display:flex;align-items:center;gap:14px}
  .qr-box .qr{width:92px;height:92px;padding:7px;background:#fff;border-radius:9px;border:1px solid ${p.line};flex:none}
  .qr-box .qr svg{width:100%;height:100%;display:block}
  .qr-box b{display:block;font-size:13px}
  .qr-box p{font-size:11px;color:${p.muted};line-height:1.8;margin:2px 0 0}
  .cardfoot{text-align:center;font-size:10px;color:${p.muted};letter-spacing:.08em;margin-top:2px}
  </style></head><body><div class="card">
    <div class="hero"><span class="ring"></span><div class="avatar">${esc(c.monogram)}</div><h1>${esc(c.ownerName)}</h1><div class="role">${esc(c.ownerRole)}</div><div class="brand">${esc(c.brand)}</div></div>
    <div class="actions"><a class="primary"><span class="ico"></span>تماس</a><a><span class="ico"></span>ذخیره مخاطب</a><a><span class="ico"></span>اشتراک‌گذاری</a></div>
    <div class="sec sec-contact"><h2>اطلاعات تماس</h2>
      <div class="rowc"><span class="k">ت</span><span class="v">${esc(c.phone)}<small>تلفن مطب</small></span></div>
      <div class="rowc"><span class="k">م</span><span class="v"><span dir="ltr">${esc(c.email)}</span><small>ایمیل</small></span></div>
      <div class="rowc"><span class="k">و</span><span class="v"><span dir="ltr">${esc(c.website)}</span><small>وب‌سایت</small></span></div>
      <div class="rowc"><span class="k">ن</span><span class="v">${esc(c.address)}<small>نشانی</small></span></div>
    </div>
    <div class="sec sec-social"><h2>شبکه‌های اجتماعی</h2><div class="socials">${c.socials.map((s) => `<span>${esc(s.label)}<small>${esc(s.handle)}</small></span>`).join("")}</div></div>
    <div class="sec"><h2>درباره من</h2><p class="about" style="margin:0">${esc(c.bio)}</p></div>
    <div class="sec"><div class="qr-box"><div class="qr">${qrSvg}</div><div><b>کارت دیجیتال را اسکن کنید</b><p>با دوربین گوشی اسکن کنید تا کارت در مرورگر باز شود و مخاطب ذخیره شود.</p></div></div></div>
    <div class="cardfoot">${esc(c.brand)} · کارت ویزیت دیجیتال (نمونه مفهومی)</div>
  </div></body></html>`;
}

async function genCard(browser: Browser, c: CardProject): Promise<{ images: MImage[] }> {
  const dir = c.slug;
  const images: MImage[] = [];
  const qrSvg = await QRCode.toString(`https://hamyar.example/cards/${c.slug}`, { type: "svg", margin: 0, color: { dark: c.palette.ink, light: "#ffffff" } });
  const html = cardHtml(c, qrSvg);

  const page = await openPage(browser, html, 390, 844);
  const mobile = await saveWebp(await page.screenshot({ fullPage: false }), `${dir}/mobile.webp`);
  const full = await saveWebp(await page.screenshot({ fullPage: true }), `${dir}/full.webp`);
  const contactShot = await saveWebp(await page.locator(".sec-contact").screenshot(), `${dir}/section-contact.webp`);
  const socialShot = await saveWebp(await page.locator(".sec-social").screenshot(), `${dir}/section-social.webp`);
  const qrShot = await saveWebp(await page.locator(".qr-box").screenshot(), `${dir}/qr.webp`);
  await closePage(page);

  const p = c.palette;
  const mobileUrl = await fileToDataUrl(`${dir}/mobile.webp`);
  const qrUrl = await fileToDataUrl(`${dir}/qr.webp`);
  const compHtml = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT_LINK}<style>*{box-sizing:border-box}html,body{margin:0}
  body{width:1600px;height:1000px;overflow:hidden;position:relative;font-family:'Vazirmatn',sans-serif;color:${p.ink};background:radial-gradient(70% 70% at 85% 15%, ${p.art[0]} 0%, transparent 60%), linear-gradient(140deg, ${p.bg} 0%, ${p.art[0]}66 100%)}
  .grid{position:absolute;inset:0;background-image:linear-gradient(to bottom, rgba(0,0,0,.045) 1px, transparent 1px),linear-gradient(to right, rgba(0,0,0,.045) 1px, transparent 1px);background-size:100% 80px, 80px 100%}
  .title{position:absolute;right:72px;top:70px;max-width:640px}
  .title span{font-size:14px;font-weight:600;color:${p.accent}}
  .title h1{font-family:'Noto Serif Arabic',serif;font-size:58px;line-height:1.3;margin:12px 0 0}
  .title p{font-size:16px;color:${p.muted};line-height:1.9;margin-top:14px}
  .phone{position:absolute;left:120px;top:150px;width:300px;height:640px;border-radius:42px;background:#101210;padding:12px;box-shadow:0 50px 90px -30px rgba(0,0,0,.55), 0 0 0 1px rgba(0,0,0,.2);z-index:3}
  .phone .screen{width:100%;height:100%;border-radius:32px;overflow:hidden;background:#fff}
  .phone img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
  .bizcard{position:absolute;left:470px;top:300px;width:430px;padding:34px;border-radius:14px;background:${p.surface};border:1px solid ${p.line};box-shadow:0 40px 70px -34px rgba(0,0,0,.4);transform:rotate(-4deg)}
  .bizcard .mono{width:58px;height:58px;border-radius:12px;display:grid;place-items:center;background:${p.accent};color:${p.accentInk};font-family:'Noto Serif Arabic',serif;font-size:26px;font-weight:700}
  .bizcard h2{font-family:'Noto Serif Arabic',serif;font-size:30px;margin:20px 0 0}
  .bizcard .r{font-size:14px;color:${p.accent};font-weight:600;margin-top:4px}
  .bizcard .d{font-size:13px;color:${p.muted};line-height:1.9;margin-top:14px}
  .bizcard .ln{height:1px;background:${p.line};margin:18px 0}
  .bizcard .c{font-size:13px;display:flex;justify-content:space-between;gap:10px;padding:4px 0}
  .bizcard .c span:first-child{color:${p.muted}}
  .qrcard{position:absolute;right:90px;bottom:80px;display:flex;align-items:center;gap:14px;padding:16px 20px;border-radius:14px;background:${p.surface};border:1px solid ${p.line};box-shadow:0 30px 50px -30px rgba(0,0,0,.35)}
  .qrcard img{width:86px;height:86px;border-radius:8px;background:#fff;padding:6px;border:1px solid ${p.line}}
  .qrcard b{font-size:14px;display:block}.qrcard span{font-size:11.5px;color:${p.muted}}
  .badge{position:absolute;right:72px;top:26px;font-size:12px;padding:7px 14px;border-radius:999px;background:${p.ink};color:${p.bg}}
  .foot{position:absolute;left:120px;bottom:36px;font-size:12px;color:${p.muted}}
  </style></head><body><div class="grid"></div>
  <div class="badge">پروژه مفهومی · کارت ویزیت دیجیتال</div>
  <div class="title"><span>${esc(c.brand)}</span><h1>${esc(c.ownerName)}</h1><p>${esc(c.ownerRole)}<br>${esc(c.bio)}</p></div>
  <div class="phone"><div class="screen"><img src="${mobileUrl}"></div></div>
  <div class="bizcard"><div class="mono">${esc(c.monogram)}</div><h2>${esc(c.brand)}</h2><div class="r">${esc(c.ownerRole)}</div><div class="d">${esc(c.bio)}</div><div class="ln"></div>
    <div class="c"><span>تلفن</span><span>${esc(c.phone)}</span></div><div class="c"><span>ایمیل</span><span dir="ltr">${esc(c.email)}</span></div><div class="c"><span>وب‌سایت</span><span dir="ltr">${esc(c.website)}</span></div></div>
  <div class="qrcard"><img src="${qrUrl}"><div><b>QR اختصاصی کارت</b><span>ذخیره مخاطب و تماس سریع</span></div></div>
  <div class="foot">نمای واقعی کارت در موبایل ۳۹۰px + بخش‌های اطلاعات تماس و QR</div></body></html>`;
  const compPage = await openPage(browser, compHtml, 1600, 1000);
  const cover = await saveWebp(await compPage.screenshot(), `${dir}/cover.webp`);
  await closePage(compPage);

  images.push(
    { file: `${dir}/cover.webp`, role: "cover", title: "تصویر شاخص کارت", caption: "کارت دیجیتال در قاب موبایل همراه با QR", alt: `تصویر شاخص کارت ویزیت دیجیتال ${c.ownerName}`, width: cover.width, height: cover.height },
    { file: `${dir}/mobile.webp`, role: "mobile_preview", title: "نمای کارت روی گوشی", caption: "صفحه اول کارت در عرض ۳۹۰ پیکسل", alt: `نمای موبایل کارت ${c.ownerName}`, device: "mobile", width: mobile.width, height: mobile.height },
    { file: `${dir}/section-contact.webp`, role: "page_screenshot", title: "بخش اطلاعات تماس", caption: "تلفن، ایمیل، وب‌سایت و نشانی با دکمه‌های لمس", alt: `بخش اطلاعات تماس کارت ${c.ownerName}`, device: "mobile", width: contactShot.width, height: contactShot.height },
    { file: `${dir}/section-social.webp`, role: "page_screenshot", title: "بخش شبکه‌های اجتماعی", caption: "لینک‌های اینستاگرام، لینکدین و تلگرام", alt: `بخش شبکه‌های اجتماعی کارت ${c.ownerName}`, device: "mobile", width: socialShot.width, height: socialShot.height },
    { file: `${dir}/qr.webp`, role: "qr_preview", title: "QR Code اختصاصی", caption: "اسکن برای باز کردن کارت و ذخیره مخاطب", alt: `کد QR کارت ${c.ownerName}`, width: qrShot.width, height: qrShot.height },
    { file: `${dir}/full.webp`, role: "product_gallery", title: "نمای کامل کارت", caption: "کل صفحه کارت از بالا تا پایین", alt: `نمای کامل کارت ${c.ownerName}`, device: "mobile", width: full.width, height: full.height },
  );
  return { images };
}

/* ------------------------------- DASHBOARDS ------------------------------- */

function dashCss(d: DashboardProject): string {
  const p = d.palette;
  return `${baseCss(p, "sans")}
  body{width:1440px;height:900px;overflow:hidden;background:${p.bg};font-size:13px}
  .app{display:grid;grid-template-columns:232px 1fr;height:900px}
  .side{background:${d.dark ? "#111511" : p.surface};border-left:1px solid ${p.line};padding:22px 16px;display:flex;flex-direction:column;gap:6px}
  .side .brand{display:flex;align-items:center;gap:10px;padding:4px 6px 18px}
  .side .brand .mk{width:34px;height:34px;border-radius:9px;background:${p.accent};color:${p.accentInk};display:grid;place-items:center;font-weight:700;font-family:'Noto Serif Arabic',serif}
  .side .brand b{font-size:14px}.side .brand small{display:block;font-size:10px;color:${p.muted}}
  .side a{display:flex;align-items:center;gap:9px;padding:10px 12px;border-radius:8px;color:${p.muted};font-size:12.5px;font-weight:500}
  .side a.on{background:${p.accent}1a;color:${p.ink};font-weight:700}
  .side a .ic{width:7px;height:7px;border-radius:2px;background:currentColor;opacity:.55}
  .side .sp{flex:1}
  .side .user{display:flex;align-items:center;gap:9px;border-top:1px solid ${p.line};padding-top:14px;font-size:12px}
  .side .user .av{width:30px;height:30px;border-radius:50%;background:${p.accent};color:${p.accentInk};display:grid;place-items:center;font-weight:700;font-size:11px}
  .main{display:flex;flex-direction:column;overflow:hidden}
  .topbar{height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 28px;border-bottom:1px solid ${p.line};background:${p.surface}}
  .topbar .search{width:300px;background:${p.bg};border:1px solid ${p.line};border-radius:8px;padding:9px 13px;font-size:12px;color:${p.muted}}
  .topbar .who{display:flex;align-items:center;gap:10px;font-size:12px}
  .topbar .bell{width:32px;height:32px;border-radius:8px;border:1px solid ${p.line};display:grid;place-items:center;color:${p.muted}}
  .content{padding:24px 28px;display:flex;flex-direction:column;gap:16px;overflow:hidden}
  .head{display:flex;justify-content:space-between;align-items:flex-end}
  .head h1{font-size:22px;margin:0;font-weight:800}.head p{font-size:12px;color:${p.muted};margin:4px 0 0}
  .head .btn{padding:10px 16px;font-size:12px}
  .kpi-row{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
  .kpi{background:${p.surface};border:1px solid ${p.line};border-radius:10px;padding:16px 18px}
  .kpi span{font-size:11.5px;color:${p.muted}}
  .kpi b{display:block;font-size:24px;font-weight:800;margin-top:5px;line-height:1.2}
  .kpi small{font-size:10.5px;color:${p.accent};font-weight:600}
  .dash-grid{display:grid;grid-template-columns:1.55fr 1fr;gap:14px}
  .panel{background:${p.surface};border:1px solid ${p.line};border-radius:10px;padding:18px 20px}
  .panel h3{font-size:13.5px;margin:0 0 12px;font-weight:700;display:flex;justify-content:space-between;align-items:center}
  .panel h3 span{font-size:11px;color:${p.muted};font-weight:500}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th{text-align:right;font-size:10.5px;color:${p.muted};font-weight:600;padding:0 0 9px;border-bottom:1px solid ${p.line}}
  td{padding:10px 0;border-bottom:1px solid ${p.line};font-size:12px}
  tr:last-child td{border-bottom:0}
  .pill{display:inline-block;padding:3px 9px;border-radius:999px;font-size:10.5px;font-weight:600;background:${p.accent}1a;color:${p.ink}}
  .pill.warn{background:#f5a62322}.pill.ok{background:#1e9e6a22}
  .big-table{width:100%;border-collapse:collapse;font-size:12.5px}
  .big-table th{font-size:11px;padding-bottom:11px}.big-table td{padding:13px 0}
  .toolbar{display:flex;gap:8px;align-items:center}
  .toolbar span{font-size:11.5px;padding:7px 12px;border:1px solid ${p.line};border-radius:999px;background:${p.surface};color:${p.muted}}
  .toolbar span.on{background:${p.ink};color:${p.bg};border-color:transparent;font-weight:600}
  .prod-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
  .prod{background:${p.surface};border:1px solid ${p.line};border-radius:10px;padding:16px}
  .prod b{font-size:13.5px}.prod small{display:block;font-size:11px;color:${p.muted};margin-top:2px}
  .bar{height:6px;border-radius:99px;background:${p.bg};margin-top:12px;overflow:hidden}
  .bar i{display:block;height:100%;border-radius:99px;background:${p.accent}}
  .prod .foot{display:flex;justify-content:space-between;font-size:11px;color:${p.muted};margin-top:8px}
  `;
}

function chartSvg(accent: string): string {
  const pts = [128, 112, 118, 84, 96, 62, 70, 38];
  const line = pts.map((y, i) => `${i * 80},${y}`).join(" ");
  const area = `0,160 ${line} 560,160`;
  return `<svg viewBox="0 0 560 160" style="width:100%;height:170px;display:block" preserveAspectRatio="none">
    <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${accent}" stop-opacity=".28"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></linearGradient></defs>
    ${[40, 80, 120].map((y) => `<line x1="0" y1="${y}" x2="560" y2="${y}" stroke="currentColor" stroke-opacity=".08"/>`).join("")}
    <polygon points="${area}" fill="url(#ga)"/>
    <polyline points="${line}" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${pts.map((y, i) => `<circle cx="${i * 80}" cy="${y}" r="4" fill="${accent}" stroke="#fff" stroke-width="2"/>`).join("")}
  </svg>`;
}

function renderDashPage(d: DashboardProject, which: "main" | string): string {
  const p = d.palette;
  const pageMeta = d.pages.find((x) => x.slug === which);
  const title = pageMeta?.title || `${d.productName} — نمای کلی`;
  const lead = pageMeta?.lead || d.tagline;
  const activeNav = pageMeta?.label || "داشبورد";

  let body = "";
  if (!pageMeta) {
    body = `<div class="kpi-row">${d.kpis.map((k, i) => `<div class="kpi"><span>${esc(k.label)}</span><b>${esc(k.value)}</b><small>${["+۱۲٪ نسبت به دیروز", "+۸٪ این هفته", "پایدار", "+۰.۴٪"][i]}</small></div>`).join("")}</div>
    <div class="dash-grid">
      <div class="panel"><h3>روند فروش هفتگی <span>۷ روز گذشته</span></h3>${chartSvg(p.accent)}</div>
      <div class="panel"><h3>سهم دسته‌ها <span>این ماه</span></h3>
        ${[["طلای ۱۸ عیار", "۴۲٪", 42], ["سنگ و نگین", "۲۶٪", 26], ["سفارش اختصاصی", "۱۹٪", 19], ["خدمات پس از فروش", "۱۳٪", 13]].map(([n, label, w]) => `<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;font-size:11.5px"><span>${n}</span><span style="color:${p.muted}">${label}</span></div><div class="bar"><i style="width:${w}%"></i></div></div>`).join("")}
      </div>
    </div>
    <div class="panel" style="flex:1"><h3>${esc(d.rowsTitle)} <span>مشاهده همه</span></h3>
      <table><thead><tr>${d.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${d.rows.map((r) => `<tr>${r.map((c, i) => `<td>${i === r.length - 1 ? `<span class="pill ${/ارسال|ویزیت شد|تأیید/.test(c) ? "ok" : /انتظار/.test(c) ? "warn" : ""}">${esc(c)}</span>` : esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  } else if (pageMeta.slug === "products") {
    body = `<div class="toolbar"><span class="on">همه محصولات</span><span>موجودی کم</span><span>ناموجود</span><span>پیش‌نویس</span></div>
      <div class="prod-grid">${[["حلقه ماه‌آویز", "کد ZS-201", 68], ["گردنبند هلال", "کد ZS-214", 42], ["گوشواره قطره", "کد ZS-233", 15], ["النگو ظریف", "کد ZS-187", 84], ["ست عروس ماه", "کد ZS-240", 9], ["زنجیر کارتیه", "کد ZS-198", 57], ["حلقه ساده", "کد ZS-176", 73], ["پلاک اسم", "کد ZS-251", 21], ["گوشواره حلقه‌ای", "کد ZS-222", 48]].map(([name, code, stock]) => `<div class="prod"><b>${name}</b><small>${code}</small><div class="bar"><i style="width:${stock}%"></i></div><div class="foot"><span>موجودی: ${stock} از ۱۰۰</span><span>${Number(stock) < 25 ? "نیاز به تأمین" : "کافی"}</span></div></div>`).join("")}</div>`;
  } else {
    body = `<div class="toolbar"><span class="on">همه سفارش‌ها</span><span>در انتظار پرداخت</span><span>آماده‌سازی</span><span>ارسال شده</span></div>
      <div class="panel" style="flex:1"><table class="big-table"><thead><tr>${d.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${[...d.rows, ...d.rows.map((r) => [r[0].replace(/\d+$/, (m) => String(Number(m) - 5)), r[1], r[2], r[3]]), ...d.rows.map((r) => [r[0].replace(/\d+$/, (m) => String(Number(m) - 9)), r[1], r[2], r[3]])].map((r) => `<tr>${r.map((c, i) => `<td>${i === r.length - 1 ? `<span class="pill ${/ارسال|ویزیت شد|تأیید/.test(c) ? "ok" : /انتظار/.test(c) ? "warn" : ""}">${esc(c)}</span>` : esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT_LINK}<style>${dashCss(d)}</style></head><body>
  <div class="app">
    <aside class="side">
      <div class="brand"><span class="mk">${esc(d.brand.slice(0, 1))}</span><span><b>${esc(d.productName)}</b><small>${esc(d.brand)}</small></span></div>
      ${d.nav.map((n) => `<a class="${n === activeNav ? "on" : ""}"><span class="ic"></span>${esc(n)}</a>`).join("")}
      <div class="sp"></div>
      <div class="user"><span class="av">م</span><span><b>مریم رضایی</b><small style="display:block;color:${p.muted};font-size:10.5px">مدیر فروش</small></span></div>
    </aside>
    <div class="main">
      <div class="topbar"><div class="search">جست‌وجو در ${esc(d.productName)}…</div><div class="who"><span class="bell">•</span><span>${esc(d.brand)} · نسخه نمایشی</span></div></div>
      <div class="content">
        <div class="head"><div><h1>${esc(title)}</h1><p>${esc(lead)}</p></div><a class="btn">گزارش جدید</a></div>
        ${body}
      </div>
    </div>
  </div></body></html>`;
}

function renderDashMobile(d: DashboardProject): string {
  const p = d.palette;
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT_LINK}<style>${dashCss(d)}
  body{width:390px;height:844px}
  .m{min-height:844px;padding:18px 16px 24px;display:flex;flex-direction:column;gap:14px}
  .mtop{display:flex;justify-content:space-between;align-items:center}
  .mtop .t b{font-size:16px;display:block}.mtop .t small{font-size:11px;color:${p.muted}}
  .mtop .av{width:36px;height:36px;border-radius:50%;background:${p.accent};color:${p.accentInk};display:grid;place-items:center;font-weight:700}
  .mkpi{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .mkpi .k{background:${p.surface};border:1px solid ${p.line};border-radius:10px;padding:12px 14px}
  .mkpi .k span{font-size:11px;color:${p.muted}}.mkpi .k b{display:block;font-size:20px;font-weight:800;margin-top:3px}
  .m .panel{padding:14px 14px}
  .m .panel h3{font-size:12.5px;margin-bottom:8px}
  .mlist{display:flex;flex-direction:column;gap:8px}
  .mrow{display:flex;justify-content:space-between;align-items:center;background:${p.surface};border:1px solid ${p.line};border-radius:10px;padding:11px 13px;font-size:11.5px}
  .mrow b{font-size:12px;display:block}.mrow small{color:${p.muted};font-size:10.5px}
  </style></head><body><div class="m">
    <div class="mtop"><div class="t"><b>${esc(d.productName)}</b><small>${esc(d.brand)} · داشبورد موبایل</small></div><span class="av">م</span></div>
    <div class="mkpi">${d.kpis.map((k) => `<div class="k"><span>${esc(k.label)}</span><b>${esc(k.value)}</b></div>`).join("")}</div>
    <div class="panel"><h3>روند فروش هفتگی</h3>${chartSvg(p.accent)}</div>
    <div><div style="font-size:12px;font-weight:700;margin-bottom:8px">${esc(d.rowsTitle)}</div>
      <div class="mlist">${d.rows.slice(0, 3).map((r) => `<div class="mrow"><span><b>${esc(r[1])}</b><small>${esc(r[0])} · ${esc(r[2])}</small></span><span class="pill ${/ارسال|ویزیت شد|تأیید/.test(r[3]) ? "ok" : "warn"}">${esc(r[3])}</span></div>`).join("")}</div></div>
  </div></body></html>`;
}

async function genDashboard(browser: Browser, d: DashboardProject): Promise<{ images: MImage[] }> {
  const dir = d.slug;
  const images: MImage[] = [];
  const mainPage = await openPage(browser, renderDashPage(d, "main"), 1440, 900);
  const main = await saveWebp(await mainPage.screenshot(), `${dir}/main.webp`);
  const kpiCrop = await saveWebp(await mainPage.locator(".kpi-row").screenshot(), `${dir}/detail-kpis.webp`);
  await closePage(mainPage);

  const innerFiles: { file: string; title: string; label: string }[] = [];
  for (const pg of d.pages) {
    const page = await openPage(browser, renderDashPage(d, pg.slug), 1440, 900);
    const file = `${dir}/page-${pg.slug}.webp`;
    await saveWebp(await page.screenshot(), file);
    await closePage(page);
    innerFiles.push({ file, title: pg.title, label: pg.label });
  }

  const mobPage = await openPage(browser, renderDashMobile(d), 390, 844);
  const mobile = await saveWebp(await mobPage.screenshot(), `${dir}/mobile.webp`);
  await closePage(mobPage);

  const p = d.palette;
  const [mainUrl, mobUrl, innerUrl] = await Promise.all([fileToDataUrl(`${dir}/main.webp`), fileToDataUrl(`${dir}/mobile.webp`), fileToDataUrl(innerFiles[0].file)]);

  const collage = (variant: "cover" | "composition") => `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT_LINK}<style>*{box-sizing:border-box}html,body{margin:0}
  body{width:1600px;height:1000px;overflow:hidden;position:relative;font-family:'Vazirmatn',sans-serif;color:#fff;background:radial-gradient(75% 70% at 85% 10%, ${p.art[0]}dd 0%, transparent 60%), repeating-linear-gradient(140deg, rgba(255,255,255,.06) 0 1px, transparent 1px 32px), linear-gradient(150deg, ${p.art[1]} 0%, ${p.art[2]} 100%)}
  .grid{position:absolute;inset:0;background-image:linear-gradient(to bottom, rgba(255,255,255,.05) 1px, transparent 1px),linear-gradient(to right, rgba(255,255,255,.05) 1px, transparent 1px);background-size:100% 80px, 80px 100%}
  .title{position:absolute;right:72px;top:56px;max-width:760px}.title span{font-size:14px;color:${p.art[0]};font-weight:600}
  .title h1{font-family:'Noto Serif Arabic',serif;font-size:54px;line-height:1.3;margin:10px 0 0}
  .title p{font-size:15px;color:rgba(255,255,255,.74);margin:10px 0 0;max-width:560px}
  .browser{position:absolute;right:64px;top:${variant === "cover" ? 220 : 210}px;width:1000px;border-radius:12px;overflow:hidden;box-shadow:0 46px 90px -30px rgba(0,0,0,.7), 0 0 0 1px rgba(255,255,255,.16);background:#151713}
  .bar{height:36px;display:flex;align-items:center;gap:7px;padding:0 16px;background:#1f231d}
  .dot{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.22)}.dot:first-child{background:#e2583a}
  .url{margin-inline-start:12px;font-size:11px;color:rgba(255,255,255,.55);background:rgba(255,255,255,.07);padding:4px 14px;border-radius:20px;direction:ltr}
  .browser img{display:block;width:100%;height:${variant === "cover" ? 620 : 610}px;object-fit:cover;object-position:top}
  .phone{position:absolute;left:120px;top:300px;width:262px;height:548px;border-radius:36px;background:#101210;padding:10px;box-shadow:0 46px 90px -28px rgba(0,0,0,.75), 0 0 0 1px rgba(255,255,255,.18);z-index:3}
  .phone .scr{width:100%;height:100%;border-radius:27px;overflow:hidden;background:#fff}.phone img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
  .badge{position:absolute;left:96px;top:88px;display:flex;gap:9px}.badge span{font-size:12px;padding:8px 15px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(0,0,0,.25)}
  .badge .hot{background:${p.accent};color:${p.accentInk};border-color:transparent;font-weight:700}
  .foot{position:absolute;right:72px;bottom:34px;font-size:12px;color:rgba(255,255,255,.6)}
  .inner{position:absolute;left:${variant === "cover" ? 330 : 300}px;top:132px;width:300px;height:190px;border-radius:9px;overflow:hidden;border:1px solid rgba(255,255,255,.2);box-shadow:0 30px 60px -24px rgba(0,0,0,.6);transform:rotate(-3deg);z-index:2;background:#fff}
  .inner img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
  </style></head><body><div class="grid"></div>
  <div class="badge"><span class="hot">پروژه مفهومی · داشبورد مدیریتی</span><span>${esc(d.brand)}</span></div>
  <div class="title"><span>${esc(d.productName)}</span><h1>${esc(variant === "cover" ? d.productName : d.title)}</h1><p>${esc(d.tagline)}</p></div>
  <div class="inner"><img src="${innerUrl}"></div>
  <div class="browser"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url">https://app.${d.slug.split("-")[1] || "demo"}.example/dashboard</span></div><img src="${mainUrl}"></div>
  <div class="phone"><div class="scr"><img src="${mobUrl}"></div></div>
  <div class="foot">اسکرین‌شات واقعی از رابط سامانه — دسکتاپ ۱۴۴۰px و موبایل ۳۹۰px</div></body></html>`;

  const coverPage = await openPage(browser, collage("cover"), 1600, 1000);
  const cover = await saveWebp(await coverPage.screenshot(), `${dir}/cover.webp`);
  await closePage(coverPage);
  const compPage = await openPage(browser, collage("composition"), 1600, 1000);
  const comp = await saveWebp(await compPage.screenshot(), `${dir}/composition.webp`);
  await closePage(compPage);

  images.push(
    { file: `${dir}/cover.webp`, role: "cover", title: "تصویر شاخص سامانه", caption: "داشبورد دسکتاپ و نسخه موبایل", alt: `تصویر شاخص ${d.title}`, width: cover.width, height: cover.height },
    { file: `${dir}/composition.webp`, role: "responsive_composition", title: "ترکیب واکنش‌گرا", caption: "نمایش هم‌زمان داشبورد و موبایل", alt: `ترکیب واکنش‌گرای ${d.title}`, width: comp.width, height: comp.height },
    { file: `${dir}/main.webp`, role: "desktop_preview", title: "داشبورد اصلی", caption: "شاخص‌ها، نمودار روند و جدول آخرین موارد", alt: `نمای داشبورد اصلی ${d.title}`, device: "desktop", width: main.width, height: main.height },
    ...innerFiles.map((f) => ({ file: f.file, role: "page_screenshot", title: f.title, caption: `صفحه ${f.label}`, alt: `صفحه ${f.label} در ${d.title}`, device: "desktop", width: 1440, height: 900 })),
    { file: `${dir}/mobile.webp`, role: "mobile_preview", title: "نمای موبایل", caption: "داشبورد در عرض ۳۹۰ پیکسل", alt: `نمای موبایل ${d.title}`, device: "mobile", width: mobile.width, height: mobile.height },
    { file: `${dir}/detail-kpis.webp`, role: "ui_detail", title: "جزئیات — کارت‌های شاخص", caption: "کارت‌های KPI و ریتم اطلاعات", alt: `جزئیات شاخص‌ها در ${d.title}`, width: kpiCrop.width, height: kpiCrop.height },
  );
  return { images };
}

/* --------------------------------- MAIN --------------------------------- */

async function main() {
  await fs.rm(ASSETS, { recursive: true, force: true });
  await fs.mkdir(ASSETS, { recursive: true });
  const manifest: Manifest = { projects: {}, pdfs: {} };
  const browser = await chromium.launch();
  const started = Date.now();
  try {
    const sites = [...SITES_1, ...SITES_2];
    for (const site of sites) {
      process.stdout.write(`• website ${site.slug} … `);
      manifest.projects[site.slug] = await genWebsite(browser, site);
      console.log("ok");
    }
    for (const cat of CATALOGS) {
      process.stdout.write(`• catalog ${cat.slug} … `);
      const { images, pdfFile } = await genCatalog(browser, cat);
      manifest.projects[cat.slug] = { images };
      manifest.pdfs[cat.slug] = pdfFile;
      console.log("ok");
    }
    for (const card of CARDS) {
      process.stdout.write(`• card ${card.slug} … `);
      manifest.projects[card.slug] = await genCard(browser, card);
      console.log("ok");
    }
    for (const dash of DASHBOARDS) {
      process.stdout.write(`• dashboard ${dash.slug} … `);
      manifest.projects[dash.slug] = await genDashboard(browser, dash);
      console.log("ok");
    }
  } finally {
    await browser.close();
  }
  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
  const count = Object.values(manifest.projects).reduce((n, p) => n + p.images.length, 0);
  console.log(`\nGenerated ${count} images + ${Object.keys(manifest.pdfs).length} PDFs in ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
