import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formatINR } from "@/lib/format";
import { CancelAlert, ProfileForm, ResendVerification } from "@/components/account-forms";
import { EmptyState, StatusPill } from "@/components/ui";
export const metadata = { title: "Your profile", robots: { index: false } };

export default async function Profile({ searchParams }: { searchParams: Promise<{ verified?: string; welcome?: string }> }) {
  const sp = await searchParams;
  const u = await requireUser();
  const [user, brands, alerts] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: u.id }, include: { profile: true } }),
    prisma.brand.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.priceAlert.findMany({ where: { userId: u.id, status: { not: "CANCELLED" } }, include: { generation: true }, orderBy: { createdAt: "desc" } }),
  ]);
  const p = user.profile;
  return (
    <div className="space-y-8">
      {sp.welcome && <div className="card border-accent/30 p-5"><p className="font-semibold">Welcome to I’m a Runner! 👟</p><p className="text-sm text-muted">We've sent a verification link to {u.email}. Verify to enable price alerts and reviews.</p></div>}
      {sp.verified === "1" && <p className="rounded-xl bg-good/10 px-4 py-2 text-sm text-good">Email verified — thanks!</p>}
      {sp.verified === "0" && <p className="rounded-xl bg-bad/10 px-4 py-2 text-sm text-bad">That verification link is invalid or expired.</p>}
      {!u.emailVerified && <div id="verify" className="card flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="font-semibold">Verify your email</p><p className="text-sm text-muted">Required for reviews and email notifications.</p></div><ResendVerification /></div>}
      <section><h1 className="mb-4 text-2xl font-bold">Profile</h1>
        <ProfileForm brands={brands} initial={{ name: user.name ?? "", displayName: p?.displayName ?? "", bio: p?.bio ?? "", runningExperience: p?.runningExperience ?? "", weeklyKm: p?.weeklyKm?.toString() ?? "", shoeSizeUk: p?.shoeSizeUk?.toString() ?? "", favouriteBrandIds: p?.favouriteBrandIds ?? [] }} />
      </section>
      <section id="alerts">
        <h2 className="mb-4 text-xl font-bold">Price alerts</h2>
        {alerts.length ? (
          <ul className="card divide-y divide-line">{alerts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
              <div><Link href={`/shoe/${a.generation.slug}`} className="font-semibold hover:text-accent">{a.generation.fullName}</Link><p className="text-xs text-muted">Target {formatINR(Number(a.targetPrice))}{a.size ? ` · ${a.size}` : ""} · current {a.generation.lowestPrice ? formatINR(Number(a.generation.lowestPrice)) : "no verified price"}</p></div>
              <div className="flex items-center gap-3"><StatusPill status={a.status} text={a.status === "TRIGGERED" ? `Triggered at ${formatINR(Number(a.triggeredPrice))}` : undefined} />{a.status === "ACTIVE" && <CancelAlert id={a.id} />}</div>
            </li>))}</ul>
        ) : <EmptyState icon="🔔" title="No price alerts yet" body="Open any shoe and tap “Price alert” to be notified when a verified listing hits your target." />}
      </section>
    </div>
  );
}
