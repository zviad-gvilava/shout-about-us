import { NextRequest } from "next/server";

export function jsonRequest(path: string, body?: unknown): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Route handlers receive their dynamic segments as a promise. */
export function routeContext(id: string) {
  return { params: Promise.resolve({ id }) } as never;
}
