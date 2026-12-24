// Minimal stub of next/server for unit/integration tests that only need ApiError/ok/fail helpers.
export class NextRequest {}

export class NextResponse {
  static json(body: unknown, init?: { status?: number; headers?: Record<string, string> }) {
    return new Response(JSON.stringify(body), {
      status: init?.status ?? 200,
      headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    });
  }
}
