"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollProgress } from "./motion";
import { Icon } from "./icons";
import { useSession } from "./session";

export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <>
      <ScrollProgress />
      <header className={`sticky top-0 z-40 transition-all duration-500 ${scrolled ? "border-b border-line/70 bg-bg/90 sm:bg-bg/75 shadow-[0_10px_40px_-24px_rgb(14_80_140/0.35)] backdrop-blur-2xl" : "border-b border-transparent bg-transparent"}`}>
        <div className={`container-x flex items-center gap-4 transition-all duration-500 ${scrolled ? "h-14" : "h-[72px]"}`}>{children}</div>
      </header>
    </>
  );
}

export function NavLinks({ nav }: { nav: { href: string; label: string }[] }) {
  const path = usePathname();
  const [hover, setHover] = useState<string | null>(null);
  const active = nav.find((n) => path === n.href || path.startsWith(`${n.href}/`))?.href ?? null;
  const shown = hover ?? active;
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  useEffect(() => {
    const el = shown ? navRef.current?.querySelector<HTMLElement>(`a[href="${shown}"]`) : null;
    setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
  }, [shown]);
  return (
    <nav ref={navRef} aria-label="Main" className="relative ml-4 hidden items-center xl:flex" onPointerLeave={() => setHover(null)}>
      <span aria-hidden className="absolute inset-y-0 -z-10 my-auto h-[32px] rounded-full bg-accent-soft transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ width: pill?.width ?? 0, transform: `translateX(${pill?.left ?? 0}px)`, opacity: pill ? 1 : 0 }} />
      {nav.map((n) => (
        <Link key={n.href} href={n.href} onPointerEnter={() => setHover(n.href)} aria-current={active === n.href ? "page" : undefined} className={`relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-[14px] font-medium transition-colors ${active === n.href ? "text-accent" : "text-ink/70 hover:text-ink"}`}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

/** Avatar / notifications / Sign in — filled in from the browser session. */
export function HeaderUser() {
  const { loaded, user } = useSession();
  if (!loaded) return <span className="hidden h-9 w-[68px] sm:inline-block" aria-hidden />;
  if (!user) return <Link href="/login" className="hidden whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition hover:bg-accent-soft sm:inline-flex">Sign in</Link>;
  return (
    <>
      <Link href="/notifications" className="relative grid h-9 w-9 place-items-center rounded-full text-ink/70 transition hover:bg-accent-soft hover:text-accent" aria-label={`Notifications${user.unread ? `, ${user.unread} unread` : ""}`}>
        <Icon.Bell />
        {user.unread > 0 && <span className="animate-pulse-ring absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-ink">{user.unread > 9 ? "9+" : user.unread}</span>}
      </Link>
      {user.isAdmin && <Link href="/admin" className="btn-ghost btn-sm hidden lg:inline-flex">Admin</Link>}
      <Link href="/profile" className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-accent-bright to-accent text-sm font-bold text-white shadow-glow" aria-label="Your profile">{user.initial}</Link>
    </>
  );
}
