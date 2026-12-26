"use client";
/**
 * Lightweight SVG charts. Rules: one y-axis, 2px lines, recessive grid, crosshair tooltip,
 * legend for ≥2 series, table view for accessibility, colour follows the entity (fixed slot).
 */
import { useMemo, useRef, useState } from "react";

const SERIES = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s6)", "var(--s7)", "var(--s8)"];

export interface Series {
  key: string;
  name: string;
  slot: number; // fixed colour slot for this entity
  points: { t: number; v: number }[];
}

function niceTicks(min: number, max: number, count = 4) {
  if (min === max) { min = min * 0.9; max = max * 1.1 || 1; }
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(v);
  return { lo, hi, ticks };
}

export function LineChart({ series, height = 280, format = (v: number) => String(v), step = false, title, yLabel }: { series: Series[]; height?: number; format?: (v: number) => string; step?: boolean; title: string; yLabel?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const ref = useRef<SVGSVGElement>(null);
  const W = 720, H = height, P = { l: 64, r: 16, t: 16, b: 32 };
  const all = series.flatMap((s) => s.points);
  const { tMin, tMax, y } = useMemo(() => {
    const ts = all.map((p) => p.t), vs = all.map((p) => p.v);
    const tMin = Math.min(...ts), tMax = Math.max(...ts, tMin + 86400_000);
    return { tMin, tMax, y: niceTicks(Math.min(...vs), Math.max(...vs)) };
  }, [all]);
  if (!all.length) return null;
  const x = (t: number) => P.l + ((t - tMin) / (tMax - tMin)) * (W - P.l - P.r);
  const yy = (v: number) => P.t + (1 - (v - y.lo) / (y.hi - y.lo || 1)) * (H - P.t - P.b);
  const path = (pts: Series["points"]) => {
    const s = [...pts].sort((a, b) => a.t - b.t);
    return s.map((p, i) => (i === 0 ? `M${x(p.t)},${yy(p.v)}` : step ? `H${x(p.t)}V${yy(p.v)}` : `L${x(p.t)},${yy(p.v)}`)).join("") + (step && s.length ? `H${x(tMax)}` : "");
  };
  const valueAt = (s: Series, t: number) => { const before = s.points.filter((p) => p.t <= t).sort((a, b) => b.t - a.t)[0]; return before?.v ?? null; };
  const fmtDate = (t: number) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const xTicks = Array.from({ length: 5 }, (_, i) => tMin + ((tMax - tMin) * i) / 4);
  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const t = tMin + ((px - P.l) / (W - P.l - P.r)) * (tMax - tMin);
    setHover(Math.max(tMin, Math.min(tMax, t)));
  };
  return (
    <figure>
      <figcaption className="sr-only">{title}</figcaption>
      {series.length >= 2 && (
        <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legend">
          {series.map((s) => <span key={s.key} className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: SERIES[s.slot % 8] }} />{s.name}</span>)}
        </div>
      )}
      <div className="relative">
        <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-none select-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label={title}>
          {y.ticks.map((v) => (
            <g key={v}>
              <line x1={P.l} x2={W - P.r} y1={yy(v)} y2={yy(v)} stroke="rgb(var(--line))" strokeWidth="1" />
              <text x={P.l - 8} y={yy(v)} dy="0.32em" textAnchor="end" fontSize="11" fill="rgb(var(--muted))">{format(v)}</text>
            </g>
          ))}
          {xTicks.map((t, i) => <text key={i} x={x(t)} y={H - 8} textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"} fontSize="11" fill="rgb(var(--muted))">{fmtDate(t)}</text>)}
          {yLabel && <text x={12} y={P.t} fontSize="11" fill="rgb(var(--muted))">{yLabel}</text>}
          {series.map((s) => (
            <g key={s.key}>
              <path d={path(s.points)} fill="none" stroke={SERIES[s.slot % 8]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {s.points.map((p, i) => <circle key={i} cx={x(p.t)} cy={yy(p.v)} r="3" fill={SERIES[s.slot % 8]} stroke="rgb(var(--surface))" strokeWidth="2" />)}
            </g>
          ))}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="rgb(var(--muted))" strokeDasharray="3 3" />}
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-lift" style={{ left: `clamp(0px, calc(${(x(hover) / W) * 100}% - 70px), calc(100% - 160px))` }}>
            <p className="mb-1 font-semibold">{fmtDate(hover)}</p>
            {series.map((s) => { const v = valueAt(s, hover); return v === null ? null : <p key={s.key} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: SERIES[s.slot % 8] }} /><span className="text-muted">{s.name}</span><span className="ml-auto font-semibold tabular-nums">{format(v)}</span></p>; })}
          </div>
        )}
      </div>
      <button type="button" onClick={() => setShowTable((v) => !v)} className="mt-2 text-xs text-muted underline-offset-4 hover:underline">{showTable ? "Hide" : "Show"} data table</button>
      {showTable && (
        <div className="mt-2 max-h-64 overflow-auto rounded-xl border border-line">
          <table className="table-x"><thead><tr><th>Date</th><th>Series</th><th className="text-right">Value</th></tr></thead>
            <tbody>{series.flatMap((s) => s.points.map((p) => ({ s, p }))).sort((a, b) => b.p.t - a.p.t).map(({ s, p }, i) => <tr key={i}><td>{new Date(p.t).toLocaleString("en-IN")}</td><td>{s.name}</td><td className="text-right tabular-nums">{format(p.v)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </figure>
  );
}

export function BarList({ data, format = (v: number) => v.toLocaleString("en-IN"), title }: { data: { label: string; value: number; href?: string }[]; format?: (v: number) => string; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length) return <p className="py-6 text-center text-sm text-muted">No data recorded yet.</p>;
  return (
    <figure>
      <figcaption className="sr-only">{title}</figcaption>
      <ul className="space-y-2.5">
        {data.map((d) => (
          <li key={d.label} className="group" title={`${d.label}: ${format(d.value)}`}>
            <div className="mb-1 flex justify-between text-xs"><span className="truncate pr-2">{d.label}</span><span className="font-semibold tabular-nums">{format(d.value)}</span></div>
            <div className="h-2 rounded-full bg-elevated"><div className="h-2 rounded-r-[4px] rounded-l-full transition-all group-hover:brightness-110" style={{ width: `${(d.value / max) * 100}%`, background: SERIES[0] }} /></div>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Daily counts as thin columns (single series → no legend; title names it). */
export function ColumnChart({ data, title, height = 160 }: { data: { label: string; value: number }[]; title: string; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length) return <p className="py-6 text-center text-sm text-muted">No data recorded yet.</p>;
  return (
    <figure className="relative">
      <figcaption className="sr-only">{title}</figcaption>
      <div className="flex items-end gap-[2px]" style={{ height }} role="img" aria-label={title}>
        {data.map((d, i) => (
          <div key={i} className="flex h-full flex-1 items-end" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <div className="w-full rounded-t-[4px]" style={{ height: `${Math.max(d.value ? 3 : 0, (d.value / max) * 100)}%`, background: SERIES[0], opacity: hover === null || hover === i ? 1 : 0.5 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted"><span>{data[0]?.label}</span><span>{data[data.length - 1]?.label}</span></div>
      {hover !== null && <div className="pointer-events-none absolute -top-2 right-0 rounded-lg border border-line bg-surface px-2 py-1 text-xs shadow-card">{data[hover].label}: <b>{data[hover].value.toLocaleString("en-IN")}</b></div>}
    </figure>
  );
}
