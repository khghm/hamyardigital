import { z } from "zod";
import { IMAGE_ROLE_VALUES, PRODUCT_ORIGIN_VALUES, PRODUCT_TYPE_VALUES, USER_ROLES } from "@/lib/constants";
import { isValidSlug } from "@/lib/slug";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : ""));

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/[^\s]+$/i.test(v), "آدرس باید با http:// یا https:// شروع شود")
  .optional()
  .nullable()
  .transform((v) => (v ? v : null));

export const loginSchema = z.object({
  username: z.string().trim().min(2, "نام کاربری را وارد کنید").max(60),
  password: z.string().min(1, "رمز عبور را وارد کنید").max(200),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "رمز فعلی را وارد کنید").max(200),
    newPassword: z
      .string()
      .min(8, "رمز جدید باید حداقل ۸ کاراکتر باشد")
      .max(200)
      .refine((v) => /[A-Za-z]/.test(v) && /[0-9]/.test(v), "رمز جدید باید حرف و عدد داشته باشد"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: "تکرار رمز جدید مطابقت ندارد", path: ["confirmPassword"] });

export const leadSchema = z
  .object({
    name: z.string().trim().min(2, "نام و نام خانوادگی را وارد کنید").max(80),
    company: optionalText(120),
    email: z
      .string()
      .trim()
      .max(160)
      .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "ایمیل معتبر وارد کنید")
      .optional()
      .nullable()
      .transform((v) => (v ? v : "")),
    phone: z
      .string()
      .trim()
      .max(24)
      .refine((v) => v === "" || /^[0-9۰-۹+\-()\s]{7,24}$/.test(v), "شماره تماس معتبر وارد کنید")
      .optional()
      .nullable()
      .transform((v) => (v ? v : "")),
    subject: optionalText(160),
    message: z.string().trim().min(10, "توضیح درخواست باید حداقل ۱۰ کاراکتر باشد").max(3000),
    source: z.enum(["contact", "consultation", "project"]).default("contact"),
    budget: optionalText(60),
    serviceInterest: optionalText(120),
    website: z.string().max(200).optional().default(""), // honeypot
  })
  .refine((d) => d.email !== "" || d.phone !== "", {
    message: "برای پاسخ‌دهی، ایمیل یا شماره تماس را وارد کنید",
    path: ["email"],
  });

export const leadUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "reviewing", "qualified", "proposal_sent", "converted", "lost", "archived"]).optional(),
  priority: z.enum(["low", "normal", "high"]).optional(),
  ownerId: z.string().nullable().optional(),
  nextFollowUpAt: z.string().nullable().optional(),
});

export const leadNoteSchema = z.object({
  type: z.enum(["note", "call", "status", "followup"]).default("note"),
  content: z.string().trim().min(2, "متن یادداشت را وارد کنید").max(2000),
  outcome: optionalText(200),
});

export const customerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  company: optionalText(160),
  email: optionalText(160),
  phone: optionalText(40),
  industry: optionalText(120),
  status: z.enum(["active", "inactive"]).default("active"),
  notes: optionalText(2000),
});

const userBase = {
  name: z.string().trim().min(2, "نام را وارد کنید").max(120),
  email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "ایمیل معتبر وارد کنید")
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  role: z.enum(["ADMIN", "EDITOR", "VIEWER"]),
  active: z.boolean().optional().default(true),
};

export const userCreateSchema = z.object({
  ...userBase,
  username: z
    .string()
    .trim()
    .min(3, "نام کاربری حداقل ۳ کاراکتر است")
    .max(40)
    .regex(/^[a-zA-Z0-9_.-]+$/, "نام کاربری فقط حروف انگلیسی، عدد، نقطه، خط تیره و زیرخط"),
  password: z
    .string()
    .min(8, "رمز عبور حداقل ۸ کاراکتر باشد")
    .max(200)
    .refine((v) => /[A-Za-z]/.test(v) && /[0-9]/.test(v), "رمز عبور باید حرف و عدد داشته باشد"),
});

export const userUpdateSchema = z.object({
  ...userBase,
  password: z
    .string()
    .max(200)
    .optional()
    .nullable()
    .refine((v) => !v || (v.length >= 8 && /[A-Za-z]/.test(v) && /[0-9]/.test(v)), "رمز عبور باید حداقل ۸ کاراکتر و شامل حرف و عدد باشد"),
});

export const productImageInputSchema = z.object({
  mediaId: z.string().min(1),
  role: z.enum(IMAGE_ROLE_VALUES),
  title: optionalText(160),
  caption: optionalText(300),
  alt: optionalText(200),
  device: z.enum(["desktop", "mobile", "none"]).optional().nullable(),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const productSchema = z.object({
  title: z.string().trim().min(2, "عنوان را وارد کنید").max(160),
  slug: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .refine((v) => !v || isValidSlug(v), "نامک فقط می‌تواند شامل حروف، اعداد و خط تیره باشد"),
  type: z.enum(PRODUCT_TYPE_VALUES),
  origin: z.enum(PRODUCT_ORIGIN_VALUES),
  industryId: z.string().nullable().optional(),
  summary: z.string().trim().min(10, "خلاصه باید حداقل ۱۰ کاراکتر باشد").max(420),
  description: optionalText(12000),
  siteUrl: httpUrl,
  clientName: optionalText(140),
  year: z.coerce.number().int().min(1990).max(2100).optional().nullable(),
  featured: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  accent: z
    .string()
    .trim()
    .max(20)
    .optional()
    .nullable()
    .refine((v) => !v || /^#[0-9a-fA-F]{3,8}$/.test(v), "رنگ باید کد هگز باشد"),
  content: z.record(z.string(), z.unknown()).optional().default({}),
  seoTitle: optionalText(180),
  seoDescription: optionalText(320),
  images: z.array(productImageInputSchema).max(80).optional(),
});

export const productStatusSchema = z.object({
  status: z.enum(["draft", "archived"]),
});

export const productReorderSchema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, "فهرست نمونه‌کارها خالی است.")
    .max(500, "تعداد نمونه‌کارها بیش از حد مجاز است.")
    .refine((ids) => new Set(ids).size === ids.length, "شناسه نمونه‌کارها تکراری است."),
});

export const serviceSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(100).optional().nullable(),
  tagline: z.string().trim().min(2, "شعار خدمت را وارد کنید").max(220),
  summary: z.string().trim().min(10, "خلاصه باید حداقل ۱۰ کاراکتر باشد").max(500),
  problem: optionalText(4000),
  solution: optionalText(4000),
  features: z.array(z.string().trim().max(300)).max(30).optional().default([]),
  deliverables: z.array(z.string().trim().max(300)).max(30).optional().default([]),
  process: z.array(z.object({ title: z.string().trim().min(1).max(160), description: z.string().trim().max(800) })).max(12).optional().default([]),
  icon: optionalText(60),
  coverId: z.string().nullable().optional(),
  category: optionalText(80),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  published: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
  seoTitle: optionalText(180),
  seoDescription: optionalText(320),
});

export const industrySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(100).optional().nullable(),
  description: z.string().trim().min(10).max(600),
  intro: optionalText(3000),
  challenges: z.array(z.string().trim().max(300)).max(20).optional().default([]),
  solutions: z.array(z.string().trim().max(300)).max(20).optional().default([]),
  imageId: z.string().nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  published: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
});

export const blockSchema = z.object({
  id: z.string().min(1).max(60),
  type: z.enum(["hero", "rich_text", "image", "gallery", "video", "feature_grid", "service_grid", "project_grid", "cta", "faq", "stats"]),
  data: z.record(z.string(), z.unknown()).default({}),
});

export const pageSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(100).optional().nullable(),
  excerpt: optionalText(500),
  blocks: z.array(blockSchema).max(40).optional().default([]),
  status: z.enum(["draft", "published"]).default("published"),
  seoTitle: optionalText(180),
  seoDescription: optionalText(320),
});

export const postSchema = z.object({
  title: z.string().trim().min(2).max(180),
  slug: z.string().trim().max(100).optional().nullable(),
  excerpt: z.string().trim().min(10).max(500),
  content: z.string().trim().min(30, "متن مقاله باید حداقل ۳۰ کاراکتر باشد").max(40000),
  category: z.string().trim().min(2).max(80).default("مقالات"),
  tags: z.array(z.string().trim().max(60)).max(15).optional().default([]),
  authorName: optionalText(120),
  coverId: z.string().nullable().optional(),
  status: z.enum(["draft", "published"]).default("draft"),
  readingMinutes: z.coerce.number().int().min(1).max(120).optional().default(4),
  seoTitle: optionalText(180),
  seoDescription: optionalText(320),
});

export const faqSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(10).max(3000),
  category: z.string().trim().min(2).max(80).default("عمومی"),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  published: z.boolean().optional().default(true),
});

export const mediaPatchSchema = z.object({
  alt: optionalText(240),
  title: optionalText(160),
});

export const settingsSchema = z.record(z.string(), z.unknown());

export const PUBLIC_ROLES = USER_ROLES.map((r) => r.value);
