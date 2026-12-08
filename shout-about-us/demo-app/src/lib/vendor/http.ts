import "server-only";
import { vendorConfig } from "./config";
import { classifyVendorError, VendorError } from "./errors";
import { asRecord, asString } from "./parse";

type Method = "GET" | "POST";

interface RequestOptions {
  body?: unknown;
  query?: Record<string, string | number>;
  /** App error code to use when the vendor answers 422 without a more specific reason. */
  unprocessableCode?: string;
}

let sandboxKey: Promise<string> | null = null;

async function createSandboxKey(): Promise<string> {
  const response = await fetch(`${vendorConfig.baseUrl}/sandbox/v1/keys`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": vendorConfig.userAgent },
    body: JSON.stringify({ platform: vendorConfig.sandboxPlatform }),
    signal: AbortSignal.timeout(vendorConfig.timeoutMs),
  });
  const token = asString(asRecord(await response.json().catch(() => null)).token);
  if (!response.ok || !token) throw new VendorError("vendor_unavailable", response.status);
  return token;
}

function apiKey(): Promise<string> {
  if (vendorConfig.apiKey) return Promise.resolve(vendorConfig.apiKey);
  sandboxKey ??= createSandboxKey().catch((error: unknown) => {
    sandboxKey = null;
    throw error;
  });
  return sandboxKey;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(`${vendorConfig.baseUrl}/api/v3${path}`);
  Object.entries(query ?? {}).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  return url.toString();
}

export async function vendorRequest(method: Method, path: string, options: RequestOptions = {}): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers: {
        Authorization: `Bearer ${await apiKey()}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": vendorConfig.userAgent,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(vendorConfig.timeoutMs),
    });
  } catch (error) {
    if (error instanceof VendorError) throw error;
    throw new VendorError("vendor_unavailable", 503);
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new VendorError(classifyVendorError(response.status, body, options.unprocessableCode), response.status);
  }
  return body;
}
