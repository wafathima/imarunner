import { Icon } from "./icons";
const R = [["amazon-in", "Amazon", "#ff9900"], ["flipkart", "Flipkart", "#2874f0"], ["myntra", "Myntra", "#ff3f6c"], ["ajio", "AJIO", "#2c4152"], ["tata-cliq", "Tata CLiQ", "#da1c5c"]] as const;
/** Tracked, affiliate-tagged retailer searches for a free-text query (gear, sales). */
export function SearchButtons({ q, only, label }: { q: string; only?: string[]; label?: string }) {
  const list = R.filter(([s]) => !only || only.includes(s));
  return (
    <div className="flex flex-wrap items-center gap-2">
      {label && <span className="text-xs font-semibold text-muted">{label}</span>}
      {list.map(([s, l, c]) => (
        <a key={s} href={`/go/q/${s}?q=${encodeURIComponent(q)}`} target="_blank" rel="sponsored nofollow noopener" className="glow-border chip !px-3.5 !py-2 !text-[13px] font-semibold">
          <span className="h-2 w-2 rounded-full" style={{ background: c }} />{l}<Icon.ArrowUpRight size={13} className="text-muted" />
        </a>
      ))}
    </div>
  );
}
