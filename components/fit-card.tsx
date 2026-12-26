import { Icon } from "./icons";
import { Badge } from "./ui";

const SIZING: Record<string, string> = { RUNS_SMALL: "Runs small — consider half a size up", TRUE_TO_SIZE: "True to size", RUNS_LARGE: "Runs large — consider half a size down" };
const TOE: Record<string, string> = { NARROW: "Narrow toe box", STANDARD: "Standard toe box", ROOMY: "Roomy toe box" };

/** Editorial fit notes + live sizing votes from approved reviews. Nothing shown is estimated. */
export function FitCard({ fitSizing, fitToeBox, fitNotes, votes, wide }: { fitSizing: string | null; fitToeBox: string | null; fitNotes: string | null; votes: { small: number; true: number; large: number }; wide: boolean }) {
  const total = votes.small + votes.true + votes.large;
  const bars: [keyof typeof votes, string][] = [["small", "Runs small"], ["true", "True to size"], ["large", "Runs large"]];
  return (
    <div className="card p-5">
      <h3 className="flex items-center gap-2 font-display text-lg font-bold"><Icon.Ruler size={18} className="text-accent" /> Fit &amp; sizing</h3>
      {fitSizing || fitToeBox || fitNotes ? (
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5">{fitSizing && <Badge tone="accent">{SIZING[fitSizing]}</Badge>}{fitToeBox && <Badge>{TOE[fitToeBox]}</Badge>}{wide && <Badge>Wide widths available</Badge>}</div>
          {fitNotes && <p className="leading-relaxed text-ink/85">{fitNotes}</p>}
          <p className="text-[11px] text-muted">I’m a Runner fit notes from hands-on testing.</p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">No hands-on fit notes yet.{wide ? " This model is offered in wide widths." : ""}</p>
      )}
      <div className="mt-4 border-t border-line pt-4">
        <p className="mb-2 text-xs font-semibold text-muted">What runners say {total ? `(${total} report${total > 1 ? "s" : ""})` : ""}</p>
        {total ? bars.map(([k, l]) => (
          <div key={k} className="mb-2"><div className="mb-1 flex justify-between text-xs"><span>{l}</span><span className="font-semibold tabular-nums">{Math.round((votes[k] / total) * 100)}%</span></div>
            <div className="h-1.5 rounded-full bg-elevated"><div className="h-1.5 rounded-full bg-gradient-to-r from-accent to-accent-bright" style={{ width: `${(votes[k] / total) * 100}%` }} /></div></div>
        )) : <p className="text-xs text-muted">No sizing reports yet — reviewers can add one when they write a review.</p>}
      </div>
    </div>
  );
}
