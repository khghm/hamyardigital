# توسعه (DEVELOPMENT)

## دستورهای کاری

| دستور | کار |
| --- | --- |
| `npm run dev` | سرور توسعه روی `http://127.0.0.1:3300` |
| `npm run build` | `prisma generate && next build` |
| `npm run start` | اجرای build روی پورت 3300 (`next start -H 127.0.0.1 -p 3300`) |
| `npm run typecheck` | بررسی تایپ‌ها (`tsc --noEmit`) |
| `npm run lint` | ESLint (پیکربندی تخت `eslint.config.mjs`) |
| `npm test` | تست‌های واحد و یکپارچگی (Vitest، پایگاه‌داده `test.db`) |
| `npm run test:e2e` | تست‌های سرتاسری Playwright روی سرور dev |
| `npm run e2e:prewarm` | گرم کردن مسیرها در dev برای جلوگیری از ریلود HMR در تست‌ها |
| `npm run visual:qa` | ثبت تصویر ۱۸ صفحه در ۸ اندازه در `docs/visual-qa/` |
| `npm run db:seed` | داده‌های نمایشی (تکرارپذیر) |
| `npm run db:reset-demo` | پاک و بازسازی داده‌های نمایشی (فقط توسعه) |
| `npm run assets:generate` | بازتولید تصاویر و PDFهای `seed/assets/` از رابط‌های واقعی |
| `npm run setup` | generate + db push + seed |

## ساختار کد

```
src/lib/
  db.ts               کلاینت Prisma (تک نمونه در توسعه)
  auth.ts             نشست، کوکی، ورود/خروج، محافظت از حساب دمو
  http.ts             پاسخ‌های استاندارد API، خطا، CSRF، محدودیت نرخ
  rbac.ts             نقش‌ها و مجوزها
  validation.ts       اسکیماهای zod (محصول، خدمات، سرنخ، ...)
  portfolio.ts        ۱۰ نوع محصول، بخش‌ها، جایگاه‌های تصویر، نرمال‌سازی محتوا
  product-service.ts  ساخت/ویرایش محصول، بررسی‌های انتشار، مبدل‌های ورودی
  media.ts            بارگذاری، جایگزینی، حذف امن، فهرست
  upload.ts           تشخیص نوع واقعی، پردازش sharp، محدودیت حجم
  storage.ts          انتزاع ذخیره‌سازی فایل (local)
  media-view.ts / media-usage-batch.ts  نمای رسانه و محاسبه استفاده
  settings.ts         خواندن/نوشتن تنظیمات سایت
  data.ts             پرس‌وجوهای صفحه‌های عمومی
  format.ts           قالب‌بندی فارسی، تاریخ، اعداد
src/components/
  public/  admin/  ui/
```

## افزودن یک نوع محصول جدید

۱. در `src/lib/portfolio.ts` نوع را به `PRODUCT_TYPES` و `PRODUCT_CONFIGS` اضافه کنید: برچسب، توضیح، بخش‌ها و فیلدها، جایگاه‌های تصویری و نقش‌های لازم.
۲. اعتبارسنجی سرور (`product-service.ts`) از همان پیکربندی استفاده می‌کند؛ اگر شرط ویژه‌ای برای انتشار لازم است اضافه کنید.
۳. صفحه عمومی جزئیات (`src/app/(public)/portfolio/[slug]/page.tsx`) بخش‌های محتوا را از پیکربندی می‌خواند؛ اگر رندر ویژه‌ای لازم است اضافه کنید.
۴. در `tests/unit/portfolio.test.ts` پیکربندی نوع جدید را بررسی کنید.

## افزودن یک مسیر API مدیریت

از الگوی موجود استفاده کنید:

```ts
export async function POST(req: NextRequest) {
  return handleApi(async () => {
    assertCsrf(req);
    const user = await requirePermission("service:write");
    const data = await parseBody(req, schema);
    // ... سرویس
    await logActivity({ userId: user.id, action: "create", entityType: "service", summary: "..." });
    return ok({ ... }, 201);
  });
}
```

## تست‌ها

- **واحد** (`tests/unit`): منطق موتور نمونه‌کار، RBAC، متن و قالب‌بندی.
- **یکپارچگی** (`tests/integration`): سرویس محصول و بارگذاری/اعتبارسنجی فایل با پایگاه‌داده تست.
- **E2E** (`tests/e2e`): احراز هویت و امنیت، چرخه نمونه‌کار، کاتالوگ/کارت ویزیت، رسانه، محتوا و سرنخ‌ها، رفتار موبایل.
- پیش از اجرای E2E روی سرور dev تازه: `npm run e2e:prewarm`. جزئیات و نتیجه‌ها در `TEST_REPORT.md`.

## قواعد کد

- TypeScript strict؛ از `any` استفاده نکنید (خروجی‌های ناشناخته را با `unknown` و zod اعتبارسنجی کنید).
- منطق سمت سرور در `src/lib` و `src/app/api`؛ کامپوننت‌های کلاینت فقط تعامل.
- هر تغییر در محتوای قابل مشاهده، به‌روزرسانی `logActivity` (برای مسیرهای مدیریت) و تست مرتبط.
- پیام‌های خطای کاربر به فارسی روان و با راه‌حل.
- کامپوننت‌های عمومی باید بدون جاوااسکریپت هم محتوا را نشان دهند.
