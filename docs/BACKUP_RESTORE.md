# پشتیبان‌گیری و بازیابی (BACKUP_RESTORE)

## چه چیزهایی باید پشتیبان گرفته شود؟

| داده | محل | توضیح |
| --- | --- | --- |
| پایگاه‌داده | فایل `prisma/dev.db` (یا مسیر `DATABASE_URL`) | همه رکوردها: محتوا، کاربران، نشست‌ها، لاگ‌ها |
| رسانه‌ها | پوشه `STORAGE_DIR` (پیش‌فرض `storage/`) | فایل‌های بارگذاری‌شده تصویر و PDF |
| فایل محیطی | `.env` | `AUTH_SECRET`، `APP_URL`، مسیرها |
| دارایی‌های seed (اختیاری) | `seed/assets/` | برای بازسازی داده‌های نمایشی |

## پشتیبان‌گیری

۱. در حالت امن، برنامه را متوقف کنید (یا در ساعت کم‌ترافیک پشتیبان بگیرید) تا نوشتن هم‌زمان روی SQLite انجام نشود.

```bash
# ویندوز (Git Bash) — پوشه پشتیبان با تاریخ
STAMP=$(date +%Y%m%d-%H%M%S)
mkdir -p "backups/$STAMP"
cp prisma/dev.db "backups/$STAMP/dev.db"
cp -r storage "backups/$STAMP/storage"
cp .env "backups/$STAMP/env.backup"
```

۲. پوشه `backups/` را در جای امن (دیسک دیگر یا ذخیره‌سازی ابری خصوصی) نگه دارید. این پوشه نباید در git یا پوشه عمومی وب باشد.

۳. برای پایگاه‌داده در حال اجرا در محیط واقعی با حجم بالا، از `sqlite3 dev.db ".backup 'backup.db'"` استفاده کنید (کپی اتمیک).

## بازیابی

```bash
# برنامه را متوقف کنید، سپس فایل‌ها را جایگزین کنید
cp "backups/$STAMP/dev.db" prisma/dev.db
rm -rf storage && cp -r "backups/$STAMP/storage" storage
npm run dev
```

سپس سلامت برنامه را بررسی کنید: `GET /api/health` باید ۲۰۰ برگرداند و چند صفحه عمومی و پنل درست باز شوند.

## مهاجرت به سرور دیگر یا PostgreSQL

- SQLite: کافی است `prisma/dev.db` و پوشه `storage/` را کپی کنید و `DATABASE_URL` را به مسیر جدید بدهید.
- PostgreSQL (پیشنهاد برای محیط واقعی چندکاربره): در `prisma/schema.prisma` مقدار `provider` را `postgresql` کنید و `DATABASE_URL` را تنظیم کنید. فیلدهای JSON به‌صورت رشته ذخیره می‌شوند و نیازی به تغییر کد نیست. سپس `npx prisma db push` و `npm run db:seed` (فقط داده‌های اولیه غیرنمایشی) را اجرا کنید.
- برای ذخیره‌سازی اشیا (S3): یک پیاده‌سازی هم‌رابط `LocalStorage` در `src/lib/storage.ts` بنویسید و `getStorage()` را به آن برگردانید؛ ستون‌های `storageProvider` و `storageKey` از قبل آماده‌اند.

## نکات امنیتی

- نسخه پشتیبان شامل هش رمز کاربران و توکن‌های hashشده نشست است؛ آن را مثل داده حساس محافظت کنید.
- `AUTH_SECRET` را همراه نسخه پشتیبان در جای جداگانه نگه دارید؛ با تغییر آن همه نشست‌های فعال باطل می‌شوند.
