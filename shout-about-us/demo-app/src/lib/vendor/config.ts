import "server-only";

const DEFAULT_BASE_URL = "https://sau-sandbox-preview.shout-about-us-sandbox-api.workers.dev";
const DEFAULT_LOCATION_ID = 920001;
const DEFAULT_SANDBOX_PLATFORM = "forkline";

function numberFromEnv(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const vendorConfig = {
  baseUrl: (process.env.SAU_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, ""),
  apiKey: process.env.SAU_API_KEY || null,
  locationId: numberFromEnv(process.env.SAU_LOCATION_ID, DEFAULT_LOCATION_ID),
  sandboxPlatform: process.env.SAU_SANDBOX_PLATFORM ?? DEFAULT_SANDBOX_PLATFORM,
  userAgent: "review-inbox-demo/0.1",
  timeoutMs: 15_000,
} as const;
