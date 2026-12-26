import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";

async function unsubscribe(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const sub = token ? await prisma.newsletterSubscriber.findUnique({ where: { unsubscribeToken: token } }) : null;
  if (sub) await prisma.newsletterSubscriber.update({ where: { id: sub.id }, data: { status: "UNSUBSCRIBED", unsubscribedAt: new Date() } });
  return sub;
}
export async function GET(req: Request) {
  const sub = await unsubscribe(req);
  return NextResponse.redirect(`${appUrl()}/newsletter?status=${sub ? "unsubscribed" : "invalid"}`);
}
/** RFC 8058 one-click unsubscribe */
export async function POST(req: Request) {
  await unsubscribe(req);
  return new Response(null, { status: 204 });
}
