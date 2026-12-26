import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { ChangePassword, DeleteAccount, NotificationPrefs } from "@/components/account-forms";
import { PublicProfileForm } from "@/components/public-profile-form";
export const metadata = { title: "Settings & privacy", robots: { index: false } };
export default async function Settings() {
  const u = await requireUser();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id }, include: { profile: true } });
  const p = user.profile;
  const approvedReviews = await prisma.review.count({ where: { userId: u.id, status: "APPROVED", deletedAt: null } });
  return (
    <div className="space-y-10">
      <section><h1 className="mb-4 text-2xl font-bold">Runner profile</h1>
        <PublicProfileForm initial={{ enabled: !!p?.publicProfile, handle: p?.publicHandle ?? null, displayName: p?.displayName ?? "", publicBio: p?.publicBio ?? "", city: p?.city ?? "", approvedReviews }} />
      </section>
      <section><h2 className="mb-4 text-2xl font-bold">Notification preferences</h2>
        <NotificationPrefs initial={{ notifyEmail: p?.notifyEmail ?? true, notifyPriceDrops: p?.notifyPriceDrops ?? true, notifyNewReleases: p?.notifyNewReleases ?? true, notifyWishlist: p?.notifyWishlist ?? true, marketing: !!p?.marketingConsentAt }} />
      </section>
      <section id="password" className="scroll-mt-24"><h2 className="mb-4 text-2xl font-bold">Password</h2><div className="card p-5"><ChangePassword hasPassword={!!user.passwordHash} /></div></section>
      <section><h2 className="mb-2 text-xl font-bold">Your data</h2><p className="mb-4 text-sm text-muted">Under India's DPDP Act you can access and erase your personal data at any time.</p>
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="font-medium">Download my data</p><p className="text-xs text-muted">A JSON export of your account, activity and preferences.</p></div><a href="/api/me/export" className="btn-ghost btn-sm" download>Download JSON</a></div>
      </section>
      <section><h2 className="mb-4 text-xl font-bold text-bad">Delete account</h2><div className="card p-5"><DeleteAccount hasPassword={!!user.passwordHash} /></div></section>
    </div>
  );
}
