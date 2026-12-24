# مدل داده (DATA_MODEL)

فایل مرجع: `prisma/schema.prisma` (SQLite؛ همه فیلدهای JSON به‌صورت `String` ذخیره می‌شوند تا انتقال به PostgreSQL ساده باشد).

## جدول‌ها

| مدل | نقش | نکته‌های کلیدی |
| --- | --- | --- |
| `User` | کاربران پنل | `role`: ADMIN / EDITOR / VIEWER؛ `isDemo`، `mustChangePassword`، `active`، `passwordHash` (bcrypt) |
| `Session` | نشست‌ها | فقط `tokenHash` ذخیره می‌شود؛ `expiresAt`؛ ایندکس روی کاربر و انقضا |
| `MediaAsset` | فایل‌های رسانه | `storageProvider` (local)، `storageKey` یکتا، `mimeType`، `size`، `width/height`، `hash` (تشخیص تکراری)، `visibility` (public/private)، `alt`، `title` |
| `Industry` | صنایع | `challenges`/`solutions` آرایه JSON؛ `imageId` به رسانه |
| `Product` | نمونه‌کارها | `type` (۱۰ نوع)، `origin` (client/concept/internal_demo)، `status` (draft/published/archived)، `content` JSON اختصاصی نوع، `featured`، `sortOrder`، `accent`، `seoTitle/Description`، `publishedAt` |
| `ProductImage` | تصاویر هر محصول | `role` (cover، responsive_composition، desktop_preview، mobile_preview، page_screenshot، ui_detail، catalog_cover، catalog_page، business_card_preview، qr_preview، product_gallery، attachment)، `alt`، `caption`، `title`، `device`، `sortOrder`؛ حذف محصول تصاویر را Cascade می‌کند و حذف رسانه در صورت استفاده ممنوع است (`Restrict`) |
| `Service` | خدمات | `features`/`deliverables`/`process` JSON؛ `coverId`؛ `published`، `featured` |
| `Page` | صفحه‌های محتوایی | `slug` (about، privacy، terms و صفحه‌های جدید `/p/[slug]`)، `blocks` JSON (بلوک‌های محتوایی) |
| `Post` | مقاله‌های وبلاگ | `status` draft/published، `tags` JSON، `coverId`، `readingMinutes`، `publishedAt` |
| `Faq` | پرسش‌های متداول | `category`، `sortOrder`، `published` |
| `Lead` | سرنخ‌ها | `source` (contact/consultation/project)، `status` (new، contacted، reviewing، qualified، proposal_sent، converted، lost، archived)، `priority`، `ownerId`، `nextFollowUpAt` |
| `LeadNote` | یادداشت‌ها و پیگیری سرنخ | `type` (note/call/status/followup)، `content`، `outcome` |
| `Customer` | مشتریان | با تبدیل سرنخ ساخته یا به مشتری موجود (بر اساس ایمیل/تلفن) متصل می‌شود |
| `ActivityLog` | گزارش فعالیت | `action`، `entityType`، `entityId`، `summary`، `meta` JSON |
| `SiteSetting` | تنظیمات سایت | جفت `key`/`value` (JSON)؛ خواندن با `getSettings()` و ادغام با مقادیر پیش‌فرض |

## روابط مهم

- `Product 1—n ProductImage n—1 MediaAsset` (حذف رسانه استفاده‌شده مسدود است).
- `Lead 1—n LeadNote`؛ `Lead.ownerId → User`؛ `User 1—n Session`.
- `Service.coverId`, `Post.coverId`, `Industry.imageId` → `MediaAsset` (با حذف رسانه، مقدار به NULL برمی‌گردد).

## وضعیت‌ها و مقادیر مجاز

- نوع محصول: `website`, `ecommerce`, `web_application`, `dashboard`, `digital_catalog`, `digital_business_card`, `telegram_bot`, `automation`, `ai_solution`, `other`.
- منشأ: `client` (پروژه واقعی مشتری)، `concept` (پروژه مفهومی)، `internal_demo` (نمونه داخلی). در رابط کاربری منشأ مفهومی هرگز به‌عنوان مشتری واقعی نمایش داده نمی‌شود.
- وضعیت محصول: `draft` (فقط پنل)، `published` (سایت عمومی)، `archived` (بایگانی، خارج از سایت).

## داده‌های نمایشی (خلاصه)

پس از اجرای seed: ۱۸ محصول (۱۲ وب‌سایت مفهومی، ۲ کاتالوگ با PDF، ۲ کارت ویزیت، ۲ داشبورد)، ۱۰ خدمت، ۱۲ صنعت، ۸ مقاله، ۱۲ پرسش، ۸ سرنخ (شامل ۵ درخواست مشاوره)، مشتریان، کاربران نمایشی، لاگ فعالیت اولیه و ۱۴۸ رسانه در `storage/` و `seed/assets/`. جزئیات در `DEMO_GUIDE.md`.
