# گزارش کارایی (PERFORMANCE_REPORT)

تاریخ اندازه‌گیری: ۲۴ دسامبر ۲۰۲۶ — خروجی `npm run build` (Next.js 15.5.31) و بررسی کد مسیرهای کش و تصاویر.
اعداد این گزارش از خروجی واقعی build و کد گرفته شده‌اند؛ **Lighthouse یا اندازه‌گیری میدانی (RUM) اجرا نشده است** و در بخش محدودیت‌ها آمده.

## ۱. خروجی build

- `✓ Compiled successfully in 21.9s`
- `✓ Generating static pages (18/18)` — ۱۸ صفحهٔ استاتیک (robots، sitemap، ۴۰۴ و صفحات کوچک) در زمان build ساخته می‌شوند؛ همهٔ صفحات محتوایی و مدیریت با `force-dynamic` درخواستی رندر می‌شوند تا محتوای تازه از پایگاه داده خوانده شود.
- حجم پوشهٔ `.next` پس از build: حدود **۲۵۷ مگابایت** (شامل cache و source mapهای سمت سرور).
- `poweredByHeader: false` (هدر `X-Powered-By` حذف است).

### جدول مسیرهای عمومی (اندازهٔ JS مرورگر)

| مسیر | Route size | First Load JS |
| --- | --- | --- |
| `/` | 1.94 kB | 108 kB |
| `/about` | 1.6 kB | 108 kB |
| `/services` | 1.94 kB | 108 kB |
| `/services/[slug]` | 1.6 kB | 108 kB |
| `/industries` | 1.94 kB | 108 kB |
| `/process` | 1.94 kB | 108 kB |
| `/portfolio` | 1.94 kB | 108 kB |
| `/portfolio/[slug]` | 5.13 kB | 111 kB |
| `/contact` | 128 B | 112 kB |
| `/consultation` | 128 B | 112 kB |
| `/faq` | 1.6 kB | 108 kB |
| `/blog` | 1.94 kB | 108 kB |
| `/blog/[slug]` | 1.6 kB | 108 kB |
| `/p/[slug]` | 1.6 kB | 108 kB |
| `/privacy` / `/terms` | 1.6 kB | 108 kB |
| `sitemap.xml` / `robots.txt` | 223 B | 103 kB |

- **First Load JS مشترک: ۱۰۳ kB** — شامل `chunks/4bd1b696` (54.2 kB، هستهٔ React/Next)، `chunks/1255` (46.6 kB) و ۲ kB بقیه.
- **Middleware: 34.1 kB** (بررسی نشست برای مسیرهای `/admin` و هدرهای امنیتی).
- سنگین‌ترین بخش عمومی، صفحهٔ جزئیات پروژه با ۱۱۱ kB است (گالری، لایت‌باکس و فرم‌های تعاملی).

### مسیرهای مدیریت

| مسیر | Route size | First Load JS |
| --- | --- | --- |
| `/admin` | 1.57 kB | 108 kB |
| `/admin/login` | 4.21 kB | 110 kB |
| `/admin/portfolio` | 8.42 kB | 119 kB |
| `/admin/portfolio/[id]` و `/new` | 138 B | 130 kB |
| `/admin/media` | 12.2 kB | 115 kB |
| `/admin/leads/[id]` | 5.53 kB | 115 kB |
| `/admin/pages/[id]` و `/new` | 190 B | 121 kB |
| `/admin/settings` | 6.21 kB | 113 kB |

- API routes همگی ۲۲۳ بایت (سمت سرور، بدون JS مرورگر؛ ستون First Load JS برای آن‌ها مربوط به shared chunk است).
- فرم محصول (`ProductForm`) بزرگ‌ترین کامپوننت کلاینت است و فقط در مسیرهای ساخت/ویرایش محصول بار می‌شود؛ در صفحات عمومی هیچ‌کدام از کدهای پنل بارگذاری نمی‌شود (مسیرهای `/admin/*` جدا هستند).

## ۲. کش و تحویل فایل‌های رسانه

منبع: `src/app/api/media/[id]/file/route.ts`

| حالت | هدر `Cache-Control` | توضیح |
| --- | --- | --- |
| فایل عمومی، خام | `public, max-age=0, must-revalidate` | مرورگر همیشه با ETag اعتبارسنجی می‌کند تا فایل جایگزین‌شده کهنه سرو نشود |
| فایل عمومی، با `?v=` (پس از جایگزینی در پنل) | `public, max-age=31536000, immutable` | نسخه‌دار؛ کش یک‌ساله |
| فایل خصوصی (PDF سرنخ/مشتری) | `private, no-store` | فقط برای کاربر واردشده و بدون کش |

- **ETag** برابر هش محتوای فایل است؛ درخواست با `If-None-Match` پاسخ **304** می‌گیرد (در E2E `media.spec.ts` بررسی می‌شود: ETag بعد از جایگزینی عوض می‌شود).
- هدرهای امنیتی فایل: `X-Content-Type-Options: nosniff` و `Cross-Origin-Resource-Policy: same-origin`.
- تصاویر آپلودی به **WebP** تبدیل می‌شوند (sharp؛ حداکثر ۲۴۰۰×۲۴۰۰ با `fit: inside` و `withoutEnlargement`، کیفیت ۸۴) و نسخهٔ اصلی نگه داشته نمی‌شود، پس حجم تحویلی کمتر از PNG/JPEG اصلی است. فونت‌ها با `next/font/google` (Vazirmatn و Noto Naskh Arabic) در زمان build دانلود، زیرمجموعه‌سازی و خودمیزبان می‌شوند (بدون درخواست به Google Fonts در زمان اجرا).

## ۳. کارهای سبک‌سازی انجام‌شده

- تصاویر فهرست‌ها و پنل از `MediaImage`: پیش‌فرض `loading="lazy"`، `decoding="async"`، `fetchPriority="auto"`؛ تصاویر LCP (صفحهٔ اصلی، جزئیات پروژه، مقاله) با `priority` یعنی `loading="eager"` و `fetchPriority="high"`.
- انیمیشن‌های Reveal فقط روی `transform`/`opacity` کار می‌کنند و با `prefers-reduced-motion` خاموش می‌شوند؛ محتوا پیش از اسکریپت هم قابل مشاهده است.
- پاسخ‌های API پنل `Cache-Control: no-store` دارند (`src/lib/http.ts`).
- هدرهای امنیتی/کش در `next.config.ts`: CSP، `nosniff`، `X-Frame-Options: DENY`، `Referrer-Policy`، `Permissions-Policy`، `COOP: same-origin` و در production `Strict-Transport-Security: max-age=31536000; includeSubDomains`. برای `/_next/static/*` هدر immutable پیش‌فرض Next.js اعمال می‌شود (هدر سفارشی جداگانه‌ای تعریف نشده).

## ۴. محدودیت‌ها و پیشنهادها

- **Lighthouse / Core Web Vitals** اندازه‌گیری نشده است؛ برای عدد LCP/CLS/INP روی محیط واقعی باید پس از استقرار اجرا شود.
- همهٔ صفحات عمومی `force-dynamic` هستند (خواندن مستقیم از SQLite در هر درخواست). برای ترافیک بالا: کش صفحه با `unstable_cache`/`revalidateTag` یا ISR و مهاجرت به PostgreSQL.
- SQLite برای یک استودیو کافی است ولی نوشتن هم‌زمان را سریال می‌کند؛ گلوگاه احتمالی در بار بالا.
- فایل‌های رسانه از دیسک محلی خوانده و در حافظه بافر می‌شوند؛ برای فایل‌های بزرگ‌تر بهتر است `ReadableStream` یا storage خارجی (S3/آبجکت) استفاده شود.
- `npm audit` شش آسیب‌پذیری غیرمستقیم در ابزار build دارد (PostCSS داخل Next و `@prisma/config`) که رفع آن‌ها نیازمند ارتقای major به Next 16 و Prisma 7 است؛ جزئیات در `FINAL_DELIVERY_REPORT.md`.
