"use client";
import { useSession } from "./session";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "./use-api";

const LINKS = [["/profile", "Profile"], ["/wishlist", "Wishlist"], ["/saved-comparisons", "Saved comparisons"], ["/my-reviews", "My reviews"], ["/notifications", "Notifications"], ["/settings", "Settings & privacy"]];

export function AccountNav() {
  const path = usePathname();
  const router = useRouter();
  const session = useSession();
  return (
    <nav aria-label="Account" className="-mx-4 flex gap-1 overflow-x-auto px-4 no-scrollbar lg:mx-0 lg:flex-col lg:px-0">
      {LINKS.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined} className={`shrink-0 rounded-xl px-3 py-2 text-sm font-medium ${path === h ? "bg-ink text-bg" : "hover:bg-elevated"}`}>{l}</Link>)}
      <button onClick={async () => { await api("/api/auth/logout", { method: "POST", body: {} }); session.refresh(); router.push("/"); router.refresh(); }} className="shrink-0 rounded-xl px-3 py-2 text-left text-sm font-medium text-muted hover:bg-elevated">Sign out</button>
    </nav>
  );
}
