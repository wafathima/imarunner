import type { Metadata } from "next";
import { appUrl } from "@/lib/env";
import { GEAR } from "@/lib/growth";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { SearchButtons } from "@/components/search-buttons";
import { Stagger } from "@/components/motion";
import { Icon } from "@/components/icons";

export const metadata: Metadata = { title: "Running gear: socks, insoles, watches & more", description: "What to look for in running socks, insoles, GPS watches, shorts, hydration and caps — with links to shop at Indian retailers.", alternates: { canonical: "/gear" } };

export default function Gear() {
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Running gear" }]} />
      <PageHeader eyebrow="Complete your kit" title="The gear that makes good shoes better." subtitle="Short, honest buying notes — then shop the category at your favourite retailer." />
      <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {GEAR.map((g) => (
          <div key={g.slug} id={g.slug} className="card flex h-full flex-col p-6">
            <h2 className="font-display text-2xl font-bold">{g.title}</h2>
            <p className="mt-2 text-sm text-muted">{g.why}</p>
            <ul className="mt-4 flex-1 space-y-1.5 text-sm">{g.look.map((l) => <li key={l} className="flex gap-2"><Icon.Check size={16} className="mt-0.5 shrink-0 text-accent" />{l}</li>)}</ul>
            <div className="mt-5 border-t border-line pt-4"><SearchButtons q={g.query} only={["amazon-in", "flipkart", "myntra"]} /></div>
          </div>
        ))}
      </Stagger>
      <p className="mt-8 text-center text-xs text-muted">Links open retailer search results. We may earn a commission — it never affects what we recommend.</p>
    </div>
  );
}
