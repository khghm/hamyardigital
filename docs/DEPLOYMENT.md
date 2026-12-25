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

`npm run start` همان `next start` است و پورت را از متغیر `PORT` (پیش‌فرض ۳۰۰۰) می‌خواند و روی `0.0.0.0` گوش می‌دهد. در Railway پورت به‌صورت خودکار تنظیم می‌شود. در سرور دستی، پشت پروکسی معکوس (Nginx/Caddy/Cloudflare) روی دامنه با HTTPS اجرا می‌شود.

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
3. ورود با حساب نمایشی را روی محیط Production آزمایش کنید تا رد شود (۴۰۱ چون این حساب‌ها در Production ساخته نمی‌شوند).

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

## استقرار روی Railway (پلن رایگان — بدون کارت بانکی)

فایل‌های `Dockerfile`، `docker-entrypoint.sh`، `.dockerignore` و `.railwayignore` در ریشهٔ مخزن آماده‌اند. پلن Free Railway شامل ۱ پروژه، ۱ سرویس وب تا ۱ vCPU و ۰٫۵ GB رم، ۱ Volume تا ۰٫۵ GB و ۵ دلار اعتبار مصرفی ماهانه است؛ سرویس‌ها بعد از ۵ تا ۱۰ دقیقه بی‌کاری می‌خوابند و با درخواست بعدی بیدار می‌شوند.

1. در Railway پروژه بسازید و سرویس را به مخزن `khghm/hamyardigital` (شاخهٔ `main`) وصل کنید؛ Railway با دیدن `Dockerfile` همان را build می‌کند.
2. یک Volume با مسیر اتصال `/var/data` بسازید.
3. متغیرهای محیطی سرویس را تنظیم کنید: `NODE_ENV=production`، `DATABASE_URL=file:/var/data/hamyar.db`، `STORAGE_DIR=/var/data/storage`، `APP_URL=https://hamyar.up.railway.app`، `AUTH_SECRET` (رشتهٔ تصادفی ۶۴ کاراکتری)، `ENABLE_DEMO_ADMIN=false`، `RATE_LIMIT_FACTOR=1`.
4. برای ساخت ADMIN واقعی در اولین بوت، `ADMIN_PASSWORD` را موقتاً تنظیم کنید (یا بگذارید اسکریپت رمز تصادفی بسازد و آن را یک بار در لاگ استقرار بخوانید) و بعد از اولین استقرار موفق، متغیر `ADMIN_PASSWORD` را حذف کنید.
5. دامنهٔ عمومی سرویس را با `railway domain` بسازید (یا در داشبورد) و `APP_URL` را با آن هم‌خوان کنید. برای تغییر نام دامنهٔ رایگان Railway به یک برچسب کوتاه، از `railway domain update <نام-قدیم>.up.railway.app --domain <نام-جدید>` (یا جهش `serviceDomainUpdate` در API) استفاده کنید؛ آدرس قبلی بعد از تغییر کار نمی‌کند.

### استقرار فعلی همیار

| مورد | مقدار |
| --- | --- |
| آدرس عمومی سایت | `https://hamyar.up.railway.app` |
| پروژه / سرویس | `hamyar` / `hamyar` (محیط `production`) |
| مخزن | `khghm/hamyardigital` — شاخهٔ `main` |
| دامنهٔ Railway | `hamyar.up.railway.app` (دامنهٔ تولیدشده توسط Railway که نامش کوتاه شده است) |
| Volume | `hamyar-volume` روی `/var/data` |
| `APP_URL` | `https://hamyar.up.railway.app` |
| `DATABASE_URL` | `file:/var/data/hamyar.db` |
| `STORAGE_DIR` | `/var/data/storage` |
| `ENABLE_DEMO_ADMIN` | `false` |

- استقرار خودکار از GitHub غیرفعال است؛ پس از هر push به `main` باید از داشبورد Railway گزینهٔ «Deploy Latest Commit» را بزنید یا با API جهش `serviceInstanceDeployV2` را با `commitSha` جدید صدا بزنید (`serviceInstanceRedeploy` فقط همان commit قبلی را دوباره اجرا می‌کند).
- پس از تغییر `APP_URL` یا هر متغیر دیگر، استقرار جدید انجام می‌شود و مقادیر `canonical`، `og:url`، `robots.txt` و `sitemap.xml` با دامنهٔ جدید هم‌خوان می‌شوند.
- آدرس قدیمی `hamyar-production-d59330bf.up.railway.app` پس از تغییر نام دامنه دیگر پاسخ نمی‌دهد و باید لینک‌ها به `https://hamyar.up.railway.app` به‌روز شوند.

`docker-entrypoint.sh` در اولین بوت (یا وقتی `prisma/schema.prisma` عوض شود) `prisma db push`، seed و `scripts/create-admin.ts` را اجرا می‌کند؛ در بوت‌های بعدی فقط admin را تضمین و سرور را شروع می‌کند تا بیدارشدن از خواب سریع باشد. برای اجرای اجباری دوبارهٔ این مراحل، `FORCE_BOOTSTRAP=1` را تنظیم کنید.

> در پلن Free سرویس باید در حالت Serverless (App Sleeping) باشد. اگر اعتبار ماهانه تمام شود سرویس تا دورهٔ بعد متوقف می‌شود ولی داده‌های Volume حفظ می‌شوند.

## روش‌های جایگزین میزبانی

- **کاملاً مدیریت‌شده**: مناسب برای این پروژه VPS کوچک است؛ چون SQLite و دیسک محلی دارد. پلتفرم‌های بدون دیسک پایدار (بدون volume) مناسب نیستند مگر با PostgreSQL و ذخیره‌سازی شیئی.
- **Docker** (اختیاری): ایمیج Node 22، پورت 3300، volume برای `prisma/*.db` و `storage/`.

## سلامت و پایش

- `GET /api/health` کد ۲۰۰ برمی‌گرداند؛ آن را به healthcheck سرویس وصل کنید.
- لاگ سرور را برای هشدار `[security] ENABLE_DEMO_ADMIN` و خطاهای ۵۰۰ بررسی کنید.
- گزارش فعالیت پنل (`/admin/activity`) برای رصد تغییرات محتوا مناسب است.
