import "server-only";
import fs from "node:fs/promises";
import path from "node:path";

export interface StorageProvider {
  readonly name: string;
  put(key: string, data: Buffer): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}

export function assertSafeStorageKey(key: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(key) || key.includes("..") || key.includes("//")) {
    throw new Error("Invalid storage key");
  }
}

export class LocalStorageProvider implements StorageProvider {
  readonly name = "local";
  private baseDir: string;

  constructor(baseDir?: string) {
    this.baseDir = path.resolve(process.cwd(), baseDir || process.env.STORAGE_DIR || "storage");
  }

  private fullPath(key: string): string {
    assertSafeStorageKey(key);
    const full = path.resolve(this.baseDir, key);
    if (!full.startsWith(this.baseDir + path.sep)) throw new Error("Path traversal blocked");
    return full;
  }

  async put(key: string, data: Buffer): Promise<void> {
    const full = this.fullPath(key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
  }

  async get(key: string): Promise<Buffer> {
    return fs.readFile(this.fullPath(key));
  }

  async remove(key: string): Promise<void> {
    await fs.rm(this.fullPath(key), { force: true });
  }

  async exists(key: string): Promise<boolean> {
    try {
      await fs.access(this.fullPath(key));
      return true;
    } catch {
      return false;
    }
  }
}

let provider: StorageProvider | null = null;

export function getStorage(): StorageProvider {
  // Future: return an S3-compatible provider here when STORAGE_PROVIDER=s3.
  if (!provider) provider = new LocalStorageProvider();
  return provider;
}
