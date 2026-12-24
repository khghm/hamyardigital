/* HAMYAR seed — idempotent demo content.
 * - Safe to run many times: existing records and admin edits are preserved.
 * - `tsx prisma/seed.ts --reset-demo` wipes content tables and re-seeds (development only).
 * - Demo accounts are never created in production.
 */
import { PrismaClient } from "@prisma/client";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { SITES_1 } from "../scripts/proto-sites-1";
import { SITES_2 } from "../scripts/proto-sites-2";
import { CATALOGS, CARDS, DASHBOARDS } from "../scripts/proto-other";
import type { WebsiteProject } from "../scripts/proto-types";
import { INDUSTRIES, FAQS, CUSTOMERS, LEADS } from "./seed-data-core";
import { SERVICES, POSTS } from "./seed-data-content";

const prisma = new PrismaClient();
const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, "seed", "assets");
const STORAGE_DIR = path.resolve(ROOT, process.env.STORAGE_DIR || "storage");
const isProd = process.env.NODE_ENV === "production";
const RESET = process.argv.includes("--reset-demo");

type ManifestImage = { file: string; role: string; title: string; caption?: string; alt: string; device?: string; width: number; height: number };
type Manifest = { projects: Record<string, { images: ManifestImage[] }>; pdfs: Record<string, string> };


async function ensureMedia(relFile: string, meta: { alt?: string; title?: string; width?: number | null; height?: number | null } = {}) {
  const storageKey = `seed/${relFile}`;
  const existing = await prisma.mediaAsset.findUnique({ where: { storageKey } });
  if (existing) return existing;
  const src = path.join(ASSETS_DIR, relFile);
  const buffer = await fs.readFile(src);
  const dest = path.join(STORAGE_DIR, storageKey);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, buffer);
  const isPdf = relFile.endsWith(".pdf");
  return prisma.mediaAsset.create({
    data: {
      originalName: path.basename(relFile),
      storedName: path.basename(relFile),
      mimeType: isPdf ? "application/pdf" : "image/webp",
      size: buffer.length,
      width: isPdf ? null : (meta.width ?? null),
      height: isPdf ? null : (meta.height ?? null),
      hash: crypto.createHash("sha256").update(buffer).digest("hex"),
      storageProvider: "local",
      storageKey,
      visibility: "public",
      alt: meta.alt || null,
      title: meta.title || null,
    },
  });
}

async function seedUsers() {
  if (isProd) {
    console.log("• production mode: demo accounts are not seeded.");
    return null;
  }
  const accounts = [
    { username: "admin", name: "مدیر همیار", role: "ADMIN", password: "admin123", email: "admin@hamyar.example" },
    { username: "editor", name: "ویرایشگر محتوا", role: "EDITOR", password: "editor123", email: "editor@hamyar.example" },
    { username: "viewer", name: "بیننده گزارش‌ها", role: "VIEWER", password: "viewer123", email: "viewer@hamyar.example" },
  ];
  let admin = null;
  for (const acc of accounts) {
    let user = await prisma.user.findUnique({ where: { username: acc.username } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          username: acc.username,
          name: acc.name,
          email: acc.email,
          role: acc.role,
          active: true,
          isDemo: true,
          passwordHash: await bcrypt.hash(acc.password, 11),
        },
      });
    }
    if (acc.username === "admin") admin = user;
  }
  console.log("• demo accounts ready (admin / editor / viewer)");
  return admin;
}

async function resetDemoData() {
  if (isProd) {
    console.error("Refusing to reset demo data in production.");
    process.exit(1);
  }
  await prisma.leadNote.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.service.deleteMany();
  await prisma.post.deleteMany();
  await prisma.industry.deleteMany();
  await prisma.page.deleteMany();
  await prisma.faq.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.session.deleteMany();
  await prisma.siteSetting.deleteMany();
  await prisma.mediaAsset.deleteMany();
  console.log("• demo content reset");
}

async function seedSettings() {
  const defaults: Record<string, unknown> = {
    brand: {
      nameFa: "استودیوی توسعه کسب‌وکار همیار",
      nameEn: "HAMYAR DIGITAL ATELIER",
      tagline: "تجربه‌های دیجیتال، فراتر از انتظار.",
      positioning: "Premium Digital Experience & Engineering Studio",
      description: "همیار یک استودیوی تخصصی طراحی و مهندسی دیجیتال است؛ از شناخت مسئله کسب‌وکار تا طراحی تجربه و ساخت وب‌سایت، فروشگاه و سامانه‌های اختصاصی.",
      logoMediaId: null,
    },
    contact: {
      phone: "۰۲۱-۹۱۰۰۰۰۰۰",
      email: "studio@hamyar.example",
      address: "تهران، ایران (نشانی کامل در تنظیمات سایت ثبت می‌شود)",
      workingHours: "شنبه تا چهارشنبه، ۹ تا ۱۸ — پنجشنبه‌ها با هماهنگی قبلی",
    },
    socials: { instagram: "", linkedin: "", telegram: "", x: "" },
    footer: {
      about: "همیار برای کسب‌وکارهایی راهکار می‌سازد که به کیفیتی متمایز نیاز دارند: طراحی دقیق، مهندسی تمیز و تجربه‌ای که ماندگار می‌شود.",
      note: "اطلاعات تماس این نسخه نمایشی است و در بخش تنظیمات قابل تغییر است.",
    },
    seo: {
      defaultTitle: "استودیوی توسعه کسب‌وکار همیار | طراحی و مهندسی تجربه دیجیتال",
      titleTemplate: "%s | همیار",
      defaultDescription: "همیار استودیوی طراحی و توسعه تجربه‌های دیجیتال است: وب‌سایت شرکتی، فروشگاه اینترنتی، وب‌اپلیکیشن، داشبورد مدیریتی، کاتالوگ و کارت ویزیت دیجیتال.",
      keywords: "طراحی وب‌سایت, توسعه نرم‌افزار, فروشگاه اینترنتی, داشبورد مدیریتی, کاتالوگ دیجیتال, کارت ویزیت دیجیتال, همیار",
      ogMediaId: null,
    },
    forms: {
      successMessage: "پیام شما ثبت شد. تیم همیار در اولین فرصت کاری با شما تماس می‌گیرد.",
      consultationIntro: "برای شروع، کافی است چند خط درباره مسئله، هدف و زمان‌بندی پروژه بنویسید. ما پیش از ارسال پیشنهاد، جلسه‌ای کوتاه برای شناخت دقیق نیاز شما ترتیب می‌دهیم.",
    },
  };
  for (const [key, value] of Object.entries(defaults)) {
    const exists = await prisma.siteSetting.findUnique({ where: { key } });
    if (!exists) await prisma.siteSetting.create({ data: { key, value: JSON.stringify(value) } });
  }
}

function websiteContent(p: WebsiteProject) {
  return {
    brief: p.seed.brief,
    challenge: p.seed.challenge,
    strategy: p.seed.strategy,
    designApproach: p.seed.designApproach,
    solution: p.seed.solution,
    features: p.seed.features,
    technologies: p.seed.technologies,
    results: p.seed.results,
  };
}

async function seedPortfolio() {
  const manifest = JSON.parse(await fs.readFile(path.join(ROOT, "seed", "assets-manifest.json"), "utf8")) as Manifest;
  const industryIdBySlug = new Map((await prisma.industry.findMany({ select: { id: true, slug: true } })).map((i) => [i.slug, i.id]));
  const projectMedia: Record<string, string> = {}; // composition media id by project slug (for service/post covers)

  async function createProduct(input: {
    slug: string;
    title: string;
    type: string;
    origin?: string;
    industrySlug: string;
    summary: string;
    description?: string;
    content: Record<string, unknown>;
    accent?: string;
    featured?: boolean;
    sortOrder: number;
    images: { relFile: string; role: string; title?: string; caption?: string; alt?: string; device?: string | null }[];
  }) {
    const existing = await prisma.product.findUnique({ where: { slug: input.slug } });
    if (existing) {
      // Backfill industry if an earlier seed ran before industries existed (never overwrite admin edits).
      if (!existing.industryId) {
        const industryId = industryIdBySlug.get(input.industrySlug) || null;
        if (industryId) return prisma.product.update({ where: { id: existing.id }, data: { industryId } });
      }
      return existing;
    }
    const images: { mediaId: string; role: string; title: string | null; caption: string | null; alt: string | null; device: string | null; sortOrder: number }[] = [];
    for (let i = 0; i < input.images.length; i++) {
      const img = input.images[i];
      const asset = await ensureMedia(img.relFile, {
        alt: img.alt,
        title: img.title,
        width: manifest.projects[input.slug]?.images.find((m) => m.file === img.relFile)?.width ?? null,
        height: manifest.projects[input.slug]?.images.find((m) => m.file === img.relFile)?.height ?? null,
      });
      images.push({
        mediaId: asset.id,
        role: img.role,
        title: img.title ?? null,
        caption: img.caption ?? null,
        alt: img.alt ?? null,
        device: img.device ?? null,
        sortOrder: i,
      });
    }
    return prisma.product.create({
      data: {
        slug: input.slug,
        title: input.title,
        type: input.type,
        origin: input.origin || "concept",
        status: "published",
        industryId: industryIdBySlug.get(input.industrySlug) || null,
        summary: input.summary,
        description: input.description || "",
        year: 2026,
        featured: input.featured || false,
        sortOrder: input.sortOrder,
        accent: input.accent || null,
        content: JSON.stringify(input.content),
        seoTitle: input.title,
        seoDescription: input.summary,
        publishedAt: new Date(),
        images: { create: images },
      },
    });
  }

  let order = 1;
  // 12 concept websites
  for (const p of [...SITES_1, ...SITES_2]) {
    const mImages = manifest.projects[p.slug]?.images || [];
    const product = await createProduct({
      slug: p.slug,
      title: p.title,
      type: p.slug === "nova-fashion" || p.slug === "sabzavar-naturals" ? "ecommerce" : "website",
      industrySlug: p.industry,
      summary: p.seed.summary,
      content: websiteContent(p),
      accent: p.seed.accent,
      featured: Boolean(p.seed.featured),
      sortOrder: order++,
      images: mImages.map((m) => ({ relFile: m.file, role: m.role, title: m.title, caption: m.caption, alt: m.alt, device: m.device || null })),
    });
    const comp = mImages.find((m) => m.role === "responsive_composition");
    if (comp && product) {
      const asset = await ensureMedia(comp.file, { alt: comp.alt });
      projectMedia[p.slug] = asset.id;
    }
  }

  // 2 digital catalogs (+ real PDF attachment)
  for (const cat of CATALOGS) {
    const mImages = manifest.projects[cat.slug]?.images || [];
    const images: { relFile: string; role: string; title?: string; caption?: string; alt?: string; device?: string | null }[] = mImages.map((m) => ({ relFile: m.file, role: m.role, title: m.title, caption: m.caption, alt: m.alt }));
    const pdfRel = manifest.pdfs[cat.slug];
    if (pdfRel) images.push({ relFile: pdfRel, role: "attachment", title: "فایل PDF کاتالوگ", caption: "نسخه چاپی و قابل ارسال", alt: `فایل PDF ${cat.title}` });
    const product = await createProduct({
      slug: cat.slug,
      title: cat.title,
      type: "digital_catalog",
      industrySlug: cat.industry,
      summary: cat.seed.summary,
      content: {
        catalogTopic: cat.pages[1]?.heading || cat.brand,
        pageCount: cat.pages.length,
        displayMode: "نسخه وب صفحه‌محور + PDF",
        brief: cat.seed.brief,
        challenge: cat.seed.challenge,
        designApproach: cat.seed.designApproach,
        solution: cat.seed.solution,
        features: cat.seed.features,
        results: cat.seed.results,
      },
      accent: cat.seed.accent,
      sortOrder: order++,
      images,
    });
    const comp = mImages.find((m) => m.role === "responsive_composition");
    if (comp && product) projectMedia[cat.slug] = (await ensureMedia(comp.file)).id;
  }

  // 2 digital business cards
  for (const card of CARDS) {
    const mImages = manifest.projects[card.slug]?.images || [];
    await createProduct({
      slug: card.slug,
      title: card.title,
      type: "digital_business_card",
      industrySlug: card.industry,
      summary: card.seed.summary,
      content: {
        ownerName: card.ownerName,
        ownerRole: card.ownerRole,
        capabilities: card.seed.features,
        brief: card.seed.brief,
        challenge: card.seed.challenge,
        designApproach: card.seed.designApproach,
        solution: card.seed.solution,
        results: card.seed.results,
      },
      accent: card.seed.accent,
      sortOrder: order++,
      images: mImages.map((m) => ({ relFile: m.file, role: m.role, title: m.title, caption: m.caption, alt: m.alt, device: m.device || null })),
    });
  }

  // 2 dashboards / custom systems
  for (const dash of DASHBOARDS) {
    const mImages = manifest.projects[dash.slug]?.images || [];
    await createProduct({
      slug: dash.slug,
      title: dash.title,
      type: "dashboard",
      industrySlug: dash.industry,
      summary: dash.seed.summary,
      content: {
        dashboardKind: dash.productName,
        userTypes: "مدیران، تیم عملیات و پشتیبانی",
        workflow: "نمای کلی شاخص‌ها → بررسی موارد نیازمند اقدام → مدیریت سفارش‌ها/بیماران → گزارش‌گیری",
        technicalNotes: "داشبورد واکنش‌گرا با کنترل دسترسی نقش‌محور، جدول‌های صفحه‌بندی‌شده و نسخه موبایل برای بررسی سریع.",
        ...websiteContent({ ...({} as WebsiteProject), seed: dash.seed }),
      },
      accent: dash.seed.accent,
      sortOrder: order++,
      images: mImages.map((m) => ({ relFile: m.file, role: m.role, title: m.title, caption: m.caption, alt: m.alt, device: m.device || null })),
    });
    const comp = mImages.find((m) => m.role === "responsive_composition");
    if (comp) projectMedia[dash.slug] = (await ensureMedia(comp.file)).id;
  }

  return projectMedia;
}

async function seedIndustries(projectMedia: Record<string, string>) {
  for (let i = 0; i < INDUSTRIES.length; i++) {
    const ind = INDUSTRIES[i];
    const existing = await prisma.industry.findUnique({ where: { slug: ind.slug } });
    if (existing) {
      const imageId = projectMedia[ind.imageFrom] || null;
      if (!existing.imageId && imageId) await prisma.industry.update({ where: { id: existing.id }, data: { imageId } });
      continue;
    }
    await prisma.industry.create({
      data: {
        slug: ind.slug,
        name: ind.name,
        description: ind.description,
        intro: ind.intro,
        challenges: JSON.stringify(ind.challenges),
        solutions: JSON.stringify(ind.solutions),
        imageId: projectMedia[ind.imageFrom] || null,
        sortOrder: i + 1,
        published: true,
        featured: ["architecture", "jewelry", "health", "technology"].includes(ind.slug),
      },
    });
  }
}

async function seedServices(projectMedia: Record<string, string>) {
  for (let i = 0; i < SERVICES.length; i++) {
    const s = SERVICES[i];
    const existing = await prisma.service.findUnique({ where: { slug: s.slug } });
    if (existing) continue;
    await prisma.service.create({
      data: {
        slug: s.slug,
        title: s.title,
        tagline: s.tagline,
        summary: s.summary,
        problem: s.problem,
        solution: s.solution,
        features: JSON.stringify(s.features),
        deliverables: JSON.stringify(s.deliverables),
        process: JSON.stringify(s.process),
        icon: s.icon,
        category: s.category,
        coverId: projectMedia[s.coverFrom] || null,
        sortOrder: i + 1,
        published: true,
        featured: Boolean(s.featured),
        seoTitle: s.title,
        seoDescription: s.summary,
      },
    });
  }
}

async function seedPosts(adminId: string | null, projectMedia: Record<string, string>) {
  const now = Date.now();
  for (let i = 0; i < POSTS.length; i++) {
    const p = POSTS[i];
    const existing = await prisma.post.findUnique({ where: { slug: p.slug } });
    if (existing) continue;
    await prisma.post.create({
      data: {
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        content: p.content,
        category: p.category,
        tags: JSON.stringify(p.tags),
        authorId: adminId,
        authorName: "تیم همیار",
        coverId: projectMedia[p.coverFrom] || null,
        status: "published",
        publishedAt: new Date(now - (i + 1) * 3 * 24 * 60 * 60 * 1000),
        readingMinutes: p.readingMinutes,
        seoTitle: p.title,
        seoDescription: p.excerpt,
      },
    });
  }
}

async function seedPages(projectMedia: Record<string, string>) {
  const aboutBlocks = [
    {
      id: "about-story",
      type: "rich_text",
      data: {
        title: "همیار چگونه کار می‌کند؟",
        body: "همیار یک استودیوی کوچک و تخصصی است؛ نه یک آژانس عمومی. ما پروژه‌هایی را می‌پذیریم که در آن‌ها طراحی، محتوا و فناوری باید با هم کار کنند و کیفیت خروجی برایمان اهمیت دارد.\n\nدر هر پروژه، ابتدا مسئله کسب‌وکار را روشن می‌کنیم. سپس تجربه را از موبایل طراحی می‌کنیم، با کد تمیز پیاده‌سازی می‌کنیم و پنل مدیریتی تحویل می‌دهیم که تیم شما بتواند بدون برنامه‌نویس محتوا را اداره کند.\n\n**آنچه در همیار اهمیت دارد:** طراحی دقیق، مهندسی قابل نگهداری، شفافیت در گفتار و پرهیز از وعده‌های غیرقابل اثبات.",
      },
    },
    {
      id: "about-principles",
      type: "feature_grid",
      data: {
        title: "اصول کار ما",
        items: [
          { title: "شناخت پیش از طراحی", description: "هیچ خطی روی کاغذ نمی‌آید تا اینکه کسب‌وکار، مخاطب و معیار موفقیت را بفهمیم." },
          { title: "موبایل اول", description: "سلسله‌مراتب محتوا و تعامل‌ها روی کوچک‌ترین نمایشگر تثبیت می‌شود، سپس دسکتاپ کامل می‌شود." },
          { title: "مهندسی قابل نگهداری", description: "مرزبندی روشن لایه‌ها، تایپ‌سیف، اعتبارسنجی سرور و تست‌های خودکار؛ تغییرات آینده کم‌ریسک می‌شوند." },
          { title: "شفافیت", description: "پروژه مفهومی را مفهومی معرفی می‌کنیم و نتیجه‌ای را که قابل اثبات نیست وعده نمی‌دهیم." },
        ],
      },
    },
    {
      id: "about-image",
      type: "image",
      data: {
        mediaId: projectMedia["arka-architecture"] || null,
        alt: "نمونه ترکیب واکنش‌گرای وب‌سایت استودیو معماری آرکا",
        caption: "نمونه‌ای از ارائه تصویری پروژه‌های همیار: ترکیب واقعی دسکتاپ و موبایل از پروتوتایپ پروژه مفهومی آرکا.",
      },
    },
    {
      id: "about-cta",
      type: "cta",
      data: {
        title: "درباره پروژه شما گفت‌وگو کنیم.",
        description: "فرم درخواست مشاوره را پر کنید یا از صفحه تماس پیام بفرستید.",
        primaryLabel: "درخواست مشاوره",
        primaryHref: "/consultation",
        secondaryLabel: "مشاهده نمونه‌کارها",
        secondaryHref: "/portfolio",
      },
    },
  ];

  const privacyBlocks = [
    {
      id: "privacy-1",
      type: "rich_text",
      data: {
        title: "اطلاعاتی که دریافت می‌کنیم",
        body: "در این وب‌سایت تنها اطلاعاتی را دریافت می‌کنیم که خودتان در فرم‌های تماس، درخواست مشاوره یا شروع پروژه وارد می‌کنید: نام، نام کسب‌وکار، ایمیل، شماره تماس، موضوع و متن پیام.\n\nاین نسخه نمایشی، اطلاعات تماس ثبت‌شده را فقط در پایگاه داده محلی نگه می‌دارد و سرویس ایمیل یا پیام‌رسان خارجی به آن متصل نیست.",
      },
    },
    {
      id: "privacy-2",
      type: "rich_text",
      data: {
        title: "نحوه استفاده و نگهداری",
        body: "از اطلاعات شما فقط برای پاسخ به همان درخواست و پیگیری همکاری استفاده می‌شود. دسترسی به این اطلاعات محدود به کاربران مجاز پنل مدیریت است و رمزهای عبور به‌صورت هش‌شده نگهداری می‌شوند.\n\nفایل‌های بارگذاری‌شده در فضای ذخیره‌سازی محلی نگهداری می‌شوند و فایل‌های خصوصی فقط برای کاربران واردشده قابل دسترسی هستند.",
      },
    },
    {
      id: "privacy-3",
      type: "rich_text",
      data: {
        title: "حقوق شما",
        body: "می‌توانید برای مشاهده، اصلاح یا حذف اطلاعات خود با ما تماس بگیرید. پاسخ‌دهی در روزهای کاری انجام می‌شود. این متن یک نمونه اولیه است و پیش از استفاده تجاری باید با مشاور حقوقی نهایی شود.",
      },
    },
  ];

  const termsBlocks = [
    {
      id: "terms-1",
      type: "rich_text",
      data: {
        title: "استفاده از محتوای سایت",
        body: "مطالب، طراحی‌ها، کدها و تصاویر این وب‌سایت متعلق به استودیوی توسعه کسب‌وکار همیار است یا با مجوز استفاده شده‌اند. استفاده غیرتجاری با ذکر منبع مجاز است؛ استفاده تجاری بدون اجازه کتبی مجاز نیست.\n\nپروژه‌های مفهومی برای نمایش توانمندی استودیو ساخته شده‌اند و نباید به‌عنوان پروژه مشتری واقعی معرفی شوند.",
      },
    },
    {
      id: "terms-2",
      type: "rich_text",
      data: {
        title: "محدودیت مسئولیت",
        body: "محتوای این سایت برای معرفی خدمات ارائه شده است. اطلاعات تماس، قیمت‌های تقریبی و زمان‌بندی‌ها جنبه راهنما دارند و تعهد قراردادی ایجاد نمی‌کنند. هر همکاری بر اساس پیشنهاد مکتوب و قرارداد جداگانه انجام می‌شود.",
      },
    },
    {
      id: "terms-3",
      type: "rich_text",
      data: {
        title: "تغییرات",
        body: "همیار می‌تواند این شرایط را در آینده به‌روزرسانی کند. نسخه معتبر همیشه در همین صفحه در دسترس است. این متن یک نمونه اولیه است و پیش از استفاده تجاری باید با مشاور حقوقی نهایی شود.",
      },
    },
  ];

  const pages = [
    {
      slug: "about",
      title: "استودیویی که طراحی را مسئله کسب‌وکار می‌داند.",
      excerpt: "همیار یک استودیوی تخصصی توسعه دیجیتال کسب‌وکار است؛ با تمرکز بر طراحی دقیق، مهندسی تمیز و تجربه‌هایی که سال‌ها بعد هم درست کار می‌کنند.",
      blocks: aboutBlocks,
      seoTitle: "درباره همیار",
    },
    {
      slug: "privacy",
      title: "حریم خصوصی",
      excerpt: "نحوه جمع‌آوری، استفاده و نگهداری اطلاعاتی که در این وب‌سایت ثبت می‌کنید.",
      blocks: privacyBlocks,
      seoTitle: "حریم خصوصی",
    },
    {
      slug: "terms",
      title: "شرایط استفاده",
      excerpt: "قواعد استفاده از این وب‌سایت و محتوای منتشرشده در آن.",
      blocks: termsBlocks,
      seoTitle: "شرایط استفاده",
    },
  ];

  for (const p of pages) {
    const existing = await prisma.page.findUnique({ where: { slug: p.slug } });
    if (existing) continue;
    await prisma.page.create({
      data: { slug: p.slug, title: p.title, excerpt: p.excerpt, blocks: JSON.stringify(p.blocks), status: "published", seoTitle: p.seoTitle, seoDescription: p.excerpt },
    });
  }
}

async function seedFaqs() {
  for (let i = 0; i < FAQS.length; i++) {
    const f = FAQS[i];
    const existing = await prisma.faq.findFirst({ where: { question: f.question } });
    if (existing) continue;
    await prisma.faq.create({ data: { question: f.question, answer: f.answer, category: f.category, sortOrder: i + 1, published: true } });
  }
}

async function seedLeads(adminId: string | null) {
  const now = Date.now();
  const userIds = (await prisma.user.findMany({ where: { active: true }, select: { id: true, role: true } }));
  const owner = adminId || userIds.find((u) => u.role === "ADMIN")?.id || null;
  for (const lead of LEADS) {
    const existing = await prisma.lead.findFirst({ where: { name: lead.name, phone: lead.phone } });
    if (existing) continue;
    const created = await prisma.lead.create({
      data: {
        name: lead.name,
        company: lead.company || null,
        email: lead.email || null,
        phone: lead.phone || null,
        subject: lead.subject,
        message: lead.message,
        source: lead.source,
        status: lead.status,
        priority: lead.priority,
        budget: lead.budget || null,
        serviceInterest: lead.serviceInterest || null,
        ownerId: lead.status === "new" ? null : owner,
        nextFollowUpAt: ["contacted", "reviewing", "qualified"].includes(lead.status) ? new Date(now + 3 * 24 * 60 * 60 * 1000) : null,
        createdAt: new Date(now - lead.daysAgo * 24 * 60 * 60 * 1000),
      },
    });
    if (lead.note) {
      await prisma.leadNote.create({
        data: { leadId: created.id, userId: owner, type: lead.note.type, content: lead.note.content, outcome: lead.note.outcome || null },
      });
    }
  }

  for (const c of CUSTOMERS) {
    const existing = await prisma.customer.findFirst({ where: { name: c.name, company: c.company } });
    if (!existing) await prisma.customer.create({ data: c });
  }
}

async function seedActivity(adminId: string | null) {
  const count = await prisma.activityLog.count();
  if (count > 0) return;
  const samples = [
    { action: "create", entityType: "product", summary: "ایجاد ۱۲ پروژه مفهومی وب‌سایت از داده‌های نمایشی" },
    { action: "publish", entityType: "product", summary: "انتشار محصولات نمایشی نمونه‌کارها" },
    { action: "create", entityType: "service", summary: "افزودن ۱۰ خدمت استودیو" },
    { action: "create", entityType: "post", summary: "انتشار ۸ مقاله وبلاگ" },
    { action: "upload", entityType: "media", summary: "بارگذاری تصاویر واقعی رابط پروژه‌ها در کتابخانه رسانه" },
  ];
  for (let i = 0; i < samples.length; i++) {
    await prisma.activityLog.create({
      data: { userId: adminId, ...samples[i], createdAt: new Date(Date.now() - (samples.length - i) * 60 * 60 * 1000), meta: JSON.stringify({ seed: true }) },
    });
  }
}

async function main() {
  console.log(`HAMYAR seed — env=${process.env.NODE_ENV || "development"}${RESET ? " (reset-demo)" : ""}`);
  if (RESET) await resetDemoData();

  const admin = await seedUsers();
  await seedSettings();
  // Industries must exist before portfolio so products can reference them; images are attached afterwards.
  await seedIndustries({});
  const projectMedia = await seedPortfolio();
  await seedIndustries(projectMedia);
  await seedServices(projectMedia);
  await seedPosts(admin?.id || null, projectMedia);
  await seedPages(projectMedia);
  await seedFaqs();
  await seedLeads(admin?.id || null);
  await seedActivity(admin?.id || null);

  const [products, services, posts, industries, faqs, leads, media, pages] = await Promise.all([
    prisma.product.count(),
    prisma.service.count(),
    prisma.post.count(),
    prisma.industry.count(),
    prisma.faq.count(),
    prisma.lead.count(),
    prisma.mediaAsset.count(),
    prisma.page.count(),
  ]);
  console.log(`Done: ${products} products, ${services} services, ${posts} posts, ${industries} industries, ${faqs} FAQs, ${leads} leads, ${media} media assets, ${pages} pages.`);
  console.log(`Demo login (development only): admin / admin123  —  editor / editor123  —  viewer / viewer123`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
