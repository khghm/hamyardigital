/* HAMYAR — create a real (non-demo) ADMIN user.
 *
 * Usage (local):
 *   npx tsx scripts/create-admin.ts
 *
 * Usage (production / Render shell):
 *   ADMIN_USERNAME=owner ADMIN_NAME="مدیر سیستم" ADMIN_EMAIL=owner@example.com \
 *     npx tsx scripts/create-admin.ts
 *
 * Optional env:
 *   ADMIN_PASSWORD   — if omitted, a strong password is generated and printed ONCE.
 *   ADMIN_USERNAME   — default "owner"
 *   ADMIN_NAME       — default "مدیر سیستم"
 *   ADMIN_EMAIL      — default "owner@hamyar.example"
 *   DISABLE_DEMO     — "true" (default in production) disables demo admin accounts.
 *
 * Safety:
 *  - Never overwrites an existing user's password unless RESET_PASSWORD=true.
 *  - Demo accounts are only disabled when DISABLE_DEMO is "true" or NODE_ENV=production.
 *  - Prints credentials once; save them securely and change the password on first login.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function genPassword(): string {
  // 20 chars: upper, lower, digits, symbols — strong and copy-paste friendly.
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnpqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*+-=?";
  const all = upper + lower + digits + symbols;
  const bytes = crypto.randomBytes(20);
  let out = "";
  for (let i = 0; i < 20; i++) out += all[bytes[i] % all.length];
  // Guarantee at least one of each class.
  out = upper[bytes[0] % upper.length] + lower[bytes[1] % lower.length] + digits[bytes[2] % digits.length] + symbols[bytes[3] % symbols.length] + out.slice(4);
  return out;
}

async function main() {
  const env = process.env;
  const username = (env.ADMIN_USERNAME || "owner").toLowerCase().trim();
  const name = env.ADMIN_NAME || "مدیر سیستم";
  const email = env.ADMIN_EMAIL || "owner@hamyar.example";
  const resetPassword = env.RESET_PASSWORD === "true";
  const disableDemo = env.DISABLE_DEMO === "true" || env.NODE_ENV === "production";

  if (!username) {
    console.error("ADMIN_USERNAME is required.");
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  let password: string | null = null;
  let user;

  if (existing) {
    if (existing.role !== "ADMIN") {
      console.error(`User "${username}" exists but role is ${existing.role}, not ADMIN. Aborting.`);
      process.exit(1);
    }
    if (resetPassword) {
      password = env.ADMIN_PASSWORD || genPassword();
      const passwordHash = await bcrypt.hash(password, 11);
      user = await prisma.user.update({
        where: { id: existing.id },
        data: { name, email: email || null, active: true, isDemo: false, mustChangePassword: true, passwordHash },
      });
      console.log("• existing admin updated (password reset)");
    } else {
      user = await prisma.user.update({
        where: { id: existing.id },
        data: { name, email: email || null, active: true, isDemo: false },
      });
      console.log("• existing admin ensured active & non-demo (password unchanged)");
    }
  } else {
    password = env.ADMIN_PASSWORD || genPassword();
    const passwordHash = await bcrypt.hash(password, 11);
    user = await prisma.user.create({
      data: {
        username,
        name,
        email: email || null,
        role: "ADMIN",
        active: true,
        isDemo: false,
        mustChangePassword: true,
        passwordHash,
      },
    });
    console.log("• new admin created");
  }

  // Disable demo admin accounts (safety net; no-op if none exist).
  if (disableDemo) {
    const res = await prisma.user.updateMany({
      where: { isDemo: true, role: "ADMIN", active: true },
      data: { active: false },
    });
    if (res.count > 0) console.log(`• disabled ${res.count} demo admin account(s)`);
  }

  console.log("");
  console.log("════════════════════════════════════════════════════════");
  console.log("HAMYAR ADMIN CREDENTIALS");
  console.log("════════════════════════════════════════════════════════");
  console.log(`username : ${user.username}`);
  console.log(`name     : ${user.name}`);
  console.log(`role     : ${user.role}`);
  console.log(`isDemo   : ${user.isDemo}`);
  if (password) {
    console.log(`password : ${password}`);
    console.log("");
    console.log("Save this password now — it will not be shown again.");
    console.log("You will be asked to change it on first login.");
  } else {
    console.log("password : (unchanged — use existing password)");
  }
  console.log("════════════════════════════════════════════════════════");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
