# راه‌اندازی (SETUP)

این راهنما نصب و اجرای محلی «استودیوی توسعه کسب‌وکار همیار» را توضیح می‌دهد.

## پیش‌نیازها

- Node.js 20 یا بالاتر (توسعه با Node 22/24 انجام شده) و npm
- پورت آزاد **3300** (پورت پیش‌فرض پروژه؛ در ویندوز بازه ۳۰۰۰ تا ۳۲۰۵ توسط سیستم رزرو شده است)
- هیچ سرور پایگاه‌داده یا سرویس جانبی لازم نیست. پایگاه‌داده SQLite و رسانه‌ها روی دیسک هستند.

## نصب گام‌به‌گام

```bash
npm install
cp .env.example .env      # در ویندوز: copy .env.example .env
```

مقادیر `.env` را بررسی کنید (`.env` پیش‌فرض برای اجرای محلی آماده است):

| متغیر | توضیح | پیش‌فرض |
| --- | --- | --- |
| `DATABASE_URL` | مسیر فایل SQLite نسبت به پوشه `prisma/` | `file:./dev.db` |
| `AUTH_SECRET` | رشته تصادفی ۳۲ بایتی برای امضای توکن نشست؛ در محیط واقعی حتماً عوض شود | — |
| `APP_URL` | نشانی عمومی سایت برای canonical و Open Graph | `http://127.0.0.1:3300` |
| `STORAGE_DIR` | پوشه ذخیره فایل‌های رسانه (بیرون از `public/`) | `./storage` |
| `MAX_UPLOAD_MB` / `MAX_PDF_MB` | سقف حجم تصویر / PDF | `8` / `20` |
| `ENABLE_DEMO_ADMIN` | اگر `true` باشد ورود حساب نمایشی در Production هم بررسی می‌شود (پیش‌فرض `false`) | `false` |
| `RATE_LIMIT_FACTOR` | ضریب محدودیت نرخ (پیش‌فرض `1`؛ فقط تست‌ها `50` می‌گذارند) | `1` |

سپس پایگاه‌داده و داده‌های نمایشی را بسازید:

```bash
npm run setup        # prisma generate + db push + seed
```

## اجرا

```bash
npm run dev          # http://127.0.0.1:3300
```

- سایت عمومی: `http://127.0.0.1:3300/`
- پنل مدیریت: `http://127.0.0.1:3300/admin`
- ورود نمایشی (فقط در حالت توسعه): `admin / admin123` ، `editor / editor123` ، `viewer / viewer123`
- بررسی سلامت: `GET /api/health`

## بررسی‌های سریع

```bash
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm test             # تست‌های واحد و یکپارچگی (Vitest)
npm run test:e2e     # تست‌های سرتاسری (Playwright) — سرور dev باید بالا باشد
```

## نکته‌های پورت و ویندوز

- `npm run dev` و `npm run start` هر دو پورت 3300 را با `-H 127.0.0.1` اجرا می‌کنند.
- اگر 3300 اشغال باشد: `netstat -ano | findstr 127.0.0.1:3300` و سپس `taskkill /PID <pid> /T /F`.
- فونت‌ها با `next/font` از Google Fonts بارگیری و در زمان build محلی میزبانی می‌شوند (Vazirmatn و Noto Naskh Arabic).

## ساختار پوشه‌ها

```
prisma/            schema.prisma، seed.ts و داده‌های seed
seed/assets/       ۱۴۶ تصویر و ۲ PDF نمونه (تولیدشده با scripts/generate-assets.ts)
scripts/           تولید دارایی‌ها، Visual QA، prewarm تست‌ها
src/app/(public)/  صفحه‌های عمومی (RTL، موبایل‌اول)
src/app/admin/     ورود و پنل مدیریت
src/app/api/       مسیرهای API (عمومی، رسانه، مدیریت، احراز هویت)
src/components/    کامپوننت‌های عمومی، مدیریت و UI
src/lib/           منطق مشترک (داده، محصول، رسانه، RBAC، نشست، اعتبارسنجی)
storage/           فایل‌های بارگذاری‌شده (در git نیست)
tests/             واحد، یکپارچگی و E2E
docs/              مستندات، گزارش‌ها و خروجی Visual QA
```
