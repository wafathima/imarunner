"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SearchBox } from "./search-box";
import { Icon } from "./icons";
import { useSession } from "./session";

export function MobileMenu({ nav }: { nav: { href: string; label: string }[] }) {
  const { user } = useSession();
  const signedIn = !!user, isAdmin = !!user?.isAdmin;
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  return (
    <>
      <button onClick={() => setOpen(true)} className="grid h-9 w-9 place-items-center rounded-full text-ink/80 transition hover:bg-accent-soft xl:hidden" aria-label="Open menu" aria-expanded={open}><Icon.Menu size={20} /></button>
      {open && (
          <div className="menu-in fixed inset-0 z-[55] overflow-y-auto bg-bg xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent-bright/25 blur-3xl" />
            <div className="container-x flex h-16 items-center justify-between">
              <span className="font-display text-lg font-bold">Menu</span>
              <button onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full border border-line" aria-label="Close menu"><Icon.X /></button>
            </div>
            <div className="container-x relative space-y-6 pb-12">
              <SearchBox />
              <nav className="grid">
                {nav.map((n, i) => (
                  <div key={n.href} className="menu-item-in" style={{ animationDelay: `${0.04 * i}s` }}>
                    <Link href={n.href} className={`flex items-center justify-between border-b border-line/70 py-3.5 font-display text-2xl font-semibold ${path === n.href ? "text-accent" : ""}`}>{n.label}<Icon.Arrow className="text-muted" /></Link>
                  </div>
                ))}
              </nav>
              <div className="flex gap-2">
                {signedIn ? (<><Link href="/profile" className="btn-dark flex-1">Profile</Link><Link href="/wishlist" className="btn-ghost flex-1">Wishlist</Link>{isAdmin && <Link href="/admin" className="btn-ghost flex-1">Admin</Link>}</>) : (<><Link href="/login" className="btn-ghost flex-1">Sign in</Link><Link href="/register" className="btn-primary flex-1">Join free</Link></>)}
              </div>
            </div>
          </div>
        )}
    </>
  );
}
