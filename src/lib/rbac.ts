export type Permission =
  | "portfolio:read"
  | "portfolio:write"
  | "media:read"
  | "media:write"
  | "service:read"
  | "service:write"
  | "industry:read"
  | "industry:write"
  | "page:read"
  | "page:write"
  | "post:read"
  | "post:write"
  | "faq:read"
  | "faq:write"
  | "lead:read"
  | "lead:write"
  | "customer:read"
  | "customer:write"
  | "activity:read"
  | "user:read"
  | "user:write"
  | "setting:read"
  | "setting:write";

const EDITOR_PERMISSIONS: Permission[] = [
  "portfolio:read",
  "portfolio:write",
  "media:read",
  "media:write",
  "service:read",
  "service:write",
  "industry:read",
  "industry:write",
  "page:read",
  "page:write",
  "post:read",
  "post:write",
  "faq:read",
  "faq:write",
  "lead:read",
  "lead:write",
  "customer:read",
  "customer:write",
  "activity:read",
  "user:read",
];

const VIEWER_PERMISSIONS: Permission[] = [
  "portfolio:read",
  "media:read",
  "service:read",
  "industry:read",
  "page:read",
  "post:read",
  "faq:read",
  "lead:read",
  "customer:read",
  "activity:read",
];

export function can(role: string | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  if (role === "ADMIN") return true;
  if (role === "EDITOR") return EDITOR_PERMISSIONS.includes(permission);
  if (role === "VIEWER") return VIEWER_PERMISSIONS.includes(permission);
  return false;
}

export function isReadOnlyRole(role: string | null | undefined): boolean {
  return role === "VIEWER";
}
