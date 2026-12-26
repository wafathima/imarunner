import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { affiliateSearchUrl } from "@/lib/affiliate";
import { getCurrentUser } from "@/lib/auth/session";
import { hashIp } from "@/lib/crypto";
import { clientIp } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

/** GET /go/r/:retailer?g=<generation slug> — tracked affiliate search deep link. */
export async function GET(req: Request, { params }: { params: Promise<{ retailer: string }> }) {
  const { retailer } = await params;
  const slug = new URL(req.url).searchParams.get("g") ?? "";
  const gen = slug ? await prisma.shoeGeneration.findFirst({ where: { slug, publishStatus: "PUBLISHED", deletedAt: null } }) : null;
  const r = await prisma.retailer.findUnique({ where: { slug: retailer } });
  const dest = gen && r ? affiliateSearchUrl(retailer, gen.fullName) : null;
  if (!gen || !r || !dest) return NextResponse.redirect(new URL("/running-shoes", req.url));
  const ip = clientIp(req);
  if ((await rateLimit(`go:${ip}`, 60, 60)).allowed && !/bot|crawler|spider|preview/i.test(req.headers.get("user-agent") ?? "")) {
    const user = await getCurrentUser();
    const ref = req.headers.get("referer");
    await prisma.affiliateClick.create({ data: { kind: "search", retailerId: r.id, generationId: gen.id, userId: user?.id, ipHash: hashIp(ip), referrerPath: ref ? new URL(ref).pathname.slice(0, 200) : null } });
  }
  return NextResponse.redirect(dest, { status: 302, headers: { "X-Robots-Tag": "noindex, nofollow" } });
}
