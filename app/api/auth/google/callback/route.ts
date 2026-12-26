import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { appUrl, googleAuthConfigured } from "@/lib/env";
import { createSession } from "@/lib/auth/session";
import { defaultRoleId } from "@/lib/auth/accounts";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const jar = await cookies();
  const saved = jar.get("rs_oauth")?.value;
  jar.delete("rs_oauth");
  const fail = (r: string) => NextResponse.redirect(`${appUrl()}/login?error=${r}`);
  if (!googleAuthConfigured() || !saved) return fail("oauth");
  const { state, next } = JSON.parse(saved) as { state: string; next: string };
  if (url.searchParams.get("state") !== state || !url.searchParams.get("code")) return fail("oauth_state");
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code: url.searchParams.get("code")!, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: `${appUrl()}/api/auth/google/callback`, grant_type: "authorization_code" }),
  });
  if (!tokenRes.ok) return fail("oauth_token");
  const { access_token } = (await tokenRes.json()) as { access_token: string };
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${access_token}` } });
  if (!infoRes.ok) return fail("oauth_profile");
  const info = (await infoRes.json()) as { sub: string; email: string; email_verified: boolean; name?: string };
  if (!info.email_verified) return fail("oauth_unverified");
  const email = info.email.toLowerCase();
  let user = await prisma.user.findFirst({ where: { OR: [{ googleId: info.sub }, { email }] } });
  if (user?.deletedAt || user?.disabledAt) return fail("account_disabled");
  if (!user) user = await prisma.user.create({ data: { email, name: info.name, googleId: info.sub, emailVerifiedAt: new Date(), roleId: await defaultRoleId(), profile: { create: {} }, wishlists: { create: {} } } });
  else if (!user.googleId) user = await prisma.user.update({ where: { id: user.id }, data: { googleId: info.sub, emailVerifiedAt: user.emailVerifiedAt ?? new Date() } });
  await createSession(user.id);
  return NextResponse.redirect(`${appUrl()}${next}`);
}
