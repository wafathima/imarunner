import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "../db";
import { hashIp, randomToken, sha256 } from "../crypto";
import { can, type PermissionKey } from "./permissions";

export const SESSION_COOKIE = "rs_session";
const SESSION_DAYS = 30;

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  permissions: string[];
  emailVerified: boolean;
}

export async function createSession(userId: string) {
  const token = randomToken(32);
  const h = await headers();
  await prisma.session.create({
    data: {
      id: sha256(token),
      userId,
      expiresAt: new Date(Date.now() + SESSION_DAYS * 86400_000),
      ipHash: hashIp(h.get("x-forwarded-for")?.split(",")[0]?.trim()),
      userAgent: h.get("user-agent")?.slice(0, 250) ?? null,
    },
  });
  await prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { id: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { id: sha256(token) },
    include: { user: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
  });
  if (!session || session.expiresAt < new Date() || session.user.disabledAt || session.user.deletedAt) return null;
  const u = session.user;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role.key,
    permissions: u.role.permissions.map((rp) => rp.permission.key),
    emailVerified: !!u.emailVerifiedAt,
  };
});

export async function requireUser(next = "/login"): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u) redirect(`${next}?next=${encodeURIComponent((await headers()).get("x-pathname") ?? "/")}`);
  return u;
}

/** For admin pages: redirects anonymous users to login, renders 403 for missing permission. */
export async function requirePermission(p: PermissionKey): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent((await headers()).get("x-pathname") ?? "/admin")}`);
  if (!can(u.permissions, "admin.access") || !can(u.permissions, p)) redirect("/admin/forbidden");
  return u;
}
