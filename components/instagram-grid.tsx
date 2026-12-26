import Link from "next/link";
import type { latestPosts } from "@/lib/instagram";

type Post = Awaited<ReturnType<typeof latestPosts>>[number];

export function InstagramGlyph({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

/** Posts mirrored from I’m a Runner’s Instagram. Image opens the original post; shoe chips open I’m a Runner pages. */
export function InstagramGrid({ posts, compact = false }: { posts: Post[]; compact?: boolean }) {
  return (
    <div className={`grid gap-4 ${compact ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4"}`}>
      {posts.map((p) => (
        <article key={p.id} className="group card overflow-hidden">
          <a href={p.permalink} target="_blank" rel="noopener noreferrer" className="relative block aspect-square overflow-hidden" aria-label={`Open this post on Instagram${p.caption ? `: ${p.caption.slice(0, 80)}` : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.imageUrl!} alt={p.caption ? p.caption.slice(0, 120) : "I’m a Runner on Instagram"} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#031627]/85 via-[#031627]/20 to-transparent p-4 text-white opacity-0 transition duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
              {p.caption && <p className="line-clamp-4 text-[13px] leading-snug">{p.caption}</p>}
            </div>
            <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/85 text-ink backdrop-blur">
              {p.mediaType === "VIDEO" ? <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg> : <InstagramGlyph size={15} />}
            </span>
          </a>
          <div className="flex min-h-[44px] flex-wrap items-center gap-1.5 px-3 py-2.5 text-xs">
            <span className="text-muted">{fmt.format(p.postedAt)}</span>
            {p.shoes.slice(0, 2).map((s) => (
              <Link key={s.generationId} href={`/shoe/${s.generation.slug}`} className="rounded-full bg-accent-soft px-2.5 py-1 font-semibold text-accent transition hover:bg-accent hover:text-white">{s.generation.name}</Link>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
