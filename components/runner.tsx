import type { CSSProperties } from "react";

/**
 * "Pace" — I’m a Runner’s runner mascot. Drawn to match the logo: sunrise-orange head, sky-blue kit, track arc. Pure SVG + CSS keyframes (no JS), so it renders
 * on the server, costs nothing, and stops moving when the user prefers reduced motion.
 */
type Limb = CSSProperties & { "--a": string; "--b": string };
const limb = (ox: number, oy: number, a: string, b: string, delay = 0, dur = 0.72): Limb => ({
  transformOrigin: `${ox}px ${oy}px`, animation: `stride ${dur}s cubic-bezier(.45,0,.55,1) ${delay}s infinite`, "--a": a, "--b": b,
});

export function Runner({ className, size = 140, label = "Pace, the I’m a Runner mascot, jogging" }: { className?: string; size?: number; label?: string }) {
  return (
    <svg viewBox="0 0 120 150" width={size} height={size * 1.25} className={className} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true, focusable: "false" })}>
      <defs>
        <linearGradient id="pace-shirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#0284c7" /></linearGradient>
        <linearGradient id="pace-sun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdba74" /><stop offset="1" stopColor="#f97316" /></linearGradient>
        <linearGradient id="pace-shoe" x1="0" x2="1"><stop offset="0" stopColor="#0284c7" /><stop offset="1" stopColor="#7dd3fc" /></linearGradient>
      </defs>
      {/* speed lines */}
      <g stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" opacity=".8">
        <path className="route-dash" d="M4 60h22" /><path className="route-dash" d="M10 80h16" style={{ animationDelay: "-.4s" }} /><path className="route-dash" d="M2 100h20" style={{ animationDelay: "-.8s" }} />
      </g>
      <path d="M18 146C40 136 82 136 104 146" fill="none" stroke="#7dd3fc" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
      <g style={{ animation: "bob .36s ease-in-out infinite" }} stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* back arm */}
        <g style={limb(64, 44, "45deg", "-40deg")} opacity=".5"><path d="M64 44 62 62" /><path d="M62 62 72 70" /></g>
        {/* back leg */}
        <g style={limb(58, 80, "-32deg", "34deg")} opacity=".5">
          <path d="M58 80 58 106" />
          <g style={limb(58, 106, "70deg", "10deg")}><path d="M58 106 58 128" /><path d="M58 129 68 130" stroke="url(#pace-shoe)" strokeWidth="8" /></g>
        </g>
        {/* torso + head */}
        <path d="M67 34 66 42" />
        <path d="M66 42 58 80" stroke="url(#pace-shirt)" strokeWidth="13" />
        <circle cx="70" cy="24" r="14" fill="#f97316" opacity=".18" stroke="none" />
        <circle cx="70" cy="24" r="10" fill="url(#pace-sun)" stroke="none" />
        {/* front leg */}
        <g style={limb(58, 80, "34deg", "-32deg")}>
          <path d="M58 80 58 106" />
          <g style={limb(58, 106, "10deg", "70deg")}><path d="M58 106 58 128" /><path d="M58 129 68 130" stroke="url(#pace-shoe)" strokeWidth="8" /></g>
        </g>
        {/* front arm */}
        <g style={limb(64, 44, "-40deg", "45deg")}><path d="M64 44 62 62" /><path d="M62 62 72 70" /></g>
      </g>
    </svg>
  );
}
