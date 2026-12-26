/**
 * Generated product illustration. I’m a Runner does not display product photography unless it
 * is licensed and attached to the generation (shoe_images). This is an abstract, brand-
 * neutral silhouette whose midsole thickness reflects the recorded stack height.
 */
function hue(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return 188 + (h % 42); // cohesive glacier range: cyan → sky → periwinkle
}

export function ShoeArt({ seed, accent, stackMm, carbon, className, label }: { seed: string; accent?: string | null; stackMm?: number | null; carbon?: boolean; className?: string; label?: string }) {
  const h = hue(seed);
  const t = Math.max(8, Math.min(22, ((stackMm ?? 32) - 18) * 0.6 + 8));
  const up = `hsl(${h} 70% 95%)`;
  const up2 = `hsl(${h} 55% 82%)`;
  const id = `s${h}${Math.round(t)}`;
  const base = 72;
  return (
    <svg viewBox="0 0 200 120" className={className} role="img" aria-label={label ?? "Shoe illustration"}>
      <defs>
        <linearGradient id={`${id}u`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={up} /><stop offset="1" stopColor={up2} /></linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor={`hsl(${h} 10% 86%)`} /></linearGradient>
      </defs>
      <ellipse cx="102" cy={base + t + 14} rx="80" ry="5" fill="rgb(2 132 199 / 0.13)" />
      <path d={`M22 ${base} C20 ${base + t * 0.6} 24 ${base + t} 34 ${base + t + 4} L170 ${base + t - 2} C184 ${base + t - 4} 190 ${base + 2} 186 ${base - 2} Z`} fill={`url(#${id}m)`} stroke="rgb(0 0 0 / 0.12)" strokeWidth="0.8" />
      <path d={`M34 ${base + t + 4} L170 ${base + t - 2} C178 ${base + t - 3} 183 ${base + t - 6} 185 ${base + t - 9}`} stroke={accent ?? "#18181b"} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {carbon && <path d={`M40 ${base + t * 0.55} C80 ${base + t * 0.4} 130 ${base + t * 0.5} 178 ${base + 2}`} stroke="#18181b" strokeWidth="1.4" strokeDasharray="3 2" fill="none" opacity="0.7" />}
      <path d={`M24 ${base} C22 ${base - 16} 22 ${base - 26} 30 ${base - 36} C38 ${base - 40} 48 ${base - 36} 56 ${base - 30} C64 ${base - 26} 74 ${base - 28} 82 ${base - 38} L96 ${base - 48} C102 ${base - 51} 108 ${base - 49} 112 ${base - 44} C126 ${base - 30} 150 ${base - 20} 170 ${base - 14} C182 ${base - 11} 188 ${base - 6} 186 ${base - 2} Z`} fill={`url(#${id}u)`} stroke="rgb(0 0 0 / 0.14)" strokeWidth="0.8" />
      <path d={`M40 ${base - 4} C70 ${base - 10} 100 ${base - 26} 132 ${base - 22}`} stroke={accent ?? "#0284c7"} strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.9" />
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={92 + i * 7} cy={base - 42 + i * 4.5} r="1.6" fill="rgb(0 0 0 / 0.35)" />)}
      <path d={`M26 ${base - 30} L22 ${base - 42}`} stroke="rgb(0 0 0 / 0.3)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
