import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { AccountNav } from "@/components/account-nav";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  return (
    <div className="container-x py-10">
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ink font-display text-2xl font-bold text-bg">{(u.name ?? u.email)[0].toUpperCase()}</span>
        <div><p className="font-display text-2xl font-bold">{u.name ?? "Runner"}</p><p className="text-sm text-muted">{u.email}</p></div>
        {!u.emailVerified && <Link href="/profile#verify" className="ml-auto rounded-full bg-warn/10 px-3 py-1.5 text-xs font-semibold text-warn">Email not verified</Link>}
      </div>
      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <AccountNav />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
