import { describe, expect, it } from "vitest";
import { can, isReadOnlyRole, type Permission } from "@/lib/rbac";

const ALL: Permission[] = [
  "portfolio:read", "portfolio:write", "media:read", "media:write", "service:read", "service:write",
  "industry:read", "industry:write", "page:read", "page:write", "post:read", "post:write", "faq:read", "faq:write",
  "lead:read", "lead:write", "customer:read", "customer:write", "activity:read", "user:read", "user:write",
  "setting:read", "setting:write",
];

describe("RBAC", () => {
  it("lets ADMIN do everything", () => {
    for (const p of ALL) expect(can("ADMIN", p), p).toBe(true);
  });

  it("lets EDITOR write content but never manage users or settings", () => {
    expect(can("EDITOR", "portfolio:write")).toBe(true);
    expect(can("EDITOR", "media:write")).toBe(true);
    expect(can("EDITOR", "lead:write")).toBe(true);
    expect(can("EDITOR", "user:read")).toBe(true);
    expect(can("EDITOR", "user:write")).toBe(false);
    expect(can("EDITOR", "setting:read")).toBe(false);
    expect(can("EDITOR", "setting:write")).toBe(false);
  });

  it("gives VIEWER read-only access and hides users and settings", () => {
    for (const p of ALL) {
      const read = p.endsWith(":read") && p !== "user:read" && p !== "setting:read";
      expect(can("VIEWER", p), p).toBe(read);
    }
    expect(isReadOnlyRole("VIEWER")).toBe(true);
    expect(isReadOnlyRole("EDITOR")).toBe(false);
  });

  it("denies unknown or missing roles", () => {
    expect(can(null, "portfolio:read")).toBe(false);
    expect(can("", "portfolio:read")).toBe(false);
    expect(can("GUEST", "portfolio:read")).toBe(false);
  });
});
