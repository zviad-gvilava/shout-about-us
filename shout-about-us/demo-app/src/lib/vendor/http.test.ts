import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.fn<typeof fetch>();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function loadHttp() {
  vi.resetModules();
  return import("./http");
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("SAU_BASE_URL", "https://vendor.test/");
  vi.stubEnv("SAU_API_KEY", "");
});

describe("vendorRequest", () => {
  it("creates a sandbox key once and reuses it", async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith("/sandbox/v1/keys") ? json({ token: "sandbox-token" }) : json({ ok: true }),
    );
    const { vendorRequest } = await loadHttp();

    await vendorRequest("GET", "/a");
    await vendorRequest("GET", "/b");

    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls.filter((url) => url.endsWith("/sandbox/v1/keys"))).toHaveLength(1);
    const [, init] = fetchMock.mock.calls[1];
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer sandbox-token");
  });

  it("uses the configured key and builds the URL with the query", async () => {
    vi.stubEnv("SAU_API_KEY", "real-key");
    fetchMock.mockResolvedValue(json({ data: 1 }));
    const { vendorRequest } = await loadHttp();

    const body = await vendorRequest("GET", "/response/get/review", { query: { review_id: 7 } });

    expect(body).toEqual({ data: 1 });
    const [input, init] = fetchMock.mock.calls[0];
    expect(String(input)).toBe("https://vendor.test/api/v3/response/get/review?review_id=7");
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer real-key");
    expect(headers.get("User-Agent")).toBe("review-inbox-demo/0.1");
  });

  it("sends a JSON body on POST", async () => {
    vi.stubEnv("SAU_API_KEY", "real-key");
    fetchMock.mockResolvedValue(json({}));
    const { vendorRequest } = await loadHttp();

    await vendorRequest("POST", "/response/save", { body: { review_id: 1, response: "Hi" } });

    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST", body: '{"review_id":1,"response":"Hi"}' });
  });

  it("turns vendor errors into app error codes", async () => {
    vi.stubEnv("SAU_API_KEY", "real-key");
    fetchMock.mockResolvedValue(json({ message: "Unprocessable" }, 422));
    const { vendorRequest } = await loadHttp();

    await expect(vendorRequest("POST", "/x", { unprocessableCode: "ai_unavailable" })).rejects.toMatchObject({
      code: "ai_unavailable",
      status: 422,
    });
  });

  it("reports the vendor as unavailable on network failure", async () => {
    vi.stubEnv("SAU_API_KEY", "real-key");
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const { vendorRequest } = await loadHttp();

    await expect(vendorRequest("GET", "/x")).rejects.toMatchObject({ code: "vendor_unavailable", status: 503 });
  });

  it("tries to create the sandbox key again after a failure", async () => {
    fetchMock.mockResolvedValueOnce(json({}, 500));
    const { vendorRequest } = await loadHttp();
    await expect(vendorRequest("GET", "/x")).rejects.toMatchObject({ code: "vendor_unavailable" });

    fetchMock.mockResolvedValueOnce(json({ token: "second" })).mockResolvedValueOnce(json({ ok: true }));
    await expect(vendorRequest("GET", "/x")).resolves.toEqual({ ok: true });
  });
});
