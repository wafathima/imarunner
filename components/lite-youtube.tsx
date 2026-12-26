"use client";
import { useState } from "react";
import { Icon } from "./icons";

/** Click-to-load YouTube (privacy-enhanced domain). No third-party requests until the user presses play. */
export function LiteYouTube({ id, title, creator }: { id: string; title: string; creator?: string | null }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="group card overflow-hidden">
      <div className="relative aspect-video bg-ink">
        {on ? (
          <iframe className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        ) : (
          <button type="button" onClick={() => setOn(true)} className="absolute inset-0 h-full w-full" aria-label={`Play video: ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105 group-hover:opacity-100" loading="lazy" />
            <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-white shadow-glow transition duration-300 group-hover:scale-110"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg></span>
          </button>
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-2 p-3 text-sm"><span className="line-clamp-1 font-medium">{title}</span>{creator && <span className="shrink-0 text-xs text-muted">{creator}</span>}</figcaption>
      <span className="sr-only"><Icon.Image /></span>
    </figure>
  );
}
