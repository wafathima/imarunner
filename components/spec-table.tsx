import type { GenerationDetail } from "@/lib/catalog";
import { label, num } from "@/lib/format";
import { ProvenanceBadge } from "./ui";

const ROWS: Array<[string, string, (s: NonNullable<GenerationDetail["specification"]>) => string | null]> = [
  ["weightGrams", "Weight", (s) => (s.weightGrams ? `${s.weightGrams} g${s.weightReference ? ` (${s.weightReference})` : ""}` : null)],
  ["heelStackMm", "Heel stack height", (s) => (s.heelStackMm ? `${num(s.heelStackMm)} mm` : null)],
  ["forefootStackMm", "Forefoot stack height", (s) => (s.forefootStackMm ? `${num(s.forefootStackMm)} mm` : null)],
  ["dropMm", "Heel-to-toe drop", (s) => (s.dropMm !== null ? `${num(s.dropMm)} mm` : null)],
  ["midsoleTechnology", "Midsole technology", (s) => s.midsoleTechnology],
  ["midsoleMaterial", "Midsole material", (s) => s.midsoleMaterial],
  ["outsoleMaterial", "Outsole", (s) => s.outsoleMaterial],
  ["upperMaterial", "Upper", (s) => s.upperMaterial],
  ["cushioning", "Cushioning", (s) => (s.cushioning ? label(s.cushioning) : null)],
  ["stability", "Stability", (s) => (s.stability ? label(s.stability) : null)],
  ["pronationGuidance", "Pronation guidance", (s) => s.pronationGuidance],
  ["widthOptions", "Width options", (s) => (s.widthOptions.length ? s.widthOptions.map(label).join(", ") : null)],
  ["plateType", "Plate", (s) => (s.plateType ? label(s.plateType) : null)],
  ["rockPlate", "Rock plate", (s) => (s.rockPlate === null ? null : s.rockPlate ? "Yes" : "No")],
  ["waterproof", "Waterproof", (s) => (s.waterproof === null ? null : s.waterproof ? "Yes" : "No")],
  ["removableInsole", "Removable insole", (s) => (s.removableInsole === null ? null : s.removableInsole ? "Yes" : "No")],
  ["flexibility", "Flexibility", (s) => s.flexibility],
  ["surfaces", "Intended surface", (s) => (s.surfaces.length ? s.surfaces.map(label).join(", ") : null)],
  ["usages", "Intended usage", (s) => (s.usages.length ? s.usages.map(label).join(", ") : null)],
  ["availableSizes", "Available sizes", (s) => (s.availableSizes.length ? s.availableSizes.join(", ") : null)],
];

export function SpecTable({ g }: { g: GenerationDetail }) {
  const s = g.specification;
  const src = new Map(g.specSources.map((x) => [x.field, x]));
  if (!s) return <p className="text-sm text-muted">Specifications have not been recorded for this generation yet.</p>;
  const pending = ROWS.filter(([field, , fn]) => !fn(s) && !["weightGrams", "heelStackMm", "forefootStackMm", "dropMm"].includes(field)).map(([, name]) => name.toLowerCase());
  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <table className="w-full text-sm">
        <tbody>
          {ROWS.filter(([field, , fn]) => fn(s) || ["weightGrams", "heelStackMm", "forefootStackMm", "dropMm"].includes(field)).map(([field, name, fn]) => {
            const v = fn(s);
            const p = src.get(field);
            return (
              <tr key={field} className="border-b border-line/70 last:border-0 even:bg-elevated/40">
                <th scope="row" className="w-2/5 px-4 py-3 text-left font-medium text-muted">{name}</th>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={v ? "font-medium" : "text-muted"}>{v ?? "Not yet verified"}</span>
                    {v && p && (p.sourceUrl ? (
                      <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="transition hover:opacity-80" title={`Source: ${p.note ?? p.sourceUrl} (opens in a new tab)`}>
                        <ProvenanceBadge origin={p.origin} status={p.verificationStatus} title={[p.dataSource?.name, p.note, p.sourceUrl].filter(Boolean).join(" · ")} />
                      </a>
                    ) : <ProvenanceBadge origin={p.origin} status={p.verificationStatus} title={[p.dataSource?.name, p.note].filter(Boolean).join(" · ")} />)}
                  </div>
                </td>
              </tr>
            );
          })}
          {pending.length > 0 && (
            <tr className="border-t border-line/70">
              <td colSpan={2} className="px-4 py-3 text-xs text-muted">
                <span className="font-semibold text-ink/70">Not yet verified:</span> {pending.join(", ")}. We add these only once a published source confirms them.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
