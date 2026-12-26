"use client";
import { useState } from "react";
import { Lightbox, type MediaItem } from "./reviews";

/** Photo grid on a public runner profile — only photos from their approved reviews. */
export function RunnerPhotos({ items, name }: { items: (MediaItem & { shoe: { slug: string; fullName: string }; reviewId: string })[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!items.length) return null;
  return (
    <>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {items.map((m, i) => (
          <li key={m.id}>
            <button onClick={() => setOpen(i)} className="group relative block aspect-square w-full overflow-hidden rounded-2xl bg-elevated" aria-label={`Photo of the ${m.shoe.fullName} by ${name}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url!} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-4 text-left text-[11px] font-medium text-white">{m.shoe.fullName}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox items={items.map((m) => ({ ...m, caption: m.caption || m.shoe.fullName }))} start={open} onClose={() => setOpen(null)} label={`Photos by ${name}`} />}
    </>
  );
}
