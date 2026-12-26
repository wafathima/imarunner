import Link from "next/link";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { MobileMenu } from "./mobile-menu";
import { HeaderShell, HeaderUser, NavLinks } from "./header-client";
import { Icon } from "./icons";

export const NAV = [
  { href: "/running-shoes", label: "Shoes" },
  { href: "/find-shoes", label: "Finder" },
  { href: "/compare", label: "Compare" },
  { href: "/brands", label: "Brands" },
  { href: "/deals", label: "Deals" },
  { href: "/vs", label: "Versus" },
  { href: "/best-running-shoes", label: "Best of" },
  { href: "/guides", label: "Guides" },
];

/** Static header — the signed-in parts render in the browser (HeaderUser) so pages stay cacheable. */
export function SiteHeader() {
  return (
    <HeaderShell>
      <Logo />
      <NavLinks nav={NAV} />
      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <Link href="/running-shoes" className="grid h-9 w-9 place-items-center rounded-full text-ink/70 transition hover:bg-accent-soft hover:text-accent" aria-label="Search shoes"><Icon.Search /></Link>
        <Link href="/ai-shoe-advisor" className="btn-primary shine btn-sm hidden md:inline-flex"><Icon.Sparkle size={14} /> AI advisor</Link>
        <ThemeToggle />
        <HeaderUser />
        <MobileMenu nav={[...NAV, { href: "/ai-shoe-advisor", label: "AI advisor" }, { href: "/latest-releases", label: "Latest releases" }, { href: "/quiz", label: "Shoe quizzes" }, { href: "/sales", label: "Sale guides" }, { href: "/older-model-deals", label: "Older model deals" }, { href: "/gear", label: "Running gear" }, { href: "/upcoming-shoes", label: "Upcoming" }, { href: "/price-comparison", label: "Price comparison" }, { href: "/reviews", label: "Reviews" }]} />
      </div>
    </HeaderShell>
  );
}
