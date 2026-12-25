import { prisma } from "@/lib/db";
import { parseJson } from "@/lib/json";

export type SiteSettings = {
  brand: {
    nameFa: string;
    nameEn: string;
    tagline: string;
    positioning: string;
    description: string;
    logoMediaId: string | null;
  };
  contact: {
    phone: string;
    email: string;
    address: string;
    workingHours: string;
  };
  socials: {
    instagram: string;
    linkedin: string;
    telegram: string;
    x: string;
  };
  footer: {
    about: string;
    note: string;
  };
  seo: {
    defaultTitle: string;
    titleTemplate: string;
    defaultDescription: string;
    keywords: string;
    ogMediaId: string | null;
  };
  forms: {
    successMessage: string;
    consultationIntro: string;
  };
};

export const DEFAULT_SETTINGS: SiteSettings = {
  brand: {
    nameFa: "استودیوی توسعه کسب‌وکار همیار",
    nameEn: "HAMYAR DIGITAL ATELIER",
    tagline: "تجربه‌های دیجیتال، فراتر از انتظار.",
    positioning: "Premium Digital Experience & Engineering Studio",
    description:
      "همیار یک استودیوی تخصصی طراحی و مهندسی دیجیتال است؛ از شناخت مسئله کسب‌وکار تا طراحی تجربه و ساخت وب‌سایت، فروشگاه و سامانه‌های اختصاصی.",
    logoMediaId: null,
  },
  contact: {
    phone: "۰۲۱-۹۱۰۰۰۰۰۰",
    email: "studio@hamyar.example",
    address: "تهران، ایران (نشانی کامل در تنظیمات سایت ثبت می‌شود)",
    workingHours: "شنبه تا چهارشنبه، ۹ تا ۱۸ — پنجشنبه‌ها با هماهنگی قبلی",
  },
  socials: {
    instagram: "",
    linkedin: "",
    telegram: "",
    x: "",
  },
  footer: {
    about:
      "همیار برای کسب‌وکارهایی راهکار می‌سازد که به کیفیتی متمایز نیاز دارند: طراحی دقیق، مهندسی تمیز و تجربه‌ای که ماندگار می‌شود.",
    note: "اطلاعات تماس این نسخه نمایشی است و در بخش تنظیمات قابل تغییر است.",
  },
  seo: {
    defaultTitle: "استودیوی توسعه کسب‌وکار همیار | طراحی و مهندسی تجربه دیجیتال",
    titleTemplate: "%s | همیار",
    defaultDescription:
      "همیار استودیوی طراحی و توسعه تجربه‌های دیجیتال است: وب‌سایت شرکتی، فروشگاه اینترنتی، وب‌اپلیکیشن، داشبورد مدیریتی، کاتالوگ و کارت ویزیت دیجیتال.",
    keywords: "طراحی وب‌سایت, توسعه نرم‌افزار, فروشگاه اینترنتی, داشبورد مدیریتی, کاتالوگ دیجیتال, کارت ویزیت دیجیتال, همیار",
    ogMediaId: null,
  },
  forms: {
    successMessage: "پیام شما ثبت شد. تیم همیار در اولین فرصت کاری با شما تماس می‌گیرد.",
    consultationIntro:
      "برای شروع، کافی است چند خط درباره مسئله، هدف و زمان‌بندی پروژه بنویسید. ما پیش از ارسال پیشنهاد، جلسه‌ای کوتاه برای شناخت دقیق نیاز شما ترتیب می‌دهیم.",
  },
};

function mergeDeep<T>(base: T, patch: unknown): T {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch as Record<string, unknown>)) {
    if (!(key in out)) continue; // ignore unknown keys
    const baseValue = out[key];
    const baseIsObj = baseValue !== null && typeof baseValue === "object" && !Array.isArray(baseValue);
    const valIsObj = value !== null && typeof value === "object" && !Array.isArray(value);
    if (baseIsObj && valIsObj) {
      out[key] = mergeDeep(baseValue, value);
    } else if (!baseIsObj || !valIsObj) {
      // Allow primitive/null fields to change, including nullable string fields
      // such as logoMediaId/ogMediaId that move between null and a string id.
      if (typeof baseValue === typeof value || baseValue === null || value === null || value === undefined) {
        out[key] = value === undefined ? baseValue : value;
      }
    }
  }
  return out as T;
}

export async function getSettings(): Promise<SiteSettings> {
  try {
    const rows = await prisma.siteSetting.findMany();
    let settings = DEFAULT_SETTINGS;
    for (const row of rows) settings = mergeDeep(settings, { [row.key]: parseJson<unknown>(row.value, {}) });
    return settings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function updateSettings(patch: unknown): Promise<SiteSettings> {
  const current = await getSettings();
  const next = mergeDeep(current, patch);
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]) {
    await prisma.siteSetting.upsert({
      where: { key },
      create: { key, value: JSON.stringify(next[key]) },
      update: { value: JSON.stringify(next[key]) },
    });
  }
  return next;
}
