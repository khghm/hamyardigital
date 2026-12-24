import { describe, expect, it } from "vitest";
import {
  GALLERY_ROLE_ORDER,
  TYPE_FORM_CONFIG,
  normalizeProductContent,
  parseProductContent,
  validateForPublish,
  type PublishableImage,
} from "@/lib/portfolio";
import { PRODUCT_TYPES } from "@/lib/constants";

describe("TYPE_FORM_CONFIG", () => {
  it("has a form configuration for every product type", () => {
    for (const t of PRODUCT_TYPES) {
      const config = TYPE_FORM_CONFIG[t.value];
      expect(config, t.value).toBeTruthy();
      expect(config.sections.length).toBeGreaterThan(0);
      expect(config.mediaSlots.length).toBeGreaterThan(0);
    }
  });

  it("requires desktop, mobile and at least three internal pages for websites", () => {
    const slots = Object.fromEntries(TYPE_FORM_CONFIG.website.mediaSlots.map((s) => [s.role, s]));
    expect(slots.cover.minCount).toBe(1);
    expect(slots.responsive_composition.minCount).toBe(1);
    expect(slots.desktop_preview.minCount).toBe(1);
    expect(slots.mobile_preview.minCount).toBe(1);
    expect(slots.page_screenshot.minCount).toBe(3);
    expect(slots.page_screenshot.multiple).toBe(true);
  });

  it("requires a catalog cover and three catalog pages for digital catalogs", () => {
    const slots = Object.fromEntries(TYPE_FORM_CONFIG.digital_catalog.mediaSlots.map((s) => [s.role, s]));
    expect(slots.catalog_cover.minCount).toBe(1);
    expect(slots.catalog_page.minCount).toBe(3);
    expect(slots.attachment).toBeTruthy();
  });
});

describe("normalizeProductContent", () => {
  it("drops unknown keys and unsafe values", () => {
    const out = normalizeProductContent({
      brief: "  hello  ",
      evil: "<script>alert(1)</script>",
      features: [" one ", "", "two", 5],
      pageCount: "12",
      __proto__: { polluted: true },
    });
    expect(out.brief).toBe("hello");
    expect(out.features).toEqual(["one", "two", "5"]);
    expect(out.pageCount).toBe(12);
    expect("evil" in out).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("caps long text and list sizes", () => {
    const out = normalizeProductContent({ brief: "x".repeat(20000), features: Array.from({ length: 60 }, (_, i) => `f${i}`) });
    expect(String(out.brief).length).toBeLessThanOrEqual(8000);
    expect((out.features as string[]).length).toBeLessThanOrEqual(40);
  });

  it("parses stored JSON safely", () => {
    expect(parseProductContent("not json")).toEqual({});
    expect(parseProductContent(JSON.stringify({ solution: "ok" }))).toEqual({ solution: "ok" });
  });
});

describe("validateForPublish", () => {
  const baseProduct = {
    title: "وب‌سایت آزمایشی",
    slug: "test-site",
    type: "website",
    origin: "concept",
    summary: "خلاصه‌ای کافی برای انتشار پروژه آزمایشی",
    industryId: "ind-1",
    content: "{}",
    seoDescription: "",
  };
  const img = (id: string): PublishableImage => ({ mediaId: id, role: "cover" });
  const fullWebsite: PublishableImage[] = [
    { mediaId: "m1", role: "cover" },
    { mediaId: "m2", role: "responsive_composition" },
    { mediaId: "m3", role: "desktop_preview" },
    { mediaId: "m4", role: "mobile_preview" },
    { mediaId: "m5", role: "page_screenshot" },
    { mediaId: "m6", role: "page_screenshot" },
    { mediaId: "m7", role: "page_screenshot" },
  ];

  it("accepts a complete website project", () => {
    expect(validateForPublish(baseProduct, fullWebsite)).toEqual([]);
  });

  it("reports every missing required slot with a clear message", () => {
    const errors = validateForPublish(baseProduct, [img("m1")]);
    expect(errors.join(" ")).toContain("ترکیب واکنش‌گرا");
    expect(errors.join(" ")).toContain("نمای کامل دسکتاپ");
    expect(errors.join(" ")).toContain("نمای کامل موبایل");
    expect(errors.join(" ")).toContain("حداقل 3");
  });

  it("rejects projects without title, summary, industry or any image", () => {
    const errors = validateForPublish({ ...baseProduct, title: "", summary: "کوتاه", industryId: null }, []);
    expect(errors.length).toBeGreaterThanOrEqual(4);
    expect(errors.join(" ")).toContain("عنوان");
    expect(errors.join(" ")).toContain("خلاصه");
    expect(errors.join(" ")).toContain("صنعت");
    expect(errors.join(" ")).toContain("تصویر");
  });

  it("accepts a complete digital catalog with PDF attachment", () => {
    const images: PublishableImage[] = [
      { mediaId: "c1", role: "catalog_cover" },
      { mediaId: "c2", role: "responsive_composition" },
      { mediaId: "c3", role: "catalog_page" },
      { mediaId: "c4", role: "catalog_page" },
      { mediaId: "c5", role: "catalog_page" },
      { mediaId: "c6", role: "attachment" },
    ];
    expect(validateForPublish({ ...baseProduct, type: "digital_catalog" }, images)).toEqual([]);
  });

  it("keeps the gallery role order complete for known roles", () => {
    expect(GALLERY_ROLE_ORDER).toContain("desktop_preview");
    expect(GALLERY_ROLE_ORDER).toContain("catalog_page");
    expect(GALLERY_ROLE_ORDER).toContain("qr_preview");
  });
});
