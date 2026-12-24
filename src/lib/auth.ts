import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

export const SESSION_COOKIE = "hamyar_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 8;

export type SessionUser = {
  id: string;
  username: string;
  name: string;
  email: string | null;
  role: string;
  isDemo: boolean;
  mustChangePassword: boolean;
};

function secret(): string {
  return process.env.AUTH_SECRET || "hamyar-insecure-dev-secret";
}

export function hashToken(token: string): string {
  return crypto.createHmac("sha256", secret()).update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 11);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

/**
 * Demo credentials are strictly a development feature.
 * In production they are always refused; setting ENABLE_DEMO_ADMIN="true"
 * does NOT open the door — the app fails closed and logs a warning.
 */
export function isDemoLoginAllowed(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV !== "production";
}

export function hasUnsafeDemoConfig(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV === "production" && env.ENABLE_DEMO_ADMIN === "true";
}

export async function createSession(userId: string, ip?: string | null, userAgent?: string | null) {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
      ip: ip ? ip.slice(0, 64) : null,
      userAgent: userAgent ? userAgent.slice(0, 250) : null,
    },
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  return { expiresAt };
}

export async function destroyCurrentSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } }).catch(() => null);
  }
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function revokeAllSessions(userId: string) {
  await prisma.session.deleteMany({ where: { userId } });
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = hashToken(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now() || !session.user.active) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => null);
    return null;
  }
  const u = session.user;
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    email: u.email,
    role: u.role,
    isDemo: u.isDemo,
    mustChangePassword: u.mustChangePassword,
  };
});

export function publicUser(u: {
  id: string;
  username: string;
  name: string;
  email: string | null;
  role: string;
  active: boolean;
  isDemo: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}) {
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    email: u.email,
    role: u.role,
    active: u.active,
    isDemo: u.isDemo,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
  };
}
