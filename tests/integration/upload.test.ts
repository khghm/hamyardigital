import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { ApiError } from "@/lib/http";
import { processUpload, sanitizeOriginalName } from "@/lib/upload";

async function expectApiError(promise: Promise<unknown>, status: number) {
  try {
    await promise;
    throw new Error(`Expected ApiError ${status} but the call succeeded`);
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(status);
    return error as ApiError;
  }
}

async function pngBuffer(width = 800, height = 600) {
  return sharp({ create: { width, height, channels: 3, background: "#336699" } }).png().toBuffer();
}

const file = (data: Buffer | string, name: string, type: string) =>
  new File([typeof data === "string" ? Buffer.from(data) : new Uint8Array(data)], name, { type });

describe("upload validation (real content inspection)", () => {
  it("accepts a real PNG and converts it to optimized WebP", async () => {
    const result = await processUpload(file(await pngBuffer(800, 600), "photo.png", "image/png"));
    expect(result.kind).toBe("image");
    expect(result.mimeType).toBe("image/webp");
    expect(result.ext).toBe("webp");
    expect(result.width).toBe(800);
    expect(result.height).toBe(600);
    expect(result.buffer.subarray(0, 4).toString("latin1")).toBe("RIFF");
    expect(result.buffer.subarray(8, 12).toString("latin1")).toBe("WEBP");
    expect(result.hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("rejects HTML/script content disguised as an image", async () => {
    const err = await expectApiError(
      processUpload(file("<html><script>alert(1)</script></html>", "evil.png", "image/png")),
      415,
    );
    expect(err.message).toContain("تصویر معتبر");
  });

  it("rejects SVG files", async () => {
    await expectApiError(
      processUpload(file('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', "x.svg", "image/svg+xml")),
      415,
    );
  });

  it("rejects executable extensions", async () => {
    await expectApiError(processUpload(file("MZ binary", "tool.exe", "application/octet-stream")), 415);
    await expectApiError(processUpload(file("#!/bin/sh", "run.sh", "text/x-sh")), 415);
  });

  it("rejects extension/content mismatches and declared type lies", async () => {
    // Real PNG renamed to .jpg
    await expectApiError(processUpload(file(await pngBuffer(), "fake.jpg", "image/jpeg")), 415);
    // Real PNG with .png extension but declared as JPEG
    await expectApiError(processUpload(file(await pngBuffer(), "photo.png", "image/jpeg")), 415);
  });

  it("rejects oversized images", async () => {
    const big = Buffer.alloc(9 * 1024 * 1024, 1);
    await expectApiError(processUpload(file(big, "big.png", "image/png")), 413);
  });

  it("accepts a real PDF only when PDF uploads are allowed", async () => {
    const pdf = "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF";
    await expectApiError(processUpload(file(pdf, "catalog.pdf", "application/pdf")), 415);

    const ok = await processUpload(file(pdf, "catalog.pdf", "application/pdf"), { allowPdf: true });
    expect(ok.kind).toBe("pdf");
    expect(ok.mimeType).toBe("application/pdf");

    await expectApiError(processUpload(file("not a pdf", "fake.pdf", "application/pdf"), { allowPdf: true }), 415);
  });

  it("sanitizes path traversal in original names", () => {
    expect(sanitizeOriginalName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeOriginalName('bad<>:"|?*name.png')).toBe("badname.png");
    expect(sanitizeOriginalName("")).toBe("file");
  });
});
