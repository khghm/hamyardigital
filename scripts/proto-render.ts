import type { InternalPage, Palette, WebsiteProject } from "./proto-types";

export const esc = (s: unknown) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const FONT_LINK = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Arabic:wght@400;600;700&family=Vazirmatn:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">`;

export function baseCss(p: Palette, display: "serif" | "sans"): string {
  const displayFont = display === "serif" ? `'Noto Serif Arabic','Vazirmatn',serif` : `'Vazirmatn',Tahoma,sans-serif`;
  const ghostBorder = p.dark ? "rgba(255,255,255,.22)" : "rgba(0,0,0,.18)";
  const softBg = p.dark ? "rgba(255,255,255,.045)" : "rgba(0,0,0,.035)";
  return `*{box-sizing:border-box}html,body{margin:0}
body{background:${p.bg};color:${p.ink};font-family:'Vazirmatn',Tahoma,sans-serif;line-height:1.85;font-size:15px;-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:inherit;text-decoration:none}
.display{font-family:${displayFont};font-weight:700;line-height:1.32;letter-spacing:-.005em}
.wrap{max-width:1180px;margin:0 auto;padding:0 48px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 22px;border-radius:3px;font-size:13px;font-weight:600;background:${p.accent};color:${p.accentInk};border:1px solid transparent}
.btn.ghost{background:transparent;color:${p.ink};border-color:${ghostBorder}}
.kicker{font-size:11px;font-weight:600;letter-spacing:.06em;color:${p.accent};display:inline-flex;align-items:center;gap:8px}
.kicker::before{content:"";width:22px;height:1px;background:currentColor;opacity:.6}
.muted{color:${p.muted}}
.top{border-bottom:1px solid ${p.line}}
.nav{display:flex;align-items:center;justify-content:space-between;height:78px;gap:20px}
.brand{display:flex;align-items:center;gap:11px}
.mark{width:38px;height:38px;display:grid;place-items:center;background:${p.accent};color:${p.accentInk};border-radius:3px;font-family:${displayFont};font-weight:700;font-size:19px}
.brand-name{font-family:${displayFont};font-weight:700;font-size:18px;line-height:1.2}
.brand-en{font-size:9px;letter-spacing:.2em;color:${p.muted};font-weight:500;margin-top:2px}
.nav ul{display:flex;gap:26px;list-style:none;margin:0;padding:0;font-size:13px;color:${p.muted};font-weight:500}
.nav ul li:first-child{color:${p.ink};font-weight:600}
.hero{padding:62px 0 66px}
.hero-grid{display:grid;grid-template-columns:1.02fr .98fr;gap:52px;align-items:center}
.hero h1{font-size:58px;margin:18px 0 0}
.lead{font-size:16px;line-height:2;color:${p.muted};margin:22px 0 0;max-width:480px}
.row{display:flex;gap:12px;margin-top:30px;align-items:center}
.stats{display:flex;gap:34px;margin-top:44px;padding-top:24px;border-top:1px solid ${p.line}}
.stat b{display:block;font-family:${displayFont};font-size:26px;font-weight:700;line-height:1.2}
.stat span{font-size:11px;color:${p.muted}}
.art{position:relative;overflow:hidden;border-radius:5px;isolation:isolate}
.art .chip{position:absolute;bottom:16px;right:16px;background:rgba(0,0,0,.42);color:#fff;backdrop-filter:blur(6px);font-size:11px;font-weight:500;padding:7px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.22)}
.hero-art{position:relative}
.hero-art .art{height:470px}
.float-card{position:absolute;left:-18px;bottom:-22px;background:${p.surface};border:1px solid ${p.line};border-radius:5px;padding:16px 20px;box-shadow:0 24px 50px -24px rgba(0,0,0,.35);max-width:230px}
.float-card b{display:block;font-family:${displayFont};font-size:15px}
.float-card span{font-size:11px;color:${p.muted}}
.sec{padding:70px 0;border-top:1px solid ${p.line}}
.sec-head{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;margin-bottom:34px}
.sec-head h2{font-size:36px;margin:12px 0 0;max-width:560px}
.small-link{font-size:12px;font-weight:600;border-bottom:1px solid ${p.accent};padding-bottom:3px}
.cols3{display:grid;grid-template-columns:repeat(3,1fr);gap:26px}
.cols4{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
.cols2{display:grid;grid-template-columns:1fr 1fr;gap:44px;align-items:center}
.svc{border-top:1px solid ${p.line};padding-top:18px}
.svc .n{font-family:${displayFont};font-size:13px;color:${p.accent}}
.svc h3{font-size:18px;margin:8px 0 8px;font-weight:700}
.svc p{font-size:12.5px;line-height:1.95;color:${p.muted};margin:0}
.pcard{background:${p.surface};border:1px solid ${p.line};border-radius:5px;overflow:hidden;display:flex;flex-direction:column}
.pcard .art{height:190px;border-radius:0}
.pcard .body{padding:16px 18px 18px}
.pcard h3{font-size:16px;margin:0;font-weight:700}
.pcard .price{font-size:11.5px;color:${p.accent};font-weight:600;margin-top:3px}
.pcard p{font-size:12px;line-height:1.9;color:${p.muted};margin:8px 0 0}
.points{list-style:none;padding:0;margin:22px 0 0;display:grid;gap:10px}
.points li{display:flex;gap:10px;align-items:flex-start;font-size:13px;color:${p.ink}}
.points li::before{content:"";width:6px;height:6px;margin-top:9px;background:${p.accent};border-radius:1px;flex:none}
.quote{padding:66px 0;border-top:1px solid ${p.line};background:${softBg};text-align:center}
.quote blockquote{font-size:30px;margin:0 auto;max-width:760px;line-height:1.65}
.quote p{font-size:12px;color:${p.muted};margin-top:16px}
.cta{padding:64px 0}
.cta-inner{background:${p.ink};color:${p.bg};border-radius:6px;padding:46px 52px;display:flex;justify-content:space-between;align-items:center;gap:30px}
.cta-inner h2{font-size:32px;margin:0;max-width:560px;color:${p.dark ? "#0f110d" : "#f6f1e6"}}
.cta-inner p{font-size:13px;opacity:.7;margin:10px 0 0;max-width:420px}
.cta-inner .btn{flex:none}
.cta-inner .btn.ghost{color:${p.dark ? "#0f110d" : "#f6f1e6"};border-color:rgba(255,255,255,.3)}
footer{border-top:1px solid ${p.line};padding:34px 0 30px;font-size:12px;color:${p.muted}}
.foot{display:flex;justify-content:space-between;gap:24px;align-items:center}
.foot ul{display:flex;gap:20px;list-style:none;margin:0;padding:0}
/* archetype B — cinematic centered */
.hero-b{text-align:center;padding:76px 0 64px;position:relative;overflow:hidden}
.hero-b::before{content:"";position:absolute;inset:0;background:radial-gradient(60% 50% at 50% 0%, ${p.accent}33, transparent 70%);pointer-events:none}
.hero-b .kicker{justify-content:center}
.hero-b .kicker::after{content:"";width:22px;height:1px;background:currentColor;opacity:.6}
.hero-b h1{font-size:66px;margin:20px auto 0;max-width:820px;position:relative}
.hero-b .lead{margin:22px auto 0;text-align:center;max-width:560px;position:relative}
.hero-b .row{justify-content:center;position:relative}
.hero-b .art{height:420px;margin-top:46px;box-shadow:0 40px 80px -40px rgba(0,0,0,.6)}
.hero-b .stats{justify-content:center;border-top:0;margin-top:30px;padding-top:0}
/* archetype C — bold grid */
.hero-c{padding:56px 0 60px}
.hero-c .hero-grid{grid-template-columns:1.12fr .88fr;align-items:stretch}
.hero-c h1{font-size:62px;margin:16px 0 0;font-weight:800;line-height:1.22}
.hero-c .art{height:100%;min-height:430px}
.hero-c .panel{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:${p.line};border:1px solid ${p.line};border-radius:5px;overflow:hidden;margin-top:46px}
.hero-c .panel .cell{background:${p.bg};padding:18px 20px}
.hero-c .panel .cell b{font-family:${displayFont};font-size:24px;display:block;line-height:1.2}
.hero-c .panel .cell span{font-size:11px;color:${p.muted}}
/* inner pages */
.page-head{padding:46px 0 40px;border-bottom:1px solid ${p.line};background:${softBg}}
.page-head h1{font-size:46px;margin:14px 0 0;max-width:720px}
.page-head p{font-size:14.5px;color:${p.muted};max-width:600px;margin:16px 0 0;line-height:2}
.page-body{padding:52px 0 70px}
.rows{border-top:1px solid ${p.line}}
.rows .rowitem{display:grid;grid-template-columns:60px 240px 1fr;gap:24px;align-items:start;padding:24px 0;border-bottom:1px solid ${p.line}}
.rows .rowitem .n{font-family:${displayFont};font-size:14px;color:${p.accent}}
.rows .rowitem h3{font-size:19px;margin:0;font-weight:700}
.rows .rowitem p{font-size:13px;line-height:1.95;color:${p.muted};margin:0}
.form{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.field{display:flex;flex-direction:column;gap:6px}
.field.full{grid-column:1/-1}
.field label{font-size:11px;font-weight:600;color:${p.ink}}
.field input,.field textarea{background:${p.surface};border:1px solid ${p.line};border-radius:3px;padding:11px 13px;font-family:inherit;font-size:12.5px;color:${p.ink};min-height:42px}
.field textarea{min-height:110px;resize:none}
.info-card{background:${p.surface};border:1px solid ${p.line};border-radius:5px;padding:22px}
.info-card h3{font-size:14px;margin:0 0 12px;font-weight:700}
  .info-card p{font-size:12.5px;color:${p.muted};margin:6px 0 0;line-height:1.9}
  @media (max-width:560px){
    body{font-size:14px}
    .wrap{padding:0 20px}
    .nav{height:64px}
    .nav ul,.nav>.btn{display:none}
    .hero{padding:30px 0 36px}
    .hero-grid,.cols2{grid-template-columns:1fr;gap:28px}
    .cols3,.cols4{grid-template-columns:1fr;gap:22px}
    .hero h1,.hero-b h1,.hero-c h1{font-size:34px}
    .hero-b{padding:38px 0 36px}
    .hero-b .art{height:240px;margin-top:30px}
    .hero-art .art{height:280px!important}
    .float-card{display:none}
    .hero-c .art{min-height:230px!important;height:250px!important}
    .hero-c .panel{margin-top:28px}
    .hero-c .panel .cell{padding:13px 14px}
    .hero-c .panel .cell b{font-size:18px}
    .stats{gap:16px;flex-wrap:wrap;margin-top:28px;padding-top:18px}
    .hero-b .stats{border-top:0;padding-top:0}
    .stat b{font-size:20px}
    .row{flex-wrap:wrap;margin-top:22px}
    .sec{padding:42px 0}
    .sec-head{flex-direction:column;align-items:flex-start;gap:10px;margin-bottom:24px}
    .sec-head h2,.showcase h2{font-size:25px!important}
    .lead{font-size:13.5px!important;line-height:1.95}
    .points li{font-size:12.5px}
    .pcard .art{height:150px}
    .quote{padding:42px 0}
    .quote blockquote{font-size:20px}
    .cta{padding:38px 0}
    .cta-inner{flex-direction:column;align-items:flex-start;padding:26px 22px;gap:18px}
    .cta-inner h2{font-size:23px}
    .foot{flex-direction:column;align-items:flex-start;gap:14px}
    .foot ul{flex-wrap:wrap;gap:12px}
    .page-head{padding:26px 0 24px}
    .page-head h1{font-size:28px}
    .page-head p{font-size:13px}
    .page-body{padding:28px 0 42px}
    .rows .rowitem{grid-template-columns:1fr;gap:6px;padding:18px 0}
    .form{grid-template-columns:1fr}
  }
`;
}

export function art(p: Palette, monogram: string, opts: { height?: string | number; label?: string; variant?: number; radius?: number } = {}): string {
  const [c1, c2, c3] = p.art;
  const v = opts.variant ?? 0;
  const angle = 140 + v * 25;
  const height = opts.height ? (typeof opts.height === "number" ? `${opts.height}px` : opts.height) : "100%";
  const ring = [[-46, -46, 210], [null, null, 0], [-60, null, 260]][v % 3];
  const ringCss = ring[0] === null ? `left:auto;right:-70px;top:auto;bottom:-80px;` : `left:${ring[0]}px;top:${ring[1]}px;`;
  const ringSize = ring[2] || 220;
  return `<div class="art" style="height:${height};border-radius:${opts.radius ?? 5}px;background:radial-gradient(110% 85% at 22% 15%, ${c1} 0%, transparent 58%), repeating-linear-gradient(${angle}deg, rgba(255,255,255,.09) 0 1px, transparent 1px 26px), linear-gradient(${angle}deg, ${c2} 0%, ${c3} 100%)">
    <span style="position:absolute;${ringCss}width:${ringSize}px;height:${ringSize}px;border-radius:50%;border:1px solid rgba(255,255,255,.28)"></span>
    <span style="position:absolute;right:8%;bottom:2%;font-family:'Noto Serif Arabic',serif;font-weight:700;font-size:${opts.variant === 1 ? 150 : 190}px;line-height:1;color:rgba(255,255,255,.14)">${esc(monogram)}</span>
    <span style="position:absolute;left:8%;top:9%;width:72px;height:1px;background:rgba(255,255,255,.5)"></span>
    <span style="position:absolute;left:8%;top:9%;width:1px;height:72px;background:rgba(255,255,255,.5)"></span>
    ${opts.label ? `<span class="chip">${esc(opts.label)}</span>` : ""}
  </div>`;
}

export function header(p: WebsiteProject): string {
  return `<header class="top"><div class="wrap nav">
    <div class="brand"><span class="mark">${esc(p.monogram)}</span><span><span class="brand-name">${esc(p.brand)}</span><span class="brand-en" style="display:block">${esc(p.brandEn)}</span></span></div>
    <ul>${p.nav.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
    <a class="btn">${esc(p.ctaPrimary)}</a>
  </div></header>`;
}

export function footer(p: WebsiteProject): string {
  return `<footer><div class="wrap foot">
    <div class="brand"><span class="mark" style="width:32px;height:32px;font-size:16px">${esc(p.monogram)}</span><span class="brand-name" style="font-size:15px">${esc(p.brand)}</span></div>
    <ul>${p.nav.slice(0, 4).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
    <span dir="ltr">${esc(p.contact.email)} · ${esc(p.contact.phone)}</span>
  </div></footer>`;
}

function statsHtml(p: WebsiteProject, cls = "stats"): string {
  return `<div class="${cls}">${p.stats.map((s) => `<div class="stat"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("")}</div>`;
}

function servicesHtml(p: WebsiteProject): string {
  return p.offerings.map((o, i) => `<div class="svc"><span class="n">${String(i + 1).padStart(2, "0")}</span><h3>${esc(o.name)}</h3><p>${esc(o.desc)}</p></div>`).join("");
}

function productsHtml(p: WebsiteProject): string {
  return p.products.map((pr, i) => `<div class="pcard">${art(p.palette, p.monogram, { height: 190, variant: i, radius: 0, label: "نمای محصول" })}<div class="body"><h3>${esc(pr.name)}</h3><div class="price">${esc(pr.price)}</div><p>${esc(pr.desc)}</p></div></div>`).join("");
}

export function renderHome(p: WebsiteProject): string {
  const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${FONT_LINK}<style>${baseCss(p.palette, p.display)}</style>`;
  let body = "";

  if (p.archetype === "A") {
    body = `
    ${header(p)}
    <section class="hero"><div class="wrap hero-grid">
      <div class="hero-copy">
        <span class="kicker">${esc(p.heroKicker)}</span>
        <h1 class="display">${esc(p.heroTitle)}</h1>
        <p class="lead">${esc(p.heroLead)}</p>
        <div class="row"><a class="btn">${esc(p.ctaPrimary)}</a><a class="btn ghost">درباره ${esc(p.brand)}</a></div>
        ${statsHtml(p)}
      </div>
      <div class="hero-art">${art(p.palette, p.monogram, { height: 470, label: p.tagline })}<div class="float-card"><b>${esc(p.brand)}</b><span>${esc(p.tagline)}</span></div></div>
    </div></section>
    <section class="offer"><div class="wrap">
      <div class="sec-head"><div><span class="kicker">خدمات</span><h2 class="display">${esc(p.offeringsTitle)}</h2></div><span class="small-link">همه خدمات</span></div>
      <div class="cols3">${servicesHtml(p)}</div>
    </div></section>
    <section class="showcase"><div class="wrap cols2">
      <div>${art(p.palette, p.monogram, { height: 380, variant: 2, label: p.brandEn })}</div>
      <div><span class="kicker">درباره ما</span><h2 class="display" style="font-size:34px;margin:12px 0 0">${esc(p.storyTitle)}</h2><p class="lead" style="font-size:14px;max-width:460px">${esc(p.storyBody)}</p>
      <ul class="points">${p.storyPoints.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>
    </div></section>
    <section class="products"><div class="wrap">
      <div class="sec-head"><div><span class="kicker">منتخب</span><h2 class="display">${esc(p.productsTitle)}</h2></div><span class="small-link">مشاهده همه</span></div>
      <div class="cols3">${productsHtml(p)}</div>
    </div></section>
    <section class="quote"><div class="wrap"><blockquote class="display">«${esc(p.quote)}»</blockquote><p>${esc(p.quoteBy)}</p></div></section>
    <section class="cta"><div class="wrap"><div class="cta-inner"><div><h2 class="display">${esc(p.ctaTitle)}</h2><p>${esc(p.ctaText)}</p></div><a class="btn" style="background:${p.palette.accent};color:${p.palette.accentInk}">${esc(p.ctaPrimary)}</a></div></div></section>
    ${footer(p)}`;
  } else if (p.archetype === "B") {
    body = `
    ${header(p)}
    <section class="hero-b"><div class="wrap">
      <span class="kicker">${esc(p.heroKicker)}</span>
      <h1 class="display">${esc(p.heroTitle)}</h1>
      <p class="lead">${esc(p.heroLead)}</p>
      <div class="row"><a class="btn">${esc(p.ctaPrimary)}</a><a class="btn ghost">داستان ${esc(p.brand)}</a></div>
      ${art(p.palette, p.monogram, { height: 420, variant: 1, label: p.tagline })}
      ${statsHtml(p)}
    </div></section>
    <section class="offer"><div class="wrap">
      <div class="sec-head"><div><span class="kicker">مجموعه‌ها</span><h2 class="display">${esc(p.offeringsTitle)}</h2></div><span class="small-link">مشاهده همه</span></div>
      <div class="cols3">${p.offerings.map((o, i) => `<div>${art(p.palette, p.monogram, { height: 220, variant: i, label: o.name })}<h3 style="font-size:17px;margin:16px 0 6px">${esc(o.name)}</h3><p style="font-size:12.5px;color:${p.palette.muted};margin:0;line-height:1.95">${esc(o.desc)}</p></div>`).join("")}</div>
    </div></section>
    <section class="showcase"><div class="wrap cols2">
      <div><span class="kicker">روایت ما</span><h2 class="display" style="font-size:34px;margin:12px 0 0">${esc(p.storyTitle)}</h2><p class="lead" style="font-size:14px;max-width:460px">${esc(p.storyBody)}</p><ul class="points">${p.storyPoints.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>
      <div>${art(p.palette, p.monogram, { height: 380, variant: 2, label: p.brandEn })}</div>
    </div></section>
    <section class="products"><div class="wrap">
      <div class="sec-head"><div><span class="kicker">پیشنهاد ویژه</span><h2 class="display">${esc(p.productsTitle)}</h2></div><span class="small-link">همه موارد</span></div>
      <div class="cols3">${productsHtml(p)}</div>
    </div></section>
    <section class="quote"><div class="wrap"><blockquote class="display">«${esc(p.quote)}»</blockquote><p>${esc(p.quoteBy)}</p></div></section>
    <section class="cta"><div class="wrap"><div class="cta-inner"><div><h2 class="display">${esc(p.ctaTitle)}</h2><p>${esc(p.ctaText)}</p></div><a class="btn" style="background:${p.palette.accent};color:${p.palette.accentInk}">${esc(p.ctaPrimary)}</a></div></div></section>
    ${footer(p)}`;
  } else {
    body = `
    ${header(p)}
    <section class="hero-c"><div class="wrap hero-grid">
      <div>
        <span class="kicker">${esc(p.heroKicker)}</span>
        <h1 class="display">${esc(p.heroTitle)}</h1>
        <p class="lead">${esc(p.heroLead)}</p>
        <div class="row"><a class="btn">${esc(p.ctaPrimary)}</a><a class="btn ghost">مشاوره تخصصی</a></div>
        <div class="panel">${p.stats.map((s) => `<div class="cell"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("")}<div class="cell"><b style="color:${p.palette.accent}">${esc(p.brandEn)}</b><span>${esc(p.tagline)}</span></div></div>
      </div>
      <div>${art(p.palette, p.monogram, { height: "100%", label: p.tagline })}</div>
    </div></section>
    <section class="offer"><div class="wrap">
      <div class="sec-head"><div><span class="kicker">راهکارها</span><h2 class="display">${esc(p.offeringsTitle)}</h2></div><span class="small-link">همه خدمات</span></div>
      <div class="cols4">${servicesHtml(p)}</div>
    </div></section>
    <section class="products"><div class="wrap">
      <div class="sec-head"><div><span class="kicker">منتخب</span><h2 class="display">${esc(p.productsTitle)}</h2></div><span class="small-link">مشاهده همه</span></div>
      <div class="cols3">${productsHtml(p)}</div>
    </div></section>
    <section class="showcase"><div class="wrap cols2">
      <div>${art(p.palette, p.monogram, { height: 360, variant: 2, label: p.brandEn })}</div>
      <div><span class="kicker">چرا ${esc(p.brand)}</span><h2 class="display" style="font-size:34px;margin:12px 0 0">${esc(p.storyTitle)}</h2><p class="lead" style="font-size:14px;max-width:460px">${esc(p.storyBody)}</p><ul class="points">${p.storyPoints.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>
    </div></section>
    <section class="quote"><div class="wrap"><blockquote class="display">«${esc(p.quote)}»</blockquote><p>${esc(p.quoteBy)}</p></div></section>
    <section class="cta"><div class="wrap"><div class="cta-inner"><div><h2 class="display">${esc(p.ctaTitle)}</h2><p>${esc(p.ctaText)}</p></div><a class="btn" style="background:${p.palette.accent};color:${p.palette.accentInk}">${esc(p.ctaPrimary)}</a></div></div></section>
    ${footer(p)}`;
  }
  return `<!doctype html><html lang="fa" dir="rtl"><head>${head}</head><body>${body}</body></html>`;
}

export function renderInner(p: WebsiteProject, page: InternalPage, index: number): string {
  const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${FONT_LINK}<style>${baseCss(p.palette, p.display)}</style>`;
  let content = "";
  if (page.kind === "list") {
    content = `<div class="rows">${p.offerings.map((o, i) => `<div class="rowitem"><span class="n">${String(i + 1).padStart(2, "0")}</span><h3>${esc(o.name)}</h3><p>${esc(o.desc)}</p></div>`).join("")}</div>
    <div style="margin-top:34px">${art(p.palette, p.monogram, { height: 240, variant: index, label: p.brandEn })}</div>`;
  } else if (page.kind === "grid") {
    content = `<div class="cols3">${p.products.map((pr, i) => `<div class="pcard">${art(p.palette, p.monogram, { height: 200, variant: i, radius: 0, label: "نمای محصول" })}<div class="body"><h3>${esc(pr.name)}</h3><div class="price">${esc(pr.price)}</div><p>${esc(pr.desc)}</p></div></div>`).join("")}</div>`;
  } else if (page.kind === "about") {
    content = `<div class="cols2"><div>${art(p.palette, p.monogram, { height: 380, variant: 1, label: p.heroKicker })}</div><div><h2 class="display" style="font-size:30px;margin:0">${esc(p.storyTitle)}</h2><p class="lead" style="font-size:14px;max-width:460px">${esc(p.storyBody)}</p><ul class="points">${p.storyPoints.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div></div><div style="margin-top:40px">${statsHtml(p)}</div>`;
  } else {
    content = `<div class="cols2" style="align-items:start"><div class="info-card"><h3>اطلاعات تماس</h3><p><b>تلفن:</b> ${esc(p.contact.phone)}</p><p><b>ایمیل:</b> <span dir="ltr">${esc(p.contact.email)}</span></p><p><b>نشانی:</b> ${esc(p.contact.address)}</p><p><b>ساعات کاری:</b> ${esc(p.contact.hours)}</p><div style="margin-top:18px">${art(p.palette, p.monogram, { height: 170, variant: 2, label: p.brandEn })}</div></div>
    <div class="form"><div class="field"><label>نام و نام خانوادگی</label><input value=""></div><div class="field"><label>شماره تماس</label><input value=""></div><div class="field full"><label>موضوع</label><input value=""></div><div class="field full"><label>پیام شما</label><textarea></textarea></div><div class="field full"><a class="btn" style="justify-self:flex-start">ارسال پیام</a></div></div></div>`;
  }
  return `<!doctype html><html lang="fa" dir="rtl"><head>${head}</head><body>
    ${header(p)}
    <section class="page-head"><div class="wrap"><span class="kicker">${esc(page.kicker)}</span><h1 class="display">${esc(page.title)}</h1><p>${esc(page.lead)}</p></div></section>
    <section class="page-body"><div class="wrap">${content}</div></section>
    <section class="cta"><div class="wrap"><div class="cta-inner"><div><h2 class="display">${esc(p.ctaTitle)}</h2><p>${esc(p.ctaText)}</p></div><a class="btn" style="background:${p.palette.accent};color:${p.palette.accentInk}">${esc(p.ctaPrimary)}</a></div></div></section>
    ${footer(p)}</body></html>`;
}

export function renderCollage(p: WebsiteProject, imgs: { desktop: string; mobile: string; inner?: string }, variant: "cover" | "composition"): string {
  const [c1, c2, c3] = p.palette.art;
  const isCover = variant === "cover";
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">${FONT_LINK}<style>
  *{box-sizing:border-box}html,body{margin:0}
  body{width:1600px;height:1000px;overflow:hidden;font-family:'Vazirmatn',Tahoma,sans-serif;color:#fff;background:
    radial-gradient(80% 70% at 85% 10%, ${c1}cc 0%, transparent 60%),
    radial-gradient(70% 80% at 10% 95%, ${c2}bb 0%, transparent 60%),
    linear-gradient(140deg, ${c3} 0%, #0d0e0c 100%);position:relative}
  .grid{position:absolute;inset:0;background-image:linear-gradient(to bottom, rgba(255,255,255,.055) 1px, transparent 1px),linear-gradient(to right, rgba(255,255,255,.055) 1px, transparent 1px);background-size:100% 80px, 80px 100%}
  .frame{border-radius:10px;overflow:hidden;box-shadow:0 40px 90px -30px rgba(0,0,0,.65), 0 0 0 1px rgba(255,255,255,.16)}
  .browser{position:absolute;right:70px;top:${isCover ? 208 : 196}px;width:${isCover ? 1010 : 980}px;background:#151713}
  .bar{height:38px;display:flex;align-items:center;gap:7px;padding:0 16px;background:#1f231d;border-bottom:1px solid rgba(255,255,255,.07)}
  .dot{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.22)}
  .dot:first-child{background:#e2583a}
  .url{margin-inline-start:14px;font-size:11px;color:rgba(255,255,255,.55);background:rgba(255,255,255,.07);padding:4px 14px;border-radius:20px;direction:ltr}
  .browser img{display:block;width:100%;height:${isCover ? 640 : 630}px;object-fit:cover;object-position:top}
  .phone{position:absolute;left:${isCover ? 120 : 110}px;top:${isCover ? 292 : 304}px;width:270px;height:560px;border-radius:38px;background:#111;padding:11px;box-shadow:0 50px 90px -30px rgba(0,0,0,.75), 0 0 0 1px rgba(255,255,255,.18);z-index:3}
  .phone .screen{width:100%;height:100%;border-radius:28px;overflow:hidden;background:#fff}
  .phone img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
  .inner{position:absolute;left:${isCover ? 250 : 300}px;top:${isCover ? 150 : 156}px;width:330px;height:215px;border-radius:8px;overflow:hidden;box-shadow:0 30px 60px -24px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.18);z-index:2;background:#fff;transform:rotate(${isCover ? "-4deg" : "3deg"})}
  .inner img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
  .title{position:absolute;right:72px;top:34px;max-width:820px}
  .kicker{font-size:15px;letter-spacing:.04em;color:rgba(255,255,255,.72);display:inline-flex;align-items:center;gap:10px}
  .kicker::before{content:"";width:34px;height:1px;background:${p.palette.accent}}
  h1{font-family:'Noto Serif Arabic',serif;font-weight:700;font-size:${isCover ? 50 : 42}px;line-height:1.3;margin:8px 0 0;text-shadow:0 4px 30px rgba(0,0,0,.35)}
  .sub{font-size:15px;color:rgba(255,255,255,.72);margin-top:6px}
  .meta{position:absolute;left:70px;top:56px;display:flex;flex-direction:column;gap:8px;align-items:flex-end;z-index:4}
  .tag{font-size:12px;padding:7px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.25);backdrop-filter:blur(8px)}
  .tag.hot{background:${p.palette.accent};color:${p.palette.accentInk};border-color:transparent;font-weight:700}
  .caption{position:absolute;right:72px;bottom:34px;font-size:12px;color:rgba(255,255,255,.6);display:flex;align-items:center;gap:10px}
  .caption b{color:#fff;font-weight:600}
  </style></head><body>
  <div class="grid"></div>
  <div class="meta"><span class="tag hot">پروژه مفهومی · ${esc(p.brandEn)}</span><span class="tag">${esc(p.heroKicker)}</span></div>
  <div class="title"><span class="kicker">${esc(p.brand)} — ${esc(p.archetype === "B" ? "تجربه سینمایی" : p.archetype === "C" ? "شبکه جسورانه" : "روایت تحریریه‌ای")}</span><h1>${esc(isCover ? p.tagline : p.title)}</h1><div class="sub">${esc(p.heroKicker)}</div></div>
  ${imgs.inner ? `<div class="inner"><img src="${imgs.inner}" alt=""></div>` : ""}
  <div class="browser frame"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url">https://${p.slug.replace(/-/g, "")}.example</span></div><img src="${imgs.desktop}" alt=""></div>
  <div class="phone"><div class="screen"><img src="${imgs.mobile}" alt=""></div></div>
  <div class="caption"><b>${esc(p.brand)}</b> · تصاویر واقعی از رابط پروتوتایپ · دسکتاپ ۱۴۴۰px و موبایل ۳۹۰px</div>
  </body></html>`;
}
