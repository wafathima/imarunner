import type { ChangeType, PublishingMode } from "@prisma/client";
import { prisma } from "../db";

/** Defaults per Module 21-D. Administrators override them in /admin/settings. */
export const DEFAULT_RULES: Record<ChangeType, { mode: PublishingMode; description: string }> = {
  PRICE: { mode: "AUTO", description: "Verified retailer price updates" },
  STOCK: { mode: "AUTO", description: "Verified stock / availability updates" },
  AFFILIATE_LINK: { mode: "AUTO", description: "Affiliate URL updates from authorised programmes" },
  NEW_LISTING: { mode: "AUTO", description: "New retailer listing for an exactly-matched, published generation" },
  NEW_MODEL: { mode: "APPROVAL", description: "Brand-new shoe model" },
  NEW_GENERATION: { mode: "APPROVAL", description: "New generation of an existing model" },
  SPEC_CHANGE: { mode: "APPROVAL", description: "Technical specification changes" },
  NEW_COLOURWAY: { mode: "APPROVAL", description: "New colourway of an existing generation" },
  DESCRIPTION: { mode: "APPROVAL", description: "Product description updates" },
  RELEASE_INFO: { mode: "APPROVAL", description: "Official release dates / status" },
  DISCONTINUED: { mode: "APPROVAL", description: "Product discontinued" },
  EXPERT_REVIEW: { mode: "EDITORIAL", description: "Expert reviews" },
  BUYING_GUIDE: { mode: "EDITORIAL", description: "Buying guides" },
  PERFORMANCE_ASSESSMENT: { mode: "EDITORIAL", description: "Performance assessments / ratings" },
};

export async function getRuleMode(changeType: ChangeType): Promise<PublishingMode> {
  const r = await prisma.publishingRule.findUnique({ where: { changeType } });
  return r?.mode ?? DEFAULT_RULES[changeType].mode;
}

export async function allRules() {
  const rows = await prisma.publishingRule.findMany();
  return (Object.keys(DEFAULT_RULES) as ChangeType[]).map((ct) => {
    const r = rows.find((x) => x.changeType === ct);
    return { changeType: ct, mode: r?.mode ?? DEFAULT_RULES[ct].mode, requireVerifiedSource: r?.requireVerifiedSource ?? true, description: DEFAULT_RULES[ct].description, updatedAt: r?.updatedAt ?? null };
  });
}
