import Link from "next/link";
import { Logo } from "./logo";
import { Runner } from "./runner";

const COLS = [
  { title: "Discover", links: [["All running shoes", "/running-shoes"], ["Shoe finder", "/find-shoes"], ["Latest releases", "/latest-releases"], ["Upcoming shoes", "/upcoming-shoes"], ["Best running shoes", "/best-running-shoes"], ["Shoe quizzes", "/quiz"], ["Brands", "/brands"]] },
  { title: "Decide", links: [["Compare shoes", "/compare"], ["AI shoe advisor", "/ai-shoe-advisor"], ["Price comparison", "/price-comparison"], ["Deals & price drops", "/deals"], ["Sale guides", "/sales"], ["Older model deals", "/older-model-deals"], ["Head-to-heads", "/vs"], ["Running gear", "/gear"], ["Guides", "/guides"]] },
  { title: "Company", links: [["About us", "/about"], ["Brand kit", "/brand-kit"], ["Contact", "/contact"], ["Advertise with us", "/advertise"], ["Affiliate disclosure", "/affiliate-disclosure"], ["Privacy policy", "/privacy"], ["Terms", "/terms"]] },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-28 overflow-hidden border-t border-line bg-surface">
      <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[60rem] -translate-x-1/2 rounded-full bg-accent-bright/15 blur-3xl" />
      <div className="container-x relative grid gap-12 py-16 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div>
          <Logo id="ft" tagline />
          <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-muted">Independent running-shoe research for Indian runners. Every spec sourced, every price verified, no paid rankings. Ever.</p>
          <div className="mt-6 flex items-center gap-3 text-ink">
            <Runner size={46} label="" />
            <p className="serif text-xl italic text-ink/80">Every runner. Every shoe. Every stride.</p>
          </div>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="mb-4 text-sm font-semibold">{c.title}</p>
            <ul className="space-y-1 text-[14px]">{c.links.map(([l, h]) => <li key={h}><Link href={h} className="inline-block py-1 text-muted transition hover:translate-x-0.5 hover:text-accent">{l}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="relative border-t border-line">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-muted sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} I’m a Runner · Made for runners in India. Product names and trademarks belong to their owners.</p>
          <p>We may earn a commission from retailer links — it never changes our rankings. <Link href="/affiliate-disclosure" className="link">How we make money</Link></p>
        </div>
      </div>
    </footer>
  );
}
