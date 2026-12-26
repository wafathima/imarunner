import { formatDate } from "./format";

export function saleStatus(e: { startsAt: Date | null; endsAt: Date | null }) {
  const now = Date.now();
  if (!e.startsAt) return { label: "Dates announced by the retailer", tone: "neutral" as const };
  if (e.startsAt.getTime() > now) return { label: `Starts ${formatDate(e.startsAt)}`, tone: "accent" as const };
  if (!e.endsAt || e.endsAt.getTime() >= now) return { label: "Live now", tone: "good" as const };
  return { label: `Ended ${formatDate(e.endsAt)}`, tone: "neutral" as const };
}

