import { prisma } from "../db";
import { formatINR } from "../format";
import { notifyUser } from "../notify";
import { getSetting } from "../settings";

/** Trigger active price alerts when a verified, current listing meets the target. */
export async function evaluateAlertsForGeneration(generationId?: string) {
  const staleHours = await getSetting("data.staleListingHours");
  const since = new Date(Date.now() - staleHours * 3600_000);
  const alerts = await prisma.priceAlert.findMany({ where: { status: "ACTIVE", ...(generationId ? { generationId } : {}) }, include: { generation: true } });
  let triggered = 0;
  for (const a of alerts) {
    const listings = await prisma.retailerListing.findMany({
      where: { generationId: a.generationId, status: "ACTIVE", verified: true, NOT: { inStock: false }, price: { lte: a.targetPrice }, lastCheckedAt: { gte: since } },
      include: { retailer: true },
      orderBy: { price: "asc" },
    });
    const sizeNorm = (s: string) => s.replace(/\s/g, "").toLowerCase();
    const match = listings.find((l) => !a.size || !l.sizesAvailable.length || l.sizesAvailable.some((s) => sizeNorm(s).includes(sizeNorm(a.size!))));
    if (!match) continue;
    const sizeNote = a.size && !match.sizesAvailable.length ? ` Size ${a.size} availability isn't reported by ${match.retailer.name}, so please check before buying.` : "";
    await prisma.priceAlert.update({ where: { id: a.id }, data: { status: "TRIGGERED", triggeredAt: new Date(), triggeredPrice: match.price, triggeredListingId: match.id } });
    await notifyUser(a.userId, "price_drop", `Price alert: ${a.generation.fullName} is now ${formatINR(Number(match.price))}`, `A verified listing at ${match.retailer.name} reached your target of ${formatINR(Number(a.targetPrice))}.${sizeNote}`, { link: `/shoe/${a.generation.slug}`, dedupeKey: `alert:${a.id}`, emailPref: "notifyPriceDrops" });
    // Wishlist owners who also want price drop updates
    triggered++;
  }
  return triggered;
}
