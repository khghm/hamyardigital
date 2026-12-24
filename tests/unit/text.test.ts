import { describe, expect, it } from "vitest";
import { renderMarkdownLite } from "@/lib/markdown";
import { isValidSlug, slugify } from "@/lib/slug";
import { formatBytes, toFa, truncate } from "@/lib/format";

describe("renderMarkdownLite (XSS safety)", () => {
  it("escapes raw HTML and scripts", () => {
    const html = renderMarkdownLite('سلام <script>alert("x")</script> <img src=x onerror=alert(1)>');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });

  it("escapes HTML inside markdown list items and headings", () => {
    const html = renderMarkdownLite("- <b>item</b>\n\n## <i>title</i>");
    expect(html).not.toContain("<b>");
    expect(html).not.toContain("<i>");
    expect(html).toContain("<li>");
    expect(html).toContain("<h2>");
  });

  it("renders bold, headings, lists and paragraphs", () => {
    const html = renderMarkdownLite("## عنوان\n\nمتن **مهم** و لینک https://example.com\n\n- یک\n- دو");
    expect(html).toContain("<h2>");
    expect(html).toContain("<strong>");
    expect(html).toContain("<ul>");
    expect(html.match(/<li>/g)?.length).toBe(2);
  });

  it("does not turn javascript: links into anchors", () => {
    const html = renderMarkdownLite("[click](javascript:alert(1))");
    expect(html).not.toContain("href=\"javascript:");
  });
});

describe("slugs", () => {
  it("keeps Persian letters and normalizes separators", () => {
    expect(slugify("وب‌سایت  استودیو آرکا!")).toBe("وب-سایت-استودیو-آرکا");
    expect(slugify("Arka Architecture / 2026")).toBe("arka-architecture-2026");
  });

  it("validates slug format", () => {
    expect(isValidSlug("arka-architecture")).toBe(true);
    expect(isValidSlug("طراحی-سایت")).toBe(true);
    expect(isValidSlug("bad slug!")).toBe(false);
    expect(isValidSlug("../etc/passwd")).toBe(false);
    expect(isValidSlug("")).toBe(false);
  });
});

describe("format helpers", () => {
  it("converts digits to Persian", () => {
    expect(toFa(1234)).toBe("۱٬۲۳۴");
    expect(toFa("2026")).toBe("۲۰۲۶");
  });
  it("formats byte sizes", () => {
    expect(formatBytes(0)).toContain("بایت");
    expect(formatBytes(1024 * 1024)).toContain("مگابایت");
  });
  it("truncates long text", () => {
    expect(truncate("a".repeat(20), 10)).toBe("aaaaaaaaa…");
  });
});
