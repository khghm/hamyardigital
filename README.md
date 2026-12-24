# استودیوی توسعه کسب‌وکار همیار — HAMYAR DIGITAL ATELIER

وب‌سایت عمومی فارسی و راست‌به‌چپ به‌همراه پنل مدیریت محتوا برای معرفی و فروش محصولات دیجیتال یک استودیوی طراحی: وب‌سایت، فروشگاه، داشبورد، کاتالوگ دیجیتال، کارت ویزیت دیجیتال و بیشتر.

- **سایت عمومی**: صفحه اصلی، درباره ما، خدمات (فهرست و جزئیات)، صنایع، فرایند، نمونه‌کارها (فهرست با فیلتر و صفحه جزئیات موردی با گالری)، تماس، درخواست مشاوره، پرسش‌های متداول، وبلاگ، صفحه‌های محتوایی (`/p/<slug>`)، حریم خصوصی، قوانین، ۴۰۴ و خطا.
- **پنل مدیریت**: داشبورد، موتور نمونه‌کار با ۱۰ نوع محصول و فرم اختصاصی هر نوع، کتابخانه رسانه با بارگذاری از دیسک، مدیریت خدمات/صنایع/صفحه‌ها/وبلاگ/پرسش‌ها/سرنخ‌ها/مشتریان/کاربران/تنظیمات و گزارش فعالیت.
- **طراحی**: فارسی RTL، موبایل‌اول (۳۶۰ تا ۱۹۲۰ پیکسل)، زبان بصری ادیتوریال با کاغذ کرم، مرکب گرم و یک نارنجی آجری تأکیدی؛ تصاویر واقعی از رابط‌های همین پروژه.

## شروع سریع

```bash
npm install
cp .env.example .env
npm run setup        # prisma generate + db push + seed
npm run dev          # http://127.0.0.1:3300
```

- سایت: `http://127.0.0.1:3300/`
- پنل: `http://127.0.0.1:3300/admin` — حساب نمایشی (فقط توسعه): `admin / admin123` ، `editor / editor123` ، `viewer / viewer123`
- حساب‌های نمایشی در Production همیشه رد می‌شوند.

## دستورها

| دستور | کار |
| --- | --- |
| `npm run dev` | سرور توسعه روی پورت 3300 |
| `npm run build` / `npm run start` | ساخت و اجرای نسخه Production روی پورت 3300 |
| `npm run setup` | generate + db push + seed |
| `npm run db:seed` / `npm run db:reset-demo` | داده‌های نمایشی (تکرارپذیر) / بازنشانی فقط در توسعه |
| `npm run typecheck` / `npm run lint` | بررسی تایپ و ESLint |
| `npm test` | تست‌های واحد و یکپارچگی (Vitest) |
| `npm run e2e:prewarm` | گرم کردن مسیرها در dev پیش از E2E |
| `npm run test:e2e` | تست‌های سرتاسری (Playwright) |
| `npm run visual:qa` | ثبت تصویر ۱۸ صفحه در ۸ اندازه در `docs/visual-qa/` |
| `npm run assets:generate` | بازتولید تصاویر و PDFهای seed از رابط‌های واقعی |

## فناوری‌ها

Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 · Prisma 6 + SQLite · zod 4 · sharp · bcryptjs · lucide-react · qrcode · Vitest · Playwright.

## ساختار

```
prisma/     schema، seed، داده‌های نمایشی
seed/       تصاویر و PDFهای نمونه
src/app/    صفحه‌های عمومی (public)، پنل (admin)، API
src/lib/    منطق دامنه: محصول، رسانه، احراز هویت، RBAC، اعتبارسنجی
tests/      unit، integration، e2e
docs/       مستندات، گزارش‌ها و خروجی Visual QA
scripts/    تولید دارایی، Visual QA، audit دسترس‌پذیری، prewarm
storage/    فایل‌های بارگذاری‌شده (خارج از public)
```

## مستندات

- [راه‌اندازی](docs/SETUP.md) · [توسعه](docs/DEVELOPMENT.md) · [استقرار](docs/DEPLOYMENT.md) · [معماری](docs/ARCHITECTURE.md) · [مدل داده](docs/DATA_MODEL.md)
- [جهت‌گیری هنری](docs/ART_DIRECTION.md) · [سیستم طراحی](docs/DESIGN_SYSTEM.md) · [راهنمای پنل](docs/ADMIN_GUIDE.md) · [داده‌های نمایشی](docs/DEMO_GUIDE.md)
- [راهنمای ساخت نمونه‌کار](docs/PORTFOLIO_AUTHORING_GUIDE.md) · [راهنمای رسانه](docs/MEDIA_GUIDE.md) · [پشتیبان‌گیری و بازیابی](docs/BACKUP_RESTORE.md) · [رفع اشکال](docs/TROUBLESHOOTING.md)
- گزارش‌ها: [امنیت](docs/SECURITY_REPORT.md) · [کارایی](docs/PERFORMANCE_REPORT.md) · [دسترس‌پذیری](docs/ACCESSIBILITY_REPORT.md) · [Visual QA](docs/VISUAL_QA_REPORT.md) · [تست‌ها](docs/TEST_REPORT.md) · [تحویل نهایی](docs/FINAL_DELIVERY_REPORT.md)
- خروجی Visual QA: [`docs/visual-qa/`](docs/visual-qa/) (تصاویر ۸ اندازه + `report.json`)

## نکته‌های مهم

- پورت پیش‌فرض **3300** است چون در ویندوز بازه ۳۰۰۰ تا ۳۲۰۵ رزرو شده است. اگر پورت را عوض کردید، `APP_URL` در `.env` را هم تغییر دهید.
- پایگاه‌داده SQLite برای اجرای محلی بدون سرویس است؛ برای Production چندکاربره PostgreSQL توصیه می‌شود (فیلدها قابل انتقال‌اند).
- CSP در `script-src` مقدار `'unsafe-inline'` دارد (به‌خاطر اسکریپت کوچک bootstrap حالت نمایش). این بده‌بستان آگاهانه است و در `SECURITY_REPORT.md` توضیح داده شده.
- ارسال ایمیل/پیامک برای سرنخ‌ها پیاده نشده است.
