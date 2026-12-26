import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { appUrl } from "@/lib/env";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const sub = token ? await prisma.newsletterSubscriber.findUnique({ where: { confirmTokenHash: sha256(token) } }) : null;
  if (!sub) return NextResponse.redirect(`${appUrl()}/newsletter?status=invalid`);
  await prisma.newsletterSubscriber.update({ where: { id: sub.id }, data: { status: "CONFIRMED", confirmedAt: new Date(), confirmTokenHash: null } });
  return NextResponse.redirect(`${appUrl()}/newsletter?status=confirmed`);
}
