export class ApiClientError extends Error {
  status: number;
  details: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest<T = unknown>(
  url: string,
  options: { method?: string; body?: unknown; formData?: FormData } = {},
): Promise<T> {
  const headers: Record<string, string> = { "X-Requested-With": "hamyar-fetch" };
  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }
  let res: Response;
  try {
    res = await fetch(url, { method: options.method || (body ? "POST" : "GET"), headers, body });
  } catch {
    throw new ApiClientError("ارتباط با سرور برقرار نشد. اتصال خود را بررسی کنید.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    throw new ApiClientError(data?.error || "خطا در انجام عملیات.", res.status, data?.details ?? null);
  }
  return data.data as T;
}

export function errorDetailsToMap(details: unknown): Record<string, string> {
  const map: Record<string, string> = {};
  const list = Array.isArray(details) ? details : Array.isArray((details as { errors?: unknown })?.errors) ? (details as { errors: unknown[] }).errors : [];
  for (const item of list) {
    if (typeof item === "string") {
      map[`_${Object.keys(map).length}`] = item;
    } else if (item && typeof item === "object") {
      const rec = item as { path?: string; message?: string };
      if (rec.path && rec.message) map[rec.path] = rec.message;
    }
  }
  return map;
}

export function extractErrorList(details: unknown): string[] {
  if (!details) return [];
  if (Array.isArray(details)) return details.map((d) => (typeof d === "string" ? d : d?.message || "")).filter(Boolean);
  const errors = (details as { errors?: unknown }).errors;
  if (Array.isArray(errors)) return errors.map((e) => (typeof e === "string" ? e : (e as { message?: string })?.message || "")).filter(Boolean);
  return [];
}
