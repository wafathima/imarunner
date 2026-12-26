import type { Metadata } from "next";
import { BRAND, LogoMark, Wordmark } from "@/components/logo";
import { PageHeader } from "@/components/ui";
import { appUrl } from "@/lib/env";
import { jsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Brand kit: logo, colours & taglines",
  description: "The I’m a Runner brand kit: the runner logo mark, wordmark, taglines, colours and downloadable logo files for press and partners.",
  alternates: { canonical: "/brand-kit" },
};

const COLOURS = [
  { name: "Sky", hex: "#38BDF8", use: "Highlights, glow, track lines" },
  { name: "Stride Blue", hex: "#0284C7", use: "Primary brand colour, “Runner”" },
  { name: "Deep Lane", hex: "#075985", use: "Gradient base, depth" },
  { name: "Sunrise", hex: "#F97316", use: "The head and apostrophe: energy" },
  { name: "Ink", hex: "#0B1220", use: "Text and dark surfaces" },
  { name: "Mist", hex: "#F0F9FF", use: "Light backgrounds" },
];

const TAGS = [
  { t: BRAND.tagline, n: "Primary tagline. Used with the logo, on share images and the home page." },
  { t: BRAND.promise, n: "Brand promise. Footer, social bios and print." },
  { t: "Every spec sourced. Every price verified.", n: "Trust line. Comparison and price pages." },
  { t: "Run your own race.", n: "Short sign-off. Social posts and newsletters." },
];

export default function BrandKit() {
  return (
    <div className="container-x py-12">
      <script {...jsonLd({ "@context": "https://schema.org", "@type": "Organization", name: BRAND.name, url: appUrl(), logo: `${appUrl()}/brand/logo-512.png`, slogan: BRAND.tagline })} />
      <PageHeader eyebrow="Brand kit" title="I’m a Runner" subtitle="One runner, mid-stride, leaning into the next kilometre. The orange sun is the runner’s head and the dot of the “i”: every run starts with you." />

      <section className="mt-10 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="card group relative grid place-items-center overflow-hidden p-10 sm:p-14">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent-bright/20 blur-3xl" />
          <div className="relative flex flex-col items-center gap-6 sm:flex-row">
            <LogoMark id="bk1" className="h-28 w-28 drop-shadow-[0_18px_30px_rgb(2_132_199/0.45)] sm:h-32 sm:w-32" title="I’m a Runner logo mark" />
            <div className="text-center sm:text-left">
              <Wordmark className="text-5xl sm:text-6xl" />
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted">{BRAND.tagline}</p>
            </div>
          </div>
          <p className="relative mt-8 text-xs text-muted">Hover the logo to see it run.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <div className="card grid place-items-center gap-3 bg-[#0b1220] p-8 text-white">
            <LogoMark id="bk2" className="lm-run h-20 w-20" />
            <p className="font-display text-2xl font-extrabold tracking-tight"><span className="font-semibold text-white/85">I<span className="text-[#fb923c]">’</span>m a </span><span className="text-[#38bdf8]">Runner</span></p>
          </div>
          <div className="card flex items-center justify-center gap-6 p-8">
            {[64, 40, 24, 16].map((px, i) => <span key={px} className="inline-grid shrink-0" style={{ width: px, height: px }}><LogoMark id={`bk-s${i}`} animated={false} title={`Logo at ${px}px`} /></span>)}
          </div>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-bold">Brand tags</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {TAGS.map((x) => (
            <div key={x.t} className="card p-6">
              <p className="font-display text-2xl font-extrabold tracking-tight">{x.t}</p>
              <p className="mt-2 text-sm text-muted">{x.n}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-bold">Colours</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {COLOURS.map((c) => (
            <div key={c.hex} className="card overflow-hidden">
              <div className="h-20 border-b border-line" style={{ background: c.hex }} />
              <div className="p-4"><p className="font-semibold">{c.name}</p><p className="font-mono text-xs text-muted">{c.hex}</p><p className="mt-1 text-xs text-muted">{c.use}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14 grid gap-5 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display text-2xl font-bold">Using the logo</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] text-muted">
            <li>Keep clear space around the mark of at least a quarter of its width.</li>
            <li>Don’t recolour the runner, stretch the mark or remove the orange head.</li>
            <li>Smallest size: 16px for the mark, 96px wide for the full logo.</li>
            <li>Write the name as “I’m a Runner”: capital I, capital R.</li>
          </ul>
        </div>
        <div className="card p-6">
          <h2 className="font-display text-2xl font-bold">Downloads</h2>
          <ul className="mt-4 space-y-2 text-[15px]">
            <li><a className="link" href="/brand/logo-mark.svg" download>Logo mark (SVG)</a></li>
            <li><a className="link" href="/brand/logo-512.png" download>Logo mark, 512px (PNG)</a></li>
            <li><a className="link" href="/brand/logo-maskable-512.png" download>App icon, square (PNG)</a></li>
            <li><a className="link" href="/brand/instagram/profile-picture-1080.jpg" download>Instagram profile picture</a></li>
            <li className="text-muted">Instagram highlight covers: {["shoes", "deals", "compare", "guides", "new"].map((h, i) => <span key={h}>{i ? ", " : ""}<a className="link" href={`/brand/instagram/highlight-${h}.jpg`} download>{h}</a></span>)}</li>
            <li><a className="link" href="/brand/instagram/post-tagline-1080.jpg" download>Tagline post</a> · <a className="link" href="/brand/instagram/post-shoe-template-1080x1350.jpg" download>Shoe post template</a> · <a className="link" href="/brand/instagram/story-template-1080x1920.jpg" download>Story template</a></li>
          </ul>
        </div>
      </section>
    </div>
  );
}
