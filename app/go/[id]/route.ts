import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { hashIp } from "@/lib/crypto";
import { clientIp } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

/** Affiliate redirect: records the click (no PII), then sends the user to the retailer. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = await prisma.retailerListing.findUnique({ where: { id } });
  if (!l || l.status === "REMOVED") return NextResponse.redirect(new URL("/running-shoes", req.url));
  const dest = l.affiliateUrl ?? l.url;
  const ip = clientIp(req);
  const rl = await rateLimit(`go:${ip}`, 60, 60);
  if (rl.allowed && !/bot|crawler|spider|preview/i.test(req.headers.get("user-agent") ?? "")) {
    const user = await getCurrentUser();
    const ref = req.headers.get("referer");
    await prisma.affiliateClick.create({ data: { listingId: l.id, retailerId: l.retailerId, generationId: l.generationId, userId: user?.id, ipHash: hashIp(ip), referrerPath: ref ? new URL(ref).pathname.slice(0, 200) : null } });
  }
  return NextResponse.redirect(dest, { status: 302, headers: { "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer-when-downgrade" } });
}
