export const PRODUCT_TYPES = [
  { value: "website", label: "وب‌سایت", plural: "وب‌سایت" },
  { value: "ecommerce", label: "فروشگاه اینترنتی", plural: "فروشگاه اینترنتی" },
  { value: "web_application", label: "وب‌اپلیکیشن", plural: "وب‌اپلیکیشن" },
  { value: "dashboard", label: "داشبورد و پنل مدیریت", plural: "داشبورد و پنل" },
  { value: "digital_catalog", label: "کاتالوگ دیجیتال", plural: "کاتالوگ دیجیتال" },
  { value: "digital_business_card", label: "کارت ویزیت دیجیتال", plural: "کارت ویزیت" },
  { value: "telegram_bot", label: "ربات تلگرام", plural: "ربات تلگرام" },
  { value: "automation", label: "اتوماسیون", plural: "اتوماسیون" },
  { value: "ai_solution", label: "راهکار هوش مصنوعی", plural: "هوش مصنوعی" },
  { value: "other", label: "محصول دیگر", plural: "سایر" },
] as const;

export type ProductType = (typeof PRODUCT_TYPES)[number]["value"];
export const PRODUCT_TYPE_VALUES = PRODUCT_TYPES.map((t) => t.value) as [ProductType, ...ProductType[]];

export const PRODUCT_ORIGINS = [
  { value: "client", label: "پروژه مشتری", short: "مشتری واقعی" },
  { value: "concept", label: "پروژه مفهومی", short: "مفهومی" },
  { value: "internal_demo", label: "دموی داخلی", short: "دموی داخلی" },
] as const;
export type ProductOrigin = (typeof PRODUCT_ORIGINS)[number]["value"];
export const PRODUCT_ORIGIN_VALUES = PRODUCT_ORIGINS.map((o) => o.value) as [ProductOrigin, ...ProductOrigin[]];

export const PRODUCT_STATUSES = [
  { value: "draft", label: "پیش‌نویس" },
  { value: "published", label: "منتشرشده" },
  { value: "archived", label: "بایگانی" },
] as const;

export const IMAGE_ROLES = [
  { value: "cover", label: "تصویر شاخص" },
  { value: "responsive_composition", label: "ترکیب واکنش‌گرا (دسکتاپ + موبایل)" },
  { value: "desktop_preview", label: "نمای دسکتاپ" },
  { value: "mobile_preview", label: "نمای موبایل" },
  { value: "page_screenshot", label: "صفحه داخلی" },
  { value: "ui_detail", label: "برش جزئیات رابط" },
  { value: "catalog_cover", label: "جلد کاتالوگ" },
  { value: "catalog_page", label: "صفحه داخلی کاتالوگ" },
  { value: "business_card_preview", label: "نمای کارت ویزیت" },
  { value: "qr_preview", label: "QR Code" },
  { value: "product_gallery", label: "گالری محصول" },
  { value: "attachment", label: "پیوست (PDF)" },
] as const;
export type ImageRole = (typeof IMAGE_ROLES)[number]["value"];
export const IMAGE_ROLE_VALUES = IMAGE_ROLES.map((r) => r.value) as [ImageRole, ...ImageRole[]];

export const LEAD_STATUSES = [
  { value: "new", label: "جدید", color: "#1F5EFF" },
  { value: "contacted", label: "تماس گرفته شد", color: "#7A4DFF" },
  { value: "reviewing", label: "در حال بررسی", color: "#B26A00" },
  { value: "qualified", label: "واجد شرایط", color: "#0E8A6B" },
  { value: "proposal_sent", label: "پیشنهاد ارسال شد", color: "#0B7285" },
  { value: "converted", label: "تبدیل به مشتری", color: "#1E7B34" },
  { value: "lost", label: "از دست رفته", color: "#B42318" },
  { value: "archived", label: "بایگانی", color: "#6B7280" },
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number]["value"];

export const LEAD_SOURCES = [
  { value: "contact", label: "فرم تماس" },
  { value: "consultation", label: "درخواست مشاوره" },
  { value: "project", label: "درخواست شروع پروژه" },
] as const;

export const USER_ROLES = [
  { value: "ADMIN", label: "مدیر کل", description: "دسترسی کامل به همه بخش‌ها، کاربران و تنظیمات" },
  { value: "EDITOR", label: "ویرایشگر محتوا", description: "مدیریت نمونه‌کارها، رسانه، خدمات، مقالات و سرنخ‌ها" },
  { value: "VIEWER", label: "بیننده", description: "فقط مشاهده داشبورد، فهرست‌ها و جزئیات" },
] as const;
export type UserRole = (typeof USER_ROLES)[number]["value"];

export const ROLE_LABEL: Record<string, string> = {
  ADMIN: "مدیر کل",
  EDITOR: "ویرایشگر محتوا",
  VIEWER: "بیننده",
};

export const SITE = {
  nameFa: "استودیوی توسعه کسب‌وکار همیار",
  nameEn: "HAMYAR DIGITAL ATELIER",
  shortFa: "همیار",
  positioning: "Premium Digital Experience & Engineering Studio",
  defaultUrl: process.env.APP_URL || "http://127.0.0.1:3000",
};

export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const ALLOWED_IMAGE_EXT = ["jpg", "jpeg", "png", "webp", "avif"] as const;

export const PORTFOLIO_PAGE_SIZE = 9;
