import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { affiliateSearchUrl, RETAILER_LINKS } from "@/lib/affiliate";
import { getCurrentUser } from "@/lib/auth/session";
import { hashIp } from "@/lib/crypto";
import { clientIp } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

/** GET /go/q/:retailer?q=<search> — tracked affiliate search for gear and sale pages (retailer domains only). */
export async function GET(req: Request, { params }: { params: Promise<{ retailer: string }> }) {
  const { retailer } = await params;
  const q = (new URL(req.url).searchParams.get("q") ?? "").replace(/[^\p{L}\p{N} &'+-]/gu, " ").trim().slice(0, 80);
  const def = RETAILER_LINKS.find((r) => r.slug === retailer);
  if (!def || !q) return NextResponse.redirect(new URL("/", req.url));
  const dest = affiliateSearchUrl(retailer, q)!;
  const ip = clientIp(req);
  const r = await prisma.retailer.findUnique({ where: { slug: retailer } });
  if (r && (await rateLimit(`go:${ip}`, 60, 60)).allowed && !/bot|crawler|spider|preview/i.test(req.headers.get("user-agent") ?? "")) {
    const user = await getCurrentUser();
    await prisma.affiliateClick.create({ data: { kind: "search", retailerId: r.id, userId: user?.id, ipHash: hashIp(ip), referrerPath: req.headers.get("referer") ? new URL(req.headers.get("referer")!).pathname.slice(0, 200) : null } });
  }
  return NextResponse.redirect(dest, { status: 302, headers: { "X-Robots-Tag": "noindex, nofollow" } });
}
