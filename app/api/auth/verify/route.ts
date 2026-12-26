import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { consumeToken } from "@/lib/auth/accounts";
import { appUrl } from "@/lib/env";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const userId = token ? await consumeToken(token, "EMAIL_VERIFY") : null;
  if (userId) await prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
  return NextResponse.redirect(`${appUrl()}/profile?verified=${userId ? "1" : "0"}`);
}
