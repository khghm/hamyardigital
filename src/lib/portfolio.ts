import { IMAGE_ROLES, PRODUCT_ORIGINS, PRODUCT_TYPES, type ImageRole, type ProductType } from "@/lib/constants";
import { parseJson, stringifyJson } from "@/lib/json";

/* ------------------------------------------------------------------ */
/* Dynamic per-type form configuration (drives the admin product form) */
/* ------------------------------------------------------------------ */

export type FieldType = "text" | "textarea" | "number" | "url" | "list" | "lines";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  help?: string;
  full?: boolean;
};

export type FormSection = { title: string; description?: string; fields: FieldDef[] };

export type MediaSlot = {
  role: ImageRole;
  label: string;
  hint: string;
  multiple?: boolean;
  device?: "desktop" | "mobile" | "none";
  minCount?: number;
};

export type TypeFormConfig = {
  tagline: string;
  sections: FormSection[];
  mediaSlots: MediaSlot[];
};

const storyFields: FieldDef[] = [
  { name: "brief", label: "خلاصه بریف", type: "textarea", placeholder: "هدف کسب‌وکار و دامنه پروژه در دو یا سه جمله", full: true },
  { name: "challenge", label: "مسئله", type: "textarea", full: true, placeholder: "کسب‌وکار با چه مسئله‌ای روبه‌رو بود؟" },
  { name: "strategy", label: "راهبرد", type: "textarea", full: true, placeholder: "چه رویکردی برای حل مسئله انتخاب شد؟" },
  { name: "designApproach", label: "رویکرد طراحی", type: "textarea", full: true, placeholder: "زبان بصری، تایپوگرافی، ترکیب‌بندی و منطق تجربه" },
  { name: "solution", label: "راهکار", type: "textarea", full: true, placeholder: "چه چیزی ساخته شد و چگونه کار می‌کند؟" },
  { name: "features", label: "ویژگی‌ها", type: "list", full: true, help: "هر ویژگی در یک خط" },
  { name: "technologies", label: "فناوری‌ها", type: "list", full: true, help: "هر مورد در یک خط؛ فناوری‌های واقعی یا مفهومی به‌کاررفته" },
  { name: "results", label: "نتیجه", type: "lines", full: true, help: "فقط نتایج قابل اثبات؛ برای پروژه‌های مفهومی خالی بگذارید یا «معیارهای ارزیابی» بنویسید" },
];

const websiteMedia: MediaSlot[] = [
  { role: "cover", label: "تصویر شاخص", hint: "بهترین تصویر پروژه؛ ترکیب اختصاصی دسکتاپ و موبایل", minCount: 1 },
  { role: "responsive_composition", label: "ترکیب واکنش‌گرا", hint: "ترکیب دسکتاپ و موبایل در یک قاب", minCount: 1 },
  { role: "desktop_preview", label: "نمای کامل دسکتاپ", hint: "اسکرین‌شات واقعی صفحه اصلی در عرض دسکتاپ", device: "desktop", minCount: 1 },
  { role: "mobile_preview", label: "نمای کامل موبایل", hint: "اسکرین‌شات واقعی صفحه اصلی در عرض موبایل", device: "mobile", minCount: 1 },
  { role: "page_screenshot", label: "صفحه‌های داخلی", hint: "حداقل سه صفحه متفاوت (خدمات، محصول، تماس، درباره…)", multiple: true, device: "desktop", minCount: 3 },
  { role: "ui_detail", label: "برش‌های جزئیات رابط", hint: "نزدیک از تایپوگرافی، ناوبری، کارت‌ها، فرم‌ها و تعاملات", multiple: true },
];

const catalogMedia: MediaSlot[] = [
  { role: "catalog_cover", label: "جلد کاتالوگ", hint: "تصویر شاخص جلد", minCount: 1 },
  { role: "responsive_composition", label: "تصویر ترکیبی دستگاه", hint: "نمایش کاتالوگ روی دسکتاپ و موبایل", minCount: 1 },
  { role: "catalog_page", label: "صفحات داخلی کاتالوگ", hint: "حداقل سه صفحه واقعی از کاتالوگ", multiple: true, minCount: 3 },
  { role: "ui_detail", label: "جزئیات طراحی", hint: "برش نزدیک از تایپوگرافی، جدول محصولات یا اینفوگرافیک", multiple: true },
  { role: "attachment", label: "فایل PDF اصلی", hint: "فایل PDF قابل دانلود (اختیاری)", multiple: true },
];

const cardMedia: MediaSlot[] = [
  { role: "cover", label: "تصویر شاخص کارت", hint: "ترکیب کارت در قاب موبایل", minCount: 1 },
  { role: "mobile_preview", label: "نمای کامل روی گوشی", hint: "اسکرین‌شات کامل صفحه کارت", device: "mobile", minCount: 1 },
  { role: "page_screenshot", label: "بخش‌های کارت", hint: "حداقل دو بخش: پروفایل، اطلاعات تماس، شبکه‌های اجتماعی", multiple: true, device: "mobile", minCount: 2 },
  { role: "qr_preview", label: "QR Code", hint: "تصویر QR اختصاصی کارت", minCount: 1 },
  { role: "ui_detail", label: "جزئیات UI", hint: "برش نزدیک از دکمه‌ها و تعاملات", multiple: true },
];

const dashboardMedia: MediaSlot[] = [
  { role: "cover", label: "تصویر شاخص", hint: "ترکیب داشبورد دسکتاپ و موبایل", minCount: 1 },
  { role: "responsive_composition", label: "ترکیب واکنش‌گرا", hint: "دسکتاپ و موبایل در یک قاب", minCount: 1 },
  { role: "desktop_preview", label: "نمای داشبورد اصلی", hint: "اسکرین‌شات صفحه اصلی", device: "desktop", minCount: 1 },
  { role: "page_screenshot", label: "صفحه‌های داخلی", hint: "حداقل دو صفحه داخلی", multiple: true, device: "desktop", minCount: 2 },
  { role: "mobile_preview", label: "نمای موبایل", hint: "نسخه موبایل (در صورت پشتیبانی)", device: "mobile" },
  { role: "ui_detail", label: "جزئیات رابط", hint: "نمودارها، جدول‌ها و اجزای کلیدی", multiple: true },
];

const automationMedia: MediaSlot[] = [
  { role: "cover", label: "تصویر شاخص", hint: "نمای جریان کاری یا رابط محصول", minCount: 1 },
  { role: "responsive_composition", label: "ترکیب نمایشی", hint: "نمایش رابط در دسکتاپ و موبایل", minCount: 1 },
  { role: "page_screenshot", label: "صفحه‌ها و مراحل", hint: "حداقل دو تصویر از رابط گفت‌وگو، گردش کار یا خروجی", multiple: true, minCount: 2 },
  { role: "ui_detail", label: "جزئیات رابط", hint: "برش نزدیک از پیام‌ها، نمودارها یا کنترل‌ها", multiple: true },
];

export const TYPE_FORM_CONFIG: Record<ProductType, TypeFormConfig> = {
  website: {
    tagline: "وب‌سایت شرکتی، سازمانی یا برند",
    sections: [
      { title: "اطلاعات پروژه", fields: [{ name: "siteUrl", label: "آدرس سایت", type: "url" }, { name: "clientType", label: "نوع وب‌سایت", type: "text", placeholder: "شرکتی، سازمانی، برند شخصی…" }] },
      { title: "روایت پروژه", fields: storyFields },
    ],
    mediaSlots: websiteMedia,
  },
  ecommerce: {
    tagline: "فروشگاه اینترنتی با تجربه خرید اختصاصی",
    sections: [
      { title: "اطلاعات فروشگاه", fields: [{ name: "siteUrl", label: "آدرس فروشگاه", type: "url" }, { name: "productCategory", label: "دسته محصولات", type: "text", placeholder: "طلا و جواهر، پوشاک، محصولات طبیعی…" }] },
      { title: "روایت پروژه", fields: storyFields },
    ],
    mediaSlots: websiteMedia,
  },
  web_application: {
    tagline: "وب‌اپلیکیشن با گردش‌کار اختصاصی",
    sections: [
      { title: "اطلاعات محصول", fields: [{ name: "appKind", label: "نوع وب‌اپلیکیشن", type: "text", placeholder: "رزرو، مدیریت سفارش، پورتال مشتری…" }, { name: "userTypes", label: "کاربران هدف", type: "text" }, { name: "siteUrl", label: "آدرس نسخه نمایشی", type: "url" }] },
      { title: "روایت پروژه", fields: storyFields },
      { title: "توضیحات فنی", fields: [{ name: "workflow", label: "گردش‌کار", type: "textarea", full: true }, { name: "technicalNotes", label: "یادداشت‌های فنی", type: "textarea", full: true }] },
    ],
    mediaSlots: dashboardMedia,
  },
  dashboard: {
    tagline: "داشبورد مدیریتی و پنل اختصاصی",
    sections: [
      { title: "اطلاعات سامانه", fields: [{ name: "dashboardKind", label: "نوع سامانه", type: "text", placeholder: "CRM، مدیریت فروش، پنل پشتیبانی…" }, { name: "userTypes", label: "نقش‌های کاربری", type: "text" }, { name: "siteUrl", label: "آدرس نسخه نمایشی", type: "url" }] },
      { title: "روایت پروژه", fields: storyFields },
      { title: "توضیحات فنی", fields: [{ name: "workflow", label: "گردش‌کار", type: "textarea", full: true }, { name: "technicalNotes", label: "یادداشت‌های فنی", type: "textarea", full: true }] },
    ],
    mediaSlots: dashboardMedia,
  },
  digital_catalog: {
    tagline: "کاتالوگ دیجیتال تعاملی و قابل ارائه",
    sections: [
      {
        title: "مشخصات کاتالوگ",
        fields: [
          { name: "catalogTopic", label: "موضوع کاتالوگ", type: "text" },
          { name: "pageCount", label: "تعداد صفحات", type: "number" },
          { name: "displayMode", label: "نوع نمایش", type: "text", placeholder: "Flipbook آنلاین، PDF تعاملی، وب‌کاتالوگ" },
          { name: "onlineUrl", label: "لینک نسخه آنلاین", type: "url" },
        ],
      },
      { title: "روایت پروژه", fields: storyFields.filter((f) => f.name !== "technologies") },
    ],
    mediaSlots: catalogMedia,
  },
  digital_business_card: {
    tagline: "کارت ویزیت دیجیتال با هویت اختصاصی",
    sections: [
      {
        title: "مشخصات کارت",
        fields: [
          { name: "ownerName", label: "نام صاحب کارت / برند", type: "text" },
          { name: "ownerRole", label: "سمت یا تخصص", type: "text" },
          { name: "cardUrl", label: "لینک کارت منتشرشده", type: "url" },
          { name: "vcardUrl", label: "لینک فایل vCard", type: "url" },
          { name: "capabilities", label: "قابلیت‌ها", type: "list", full: true, help: "ذخیره مخاطب، QR Code، اشتراک‌گذاری، فرم تماس…" },
        ],
      },
      { title: "روایت پروژه", fields: storyFields.filter((f) => ["brief", "challenge", "designApproach", "solution", "features"].includes(f.name)) },
    ],
    mediaSlots: cardMedia,
  },
  telegram_bot: {
    tagline: "ربات تلگرام برای فروش، پشتیبانی یا عملیات",
    sections: [
      { title: "مشخصات ربات", fields: [{ name: "botUsername", label: "شناسه ربات", type: "text" }, { name: "platform", label: "پیام‌رسان", type: "text", placeholder: "تلگرام" }] },
      { title: "روایت پروژه", fields: storyFields },
    ],
    mediaSlots: automationMedia,
  },
  automation: {
    tagline: "اتوماسیون فرایندهای تکراری کسب‌وکار",
    sections: [
      { title: "مشخصات اتوماسیون", fields: [{ name: "trigger", label: "محرک فرایند", type: "text" }, { name: "workflow", label: "گردش‌کار", type: "textarea", full: true }] },
      { title: "روایت پروژه", fields: storyFields },
    ],
    mediaSlots: automationMedia,
  },
  ai_solution: {
    tagline: "راهکار هوش مصنوعی متصل به فرایند کسب‌وکار",
    sections: [
      { title: "مشخصات راهکار", fields: [{ name: "modelKind", label: "نوع راهکار", type: "text", placeholder: "دستیار پاسخ‌گو، تحلیل اسناد، پیشنهاد هوشمند…" }, { name: "workflow", label: "مراحل پردازش", type: "textarea", full: true }] },
      { title: "روایت پروژه", fields: storyFields },
    ],
    mediaSlots: automationMedia,
  },
  other: {
    tagline: "سایر محصولات دیجیتال",
    sections: [
      { title: "مشخصات محصول", fields: [{ name: "productKind", label: "نوع محصول", type: "text" }, { name: "siteUrl", label: "آدرس محصول", type: "url" }] },
      { title: "روایت پروژه", fields: storyFields },
    ],
    mediaSlots: automationMedia,
  },
};

const CONTENT_KEYS = [
  "brief", "challenge", "strategy", "designApproach", "solution", "features", "technologies", "results",
  "clientType", "productCategory", "appKind", "userTypes", "workflow", "technicalNotes",
  "catalogTopic", "pageCount", "displayMode", "onlineUrl",
  "ownerName", "ownerRole", "cardUrl", "vcardUrl", "capabilities",
  "botUsername", "platform", "trigger", "modelKind", "productKind", "dashboardKind", "siteUrl",
];

const LIST_KEYS = ["features", "technologies", "results", "capabilities"];
const NUMBER_KEYS = ["pageCount"];

export type ProductContent = Record<string, string | string[] | number>;

/** Normalize untrusted content JSON to known keys and expected primitive types. */
export function normalizeProductContent(raw: unknown): ProductContent {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const out: ProductContent = {};
  for (const key of CONTENT_KEYS) {
    const value = src[key];
    if (value === undefined || value === null) continue;
    if (LIST_KEYS.includes(key)) {
      if (Array.isArray(value)) {
        const list = value.map((v) => String(v).trim().slice(0, 400)).filter(Boolean).slice(0, 40);
        if (list.length) out[key] = list;
      }
    } else if (NUMBER_KEYS.includes(key)) {
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0 && n <= 100000) out[key] = Math.round(n);
    } else {
      const text = String(value).trim().slice(0, 8000);
      if (text) out[key] = text;
    }
  }
  return out;
}

export function contentToJson(content: ProductContent): string {
  return stringifyJson(content);
}

export function parseProductContent(json: string | null | undefined): ProductContent {
  return normalizeProductContent(parseJson<unknown>(json, {}));
}

export function getProductTypeLabel(type: string): string {
  return PRODUCT_TYPES.find((t) => t.value === type)?.label || "محصول دیجیتال";
}

export function getOriginLabel(origin: string): string {
  return PRODUCT_ORIGINS.find((o) => o.value === origin)?.short || "مفهومی";
}

export function getImageRoleLabel(role: string): string {
  return IMAGE_ROLES.find((r) => r.value === role)?.label || role;
}

export function typeNeeds(role: ImageRole, type: string, images: { role: string }[]): number {
  const config = TYPE_FORM_CONFIG[(type as ProductType) in TYPE_FORM_CONFIG ? (type as ProductType) : "other"];
  const slot = config.mediaSlots.find((s) => s.role === role);
  if (!slot) return 0;
  const have = images.filter((i) => i.role === role).length;
  return Math.max(0, (slot.minCount || 0) - have);
}

export type PublishableProduct = {
  title: string;
  slug: string;
  type: string;
  origin: string;
  summary: string;
  industryId: string | null;
  content: string;
  seoDescription: string | null | undefined;
};

export type PublishableImage = { role: string; mediaId: string; media?: { mimeType?: string } | null };

export function validateForPublish(product: PublishableProduct, images: PublishableImage[]): string[] {
  const errors: string[] = [];
  if (!product.title || product.title.trim().length < 2) errors.push("عنوان پروژه را وارد کنید.");
  if (!product.summary || product.summary.trim().length < 10) errors.push("خلاصه پروژه باید حداقل ۱۰ کاراکتر باشد.");
  if (!product.slug) errors.push("نامک (Slug) را وارد کنید.");
  if (!product.industryId) errors.push("دسته صنعت را انتخاب کنید.");
  const config = TYPE_FORM_CONFIG[(product.type as ProductType) in TYPE_FORM_CONFIG ? (product.type as ProductType) : "other"];
  if (images.length === 0) {
    errors.push("پیش از انتشار، حداقل یک تصویر برای پروژه بارگذاری کنید.");
    return errors;
  }
  for (const slot of config.mediaSlots) {
    if (!slot.minCount) continue;
    const have = images.filter((i) => i.role === slot.role).length;
    if (have < slot.minCount) {
      errors.push(
        `«${slot.label}»: حداقل ${slot.minCount} تصویر لازم است (اکنون ${have} تصویر ثبت شده).`,
      );
    }
  }
  return errors;
}

/** Display order for the case-study gallery. */
export const GALLERY_ROLE_ORDER: string[] = [
  "responsive_composition",
  "desktop_preview",
  "mobile_preview",
  "page_screenshot",
  "catalog_page",
  "ui_detail",
  "product_gallery",
  "qr_preview",
  "business_card_preview",
  "attachment",
  "catalog_cover",
  "cover",
];
