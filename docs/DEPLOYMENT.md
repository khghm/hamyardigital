# استقرار (DEPLOYMENT)

## ساخت و اجرا

```bash
npm ci
cp .env.example .env      # مقادیر واقعی را وارد کنید
npx prisma generate
npx prisma db push        # ساخت پایگاه‌داده (SQLite فایل)
npm run build
NODE_ENV=production npm run start     # http://127.0.0.1:3300
```

`npm run start` همان `next start` است و پورت را از متغیر `PORT` (پیش‌فرض ۳۰۰۰) می‌خواند و روی `0.0.0.0` گوش می‌دهد. در Render پورت به‌صورت خودکار تنظیم می‌شود. در سرور دستی، پشت پروکسی معکوس (Nginx/Caddy/Cloudflare) روی دامنه با HTTPS اجرا می‌شود.

## متغیرهای محیطی Production

| متغیر | مقدار در Production |
| --- | --- |
| `NODE_ENV` | `production` (خودبه‌خود با `next start`؟ خیر؛ صریح تنظیم کنید) |
| `AUTH_SECRET` | رشته تصادفی حداقل ۳۲ بایتی (`openssl rand -hex 32`) |
| `APP_URL` | دامنه واقعی با https |
| `DATABASE_URL` | `file:./prod.db` یا مسیر مطلق پایگاه‌داده |
| `STORAGE_DIR` | مسیر پایدار پشتیبان‌گیری‌شده، بیرون از پوشه build |
| `ENABLE_DEMO_ADMIN` | `false` |
| `MAX_UPLOAD_MB` / `MAX_PDF_MB` | مطابق نیاز |

## حساب‌های نمایشی در Production

حساب‌های `admin`، `editor` و `viewer` نمایشی هستند و در Production درگاه ورود آن‌ها را همیشه رد می‌کند. پس از استقرار:

1. با ابزار پایگاه‌داده یا اسکریپت امن یک کاربر ADMIN واقعی با `isDemo = false` و رمز قوی بسازید (هش bcrypt).
2. کاربر نمایشی `admin` را `active=false` کنید (لایه دوم امنیت).
3. ورود با حساب نمایشی را روی محیط Production آزمایش کنید تا ۴۰۳ بگیرید.

## پشت پروکسی معکوس

- `X-Forwarded-For` را پروکسی تنظیم کند (محدودیت نرخ و لاگ از آن استفاده می‌کنند).
- مقدار `X-Forwarded-Host`/`Host` با دامنه یکی باشد تا بررسی CSRF (هم‌میزبانی Origin) درست کار کند.
- از HTTPS روی دامنه استفاده کنید؛ کوکی نشست در Production `Secure` است.

## ذخیره‌سازی رسانه در Production

پوشه `STORAGE_DIR` باید روی دیسک پایدار (volume) با دسترسی نوشتن باشد و در پشتیبان‌گیری لحاظ شود. برای چند نمونه سرور یا ذخیره‌سازی ابری، پیاده‌سازی S3 را جایگزین کنید (`src/lib/storage.ts`).

## به‌روزرسانی نسخه

```bash
npm ci
npx prisma db push        # یا migrate در صورت استفاده از migration
npm run build
# ری‌استارت فرایند (pm2/systemd/systemd-run/سرویس کانتینر)
```

پیش از هر به‌روزرسانی پشتیبان بگیرید (`BACKUP_RESTORE.md`).

## روش‌های جایگزین میزبانی

- **کاملاً مدیریت‌شده**: مناسب برای این پروژه VPS کوچک است؛ چون SQLite و دیسک محلی دارد. پلتفرم‌های بدون دیسک پایدار (بدون volume) مناسب نیستند مگر با PostgreSQL و ذخیره‌سازی شیئی.
- **Docker** (اختیاری): ایمیج Node 22، پورت 3300، volume برای `prisma/*.db` و `storage/`.

## استقرار روی Render (گزینهٔ A — دیسک پایدار)

فایل `render.yaml` در ریشهٔ مخزن یک Blueprint آماده است:

1. در Render: **New → Blueprint** و مخزن `khghm/hamyardigital` را انتخاب کنید.
2. سرویس `hamyar` با دیسک پایدار `hamyar-data` (۱ GB روی `/var/data`) ساخته می‌شود.
3. متغیرهای محیطی به‌صورت خودکار تنظیم می‌شوند (`AUTH_SECRET` تولید می‌شود). `APP_URL` را پس از ساخت به دامنهٔ واقعی تغییر دهید.
4. `preDeployCommand` اسکیمای SQLite را روی `/var/data/hamyar.db` اعمال می‌کند.
5. پس از استقرار، یک کاربر ADMIN واقعی (`isDemo = false`) بسازید و حساب نمایشی `admin` را غیرفعال کنید (بخش «حساب‌های نمایشی در Production»).
6. برای دامنهٔ سفارشی، در Render دامنه را اضافه کنید و `APP_URL` را به‌روزرسانی کنید.

> Render Plan باید حداقل **Starter** باشد چون دیسک پایدار در لایهٔ رایگان پشتیبانی نمی‌شود.

## سلامت و پایش

- `GET /api/health` کد ۲۰۰ برمی‌گرداند؛ آن را به healthcheck سرویس وصل کنید.
- لاگ سرور را برای هشدار `[security] ENABLE_DEMO_ADMIN` و خطاهای ۵۰۰ بررسی کنید.
- گزارش فعالیت پنل (`/admin/activity`) برای رصد تغییرات محتوا مناسب است.
