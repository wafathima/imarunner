import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

type Card = { eyebrow: string; title: string; subtitle?: string; facts?: string[]; accent?: string | null };

/** Branded 1200×630 social preview card (WhatsApp, X, LinkedIn, Facebook, Google Discover). */
export function ogCard({ eyebrow, title, subtitle, facts = [], accent }: Card) {
  const a = accent && /^#[0-9a-f]{6}$/i.test(accent) ? accent : "#0284c7";
  const size = title.length > 48 ? 64 : title.length > 30 ? 76 : 90;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 55%, #bae6fd 100%)", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="68" height="68" viewBox="0 0 48 48">
            <defs>
              <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset=".55" stopColor="#0284c7" /><stop offset="1" stopColor="#075985" /></linearGradient>
              <linearGradient id="sun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdba74" /><stop offset="1" stopColor="#f97316" /></linearGradient>
            </defs>
            <rect width="48" height="48" rx="13" fill="url(#bg)" />
            <path d="M3 40.5C14 35 34 35 45 40.5" fill="none" stroke="#7dd3fc" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
            <path d="M5.5 19h6M4 25h6" fill="none" stroke="#e0f2fe" strokeOpacity=".75" strokeWidth="2" strokeLinecap="round" />
            <path d="M27.2 17.2 21.6 27.6" fill="none" stroke="#fff" strokeWidth="4.8" strokeLinecap="round" />
            <path d="M21.6 27.6 29.6 30.2 28.2 38.4 31.4 39M21.6 27.6 16.6 33.4 10.4 31.2" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M26.2 19.2 32.4 22.4 36.6 18M25.8 19.4 19.8 20.6 16.6 24.6" fill="none" stroke="#fff" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="31" cy="10.6" r="4.3" fill="url(#sun)" />
          </svg>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 800, letterSpacing: -1.5, color: "#0b1220" }}><span style={{ display: "flex", fontWeight: 600, color: "#1e293b" }}>I<span style={{ color: "#ea580c" }}>’</span>m a&nbsp;</span><span style={{ color: "#0284c7" }}>Runner</span></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700, textTransform: "uppercase", letterSpacing: 3, color: a }}>{eyebrow}</div>
          <div style={{ display: "flex", marginTop: 14, fontSize: size, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3, color: "#0b1220" }}>{title}</div>
          {subtitle && <div style={{ display: "flex", marginTop: 20, fontSize: 32, color: "#334155" }}>{subtitle}</div>}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 14 }}>
            {facts.slice(0, 4).map((f) => <div key={f} style={{ display: "flex", padding: "12px 22px", borderRadius: 999, background: "rgba(255,255,255,0.85)", border: "2px solid rgba(2,132,199,0.25)", fontSize: 26, fontWeight: 700, color: "#0b1220" }}>{f}</div>)}
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#475569" }}>Every runner. Every shoe. Every stride.</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
