"use client";
/** Client-safe compact retailer links (no env access; the redirect adds affiliate tags server-side). */
const R = [["amazon-in", "Amazon", "#ff9900"], ["flipkart", "Flipkart", "#2874f0"], ["myntra", "Myntra", "#ff3f6c"]] as const;
export function WhereToBuyClient({ slug, name }: { slug: string; name: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
      <span className="mr-1 text-xs font-semibold text-muted">Check price:</span>
      {R.map(([s, l, c]) => (
        <a key={s} href={`/go/r/${s}?g=${slug}`} target="_blank" rel="sponsored nofollow noopener" aria-label={`Check ${name} on ${l}`} className="chip !py-1.5"><span className="h-2 w-2 rounded-full" style={{ background: c }} />{l}</a>
      ))}
    </div>
  );
}
