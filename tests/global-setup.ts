import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/**
 * Creates a clean SQLite test database (prisma/test.db) before the test run.
 * The dev database (prisma/dev.db) is never touched by tests.
 */
export default function globalSetup() {
  const root = path.resolve(__dirname, "..");
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    fs.rmSync(path.join(root, "prisma", `test.db${suffix}`), { force: true });
  }
  execSync("npx prisma db push --skip-generate", {
    cwd: root,
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "pipe",
  });
}
