# راهنمای داده‌های نمایشی (DEMO_GUIDE)

## چه چیزی seed می‌شود؟

فرمان `npm run db:seed` (یا `npm run setup`) داده‌های زیر را می‌سازد. seed **تکرارپذیر (idempotent)** است: اجرای دوباره رکورد تکراری نمی‌سازد و رکوردهای موجود را با شناسه‌های پایدار به‌روز می‌کند.

| موجودیت | تعداد | نمونه‌ها |
| --- | --- | --- |
| نمونه‌کار (Product) | ۱۸ | ۱۲ وب‌سایت مفهومی (مثل `arka-architecture`، `zarrin-neshan-jewelry`، `pishro-steel`، `mehr-health-clinic`، `kashaneh-hotel`، `aseman-real-estate`، `nova-fashion`، `bagh-restaurant`، `roshd-academy`، `sarmayegostar-finance`، `abrak-tech`، `sabzavar-naturals`)، ۲ کاتالوگ (`catalog-zarrin-neshan`، `catalog-pishro-steel`) با PDF پیوست، ۲ کارت ویزیت (`card-sara-mohammadi`، `card-arka-studio`)، ۲ داشبورد (`dashboard-zarrin-sales`، `crm-mehr-clinic`) |
| خدمات (Service) | ۱۰ | طراحی وب‌سایت، فروشگاه اینترنتی، وب‌اپلیکیشن، سامانه اختصاصی، داشبورد و پنل مدیریت، کاتالوگ دیجیتال، کارت ویزیت دیجیتال، اتوماسیون و هوش مصنوعی، یکپارچه‌سازی سیستم‌ها، SEO و زیرساخت دیجیتال |
| صنایع (Industry) | ۱۲ | معماری، طلا و جواهر، صنعت، سلامت، گردشگری، املاک، پوشاک، رستوران، آموزش، مالی، فناوری، محصولات طبیعی |
| مقاله (Post) | ۸ | از جمله `mobile-first-is-not-just-responsive`، `why-admin-panel-matters`، `portfolio-images-that-tell-truth`، `choosing-right-technology` |
| پرسش متداول (Faq) | ۱۲ | در دسته‌های عمومی، همکاری، فرایند، هزینه و پشتیبانی |
| سرنخ (Lead) | ۸ | شامل ۵ درخواست مشاوره با وضعیت‌ها و اولویت‌های مختلف؛ چند یادداشت پیگیری |
| مشتری (Customer) | ۴ | مشتریان نمونه با صنعت و اطلاعات تماس |
| صفحه (Page) | ۳ | `about`، `privacy`، `terms` |
| کاربر (User) | ۳ | `admin` (ADMIN)، `editor` (EDITOR)، `viewer` (VIEWER) — همه با پرچم `isDemo` |
| رسانه (MediaAsset) | ۱۴۸ | ۱۴۶ تصویر WebP + ۲ PDF در `storage/` |
| تنظیمات (SiteSetting) | — | اطلاعات تماس، شبکه‌های اجتماعی، متن‌های سایت |
| فعالیت (ActivityLog) | — | چند رویداد اولیه برای شروع گزارش |

## منشأ پروژه‌ها

هر محصول `origin` دارد: `client` (واقعی)، `concept` (مفهومی)، `internal_demo` (نمونه داخلی). همه پروژه‌های seed مفهومی یا نمونه داخلی هستند و در رابط کاربری با برچسب صریح «پروژه مفهومی» نمایش داده می‌شوند. هیچ‌کدام به‌عنوان مشتری واقعی معرفی نمی‌شوند.

## حساب‌های نمایشی

| نام کاربری | رمز | نقش |
| --- | --- | --- |
| `admin` | `admin123` | مدیر کل |
| `editor` | `editor123` | ویرایشگر محتوا |
| `viewer` | `viewer123` | فقط خواندن |

این حساب‌ها فقط در محیط توسعه (`NODE_ENV !== "production"`) کار می‌کنند. در Production درگاه ورود آن‌ها را همیشه رد می‌کند.

## بازنشانی داده‌های نمایشی

```bash
npm run db:reset-demo
```

این فرمان فقط در محیط توسعه اجرا می‌شود و در Production خودداری می‌کند. داده‌های کاربران غیرنمایشی و محتوای ساخته‌شده در پنل پاک و داده‌های seed از نو ساخته می‌شوند؛ فایل‌های `storage/` هم پاک و از `seed/assets/` دوباره کپی می‌شوند. (اگر نیاز به حذف کامل پایگاه‌داده است، فایل `prisma/dev.db` را حذف و `npm run setup` را اجرا کنید.)

## دارایی‌های تصویری

تصاویر و PDFها در `seed/assets/` هستند و با `scripts/generate-assets.ts` از رابط‌های واقعی همین پروژه بازتولید می‌شوند (`npm run assets:generate`). فایل `seed/assets-manifest.json` نقش هر تصویر را نگه می‌دارد.

## یادداشت درباره تست‌ها

اجرای تست‌های E2E چند سرنخ و محصول آزمایشی موقت می‌سازد و پاک می‌کند. اگر می‌خواهید پایگاه‌داده دقیقاً به وضعیت اولیه seed برگردد، پس از تست‌ها `npm run db:reset-demo` را اجرا کنید.
