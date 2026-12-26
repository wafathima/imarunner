import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { brandStoreUrl } from "@/lib/affiliate";
import { getCurrentUser } from "@/lib/auth/session";
import { hashIp } from "@/lib/crypto";
import { clientIp } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

/** GET /go/b/:brand?g=<generation slug> — tracked link to the brand's official store. */
export async function GET(req: Request, { params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  const slug = new URL(req.url).searchParams.get("g");
  const b = await prisma.brand.findUnique({ where: { slug: brand } });
  const gen = slug ? await prisma.shoeGeneration.findFirst({ where: { slug, publishStatus: "PUBLISHED", deletedAt: null } }) : null;
  const dest = b ? brandStoreUrl(b.slug, b.officialUrl, gen ? gen.name : "running shoes") : null;
  if (!b || !dest) return NextResponse.redirect(new URL("/brands", req.url));
  const ip = clientIp(req);
  if ((await rateLimit(`go:${ip}`, 60, 60)).allowed && !/bot|crawler|spider|preview/i.test(req.headers.get("user-agent") ?? "")) {
    const store = await prisma.retailer.upsert({ where: { slug: `${b.slug}-official` }, create: { slug: `${b.slug}-official`, name: `${b.name} (official store)`, websiteUrl: b.officialUrl ?? dest, allowedDomains: [new URL(b.officialUrl ?? dest).hostname.replace(/^www\./, "")], affiliateProgram: "Brand store / network" }, update: {} });
    const user = await getCurrentUser();
    await prisma.affiliateClick.create({ data: { kind: "brand", retailerId: store.id, generationId: gen?.id, userId: user?.id, ipHash: hashIp(ip), referrerPath: req.headers.get("referer") ? new URL(req.headers.get("referer")!).pathname.slice(0, 200) : null } });
  }
  return NextResponse.redirect(dest, { status: 302, headers: { "X-Robots-Tag": "noindex, nofollow" } });
}
