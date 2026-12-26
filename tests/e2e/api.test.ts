/**
 * HTTP end-to-end tests against a running server (`npm run build && npm start` + `npm run worker`).
 * Run with: E2E_BASE_URL=http://localhost:3000 E2E_ADMIN_EMAIL=… E2E_ADMIN_PASSWORD=… npx vitest run tests/e2e
 */
import { describe, expect, it } from "vitest";

const BASE = process.env.E2E_BASE_URL;
const d = BASE ? describe : describe.skip;
const ip = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

async function call(path: string, init: RequestInit & { json?: unknown; cookie?: string; ipAddr?: string } = {}) {
  const headers: Record<string, string> = { Origin: BASE!, "X-Forwarded-For": init.ipAddr ?? ip(), ...(init.headers as Record<string, string>) };
  if (init.json !== undefined) headers["Content-Type"] = "application/json";
  if (init.cookie) headers.Cookie = init.cookie;
  const res = await fetch(`${BASE}${path}`, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body, redirect: "manual" });
  const text = await res.text();
  let body: unknown = text;
  try { body = JSON.parse(text); } catch { /* html */ }
  return { res, body: body as { ok: boolean; data: any; error: any }, text, cookie: res.headers.get("set-cookie")?.split(";")[0] };
}

d("security", () => {
  it("sends security headers", async () => {
    const { res } = await call("/");
    expect(res.headers.get("content-security-policy")).toMatch(/frame-ancestors 'none'/);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("x-powered-by")).toBeNull();
  });
  it("rejects cross-origin state-changing requests (CSRF)", async () => {
    const r = await call("/api/auth/login", { method: "POST", json: { email: "a@b.co", password: "x" }, headers: { Origin: "https://evil.example" } });
    expect(r.res.status).toBe(403);
    expect(r.body.error.code).toBe("csrf_rejected");
  });
  it("protects admin and account routes", async () => {
    expect((await call("/admin")).res.status).toBe(307);
    expect((await call("/profile")).res.status).toBe(307);
    expect((await call("/api/admin/dashboard")).res.status).toBe(401);
    expect((await call("/api/wishlist")).res.status).toBe(401);
  });
  it("escapes reflected search input (XSS) and is safe from SQL injection", async () => {
    const xss = await call(`/running-shoes?q=${encodeURIComponent('<script>alert(1)</script>')}`);
    expect(xss.res.status).toBe(200);
    expect(xss.text).not.toContain("<script>alert(1)</script>");
    const sqli = await call(`/api/search?q=${encodeURIComponent("pegasus'; DROP TABLE users; --")}`);
    expect(sqli.res.status).toBe(200);
    expect((await call("/api/brands")).body.data.length).toBeGreaterThan(0);
  });
  it("validates request bodies", async () => {
    const r = await call("/api/auth/register", { method: "POST", json: { name: "x", email: "not-an-email", password: "short", acceptTerms: true } });
    expect(r.res.status).toBe(422);
    expect(r.body.error.code).toBe("validation_error");
  });
  it("rate-limits login attempts per client", async () => {
    const addr = ip();
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await call("/api/auth/login", { method: "POST", ipAddr: addr, json: { email: "nobody@example.com", password: "wrong-password-1" } })).res.status;
    expect(last).toBe(429);
  });
});

d("accounts & permissions", () => {
  const email = `runner+${Date.now()}@example.com`;
  let cookie = "";
  it("registers, gets a secure session cookie, and cannot access admin APIs", async () => {
    const r = await call("/api/auth/register", { method: "POST", json: { name: "Test Runner", email, password: "LongPassword123", acceptTerms: true } });
    expect(r.res.status).toBe(201);
    expect(r.res.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(r.res.headers.get("set-cookie")).toMatch(/SameSite=lax/i);
    cookie = r.cookie!;
    expect((await call("/api/admin/dashboard", { cookie })).res.status).toBe(403);
    expect((await call("/api/admin/jobs/run", { method: "POST", cookie, json: { jobType: "PRICE_SYNC" } })).res.status).toBe(403);
  });
  it("rejects duplicate registration and wrong passwords", async () => {
    expect((await call("/api/auth/register", { method: "POST", json: { name: "x", email, password: "LongPassword123", acceptTerms: true } })).res.status).toBe(409);
    expect((await call("/api/auth/login", { method: "POST", json: { email, password: "WrongPassword123" } })).res.status).toBe(401);
  });
  it("manages wishlist and price alerts", async () => {
    const p = (await call("/api/products/nike-pegasus-41")).body.data;
    expect((await call("/api/wishlist", { method: "POST", cookie, json: { generationId: p.id } })).res.status).toBe(201);
    expect((await call("/api/wishlist", { cookie })).body.data.items).toHaveLength(1);
    expect((await call(`/api/wishlist/${p.id}`, { method: "DELETE", cookie })).body.data.removed).toBe(1);
    expect((await call("/api/price-alerts", { method: "POST", cookie, json: { generationId: p.id, targetPrice: 8000, size: "UK 9" } })).res.status).toBe(201);
  });
  it("requires a verified email before posting reviews", async () => {
    const p = (await call("/api/products/nike-pegasus-41")).body.data;
    const r = await call(`/api/products/${p.id}/reviews`, { method: "POST", cookie, json: { overall: 4, title: "Good daily shoe", body: "x".repeat(60) } });
    expect(r.res.status).toBe(403);
    expect(r.body.error.code).toBe("email_unverified");
  });
  it("exports personal data and deletes the account (DPDP)", async () => {
    const ex = await call("/api/me/export", { cookie });
    expect(ex.res.headers.get("content-disposition")).toMatch(/attachment/);
    expect(JSON.parse(ex.text).account.email).toBe(email);
    expect((await call("/api/me", { method: "DELETE", cookie, json: { password: "LongPassword123", confirm: "DELETE" } })).res.status).toBe(200);
    expect((await call("/api/auth/login", { method: "POST", json: { email, password: "LongPassword123" } })).res.status).toBe(401);
  });
});

d("discovery, search, comparison, advisor", () => {
  it("search is typo tolerant and understands price intent", async () => {
    const r = await call("/api/search?q=pegasis");
    expect(r.body.data.items.map((i: { slug: string }) => i.slug)).toContain("nike-pegasus-41");
    const s = await call("/api/search/suggest?q=nimbs");
    expect(s.body.data.shoes.some((x: { name: string }) => /Nimbus/.test(x.name))).toBe(true);
    const intent = await call("/api/search?q=trail%20under%205000");
    expect(intent.body.data.appliedIntent.priceMax).toBe(5000);
    expect(intent.body.data.appliedIntent.categories).toContain("trail-running");
  });
  it("facets and filters work together", async () => {
    const r = await call("/api/search?brand=asics&cushioning=MAX");
    expect(r.body.data.total).toBeGreaterThan(0);
    for (const i of r.body.data.items) expect(i.brandSlug).toBe("asics");
    expect(r.body.data.facets.brand.asics).toBeGreaterThan(0);
  });
  it("compares 2–4 shoes with a shareable key", async () => {
    const ids = await Promise.all(["nike-pegasus-40", "nike-pegasus-41"].map(async (s) => (await call(`/api/products/${s}`)).body.data.id));
    const r = await call("/api/compare", { method: "POST", json: { generationIds: ids } });
    expect(r.res.status).toBe(201);
    const g = await call(`/api/compare/${r.body.data.shareKey}`);
    expect(g.body.data.shoes).toHaveLength(2);
    expect((await call("/api/compare", { method: "POST", json: { generationIds: [ids[0]] } })).res.status).toBe(422);
  });
  it("advisor returns at most five real products with reasons and limitations", async () => {
    const r = await call("/api/advisor/recommendations", { method: "POST", json: { narrative: false, answers: { experience: "intermediate", weeklyKm: 40, usualDistance: "half", goal: "marathon_training", surface: "road", budgetMax: 15000, cushioning: "soft", lightweight: "no_preference", preferredBrand: null, shoeSize: "UK 9", wideFit: "no", support: "neutral" } } });
    expect(r.res.status).toBe(200);
    const results = r.body.data.results as { slug: string; reasons: string[]; limitations: string[] }[];
    expect(results.length).toBeGreaterThan(0);
    expect(results.length).toBeLessThanOrEqual(5);
    for (const x of results) expect((await call(`/api/products/${x.slug}`)).res.status).toBe(200);
    expect(r.body.data.disclaimer).toMatch(/not medical advice/);
  });
  it("tracked retailer deep links redirect to the retailer search for the exact model", async () => {
    const r = await call("/go/r/amazon-in?g=nike-pegasus-41");
    expect(r.res.status).toBe(302);
    const loc = r.res.headers.get("location")!;
    expect(loc).toMatch(/^https:\/\/www\.amazon\.in\/s\?k=Nike%20Pegasus%2041/);
    expect((await call("/go/r/flipkart?g=nike-pegasus-41")).res.headers.get("location")).toMatch(/^https:\/\/www\.flipkart\.com\/search\?q=/);
    expect((await call("/go/r/unknown?g=nike-pegasus-41")).res.headers.get("location")).toMatch(/\/running-shoes$/);
  });
  it("cron endpoint requires the secret and rejects unknown jobs", async () => {
    expect((await call("/api/cron/STALE_DATA_SCAN")).res.status).toBe(401);
    expect((await call("/api/cron/STALE_DATA_SCAN", { headers: { Authorization: "Bearer wrong" } })).res.status).toBe(401);
    if (process.env.CRON_SECRET) {
      expect((await call("/api/cron/toString", { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } })).res.status).toBe(404);
    }
  });

  it("growth pages render", async () => {
    for (const p of ["/vs", "/vs/nike-pegasus-41-vs-asics-novablast-5", "/vs/nike-pegasus-40-vs-nike-pegasus-41", "/quiz", "/quiz/first-marathon", "/sales", "/sales/flipkart-big-billion-days", "/older-model-deals", "/gear", "/advertise", "/guides/monsoon-running-shoes-guide", "/instagram"]) {
      expect((await call(p)).res.status, p).toBe(200);
    }
    expect((await call("/vs/nike-pegasus-41-vs-does-not-exist")).res.status).toBe(404);
    const g = await call("/go/q/amazon-in?q=running%20socks");
    expect(g.res.headers.get("location")).toMatch(/amazon\.in\/s\?k=running%20socks/);
  });
  it("admin can queue a job that the background worker executes", async () => {
    if (!process.env.E2E_ADMIN_EMAIL) return;
    const login = await call("/api/auth/login", { method: "POST", json: { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD } });
    const cookie = login.cookie!;
    const before = (await call("/api/admin/sync-jobs?jobType=STALE_DATA_SCAN", { cookie })).body.data.total;
    const r = await call("/api/admin/jobs/run", { method: "POST", cookie, json: { jobType: "STALE_DATA_SCAN" } });
    expect(r.body.data.queued).toBe(true);
    let after = before;
    for (let i = 0; i < 30 && after === before; i++) { await new Promise((ok) => setTimeout(ok, 500)); after = (await call("/api/admin/sync-jobs?jobType=STALE_DATA_SCAN", { cookie })).body.data.total; }
    expect(after).toBe(before + 1);
    const dash = await call("/api/admin/dashboard", { cookie });
    expect(dash.body.data.worker.alive).toBe(true);
    expect(typeof dash.body.data.cards.generations).toBe("number");
  });
});
