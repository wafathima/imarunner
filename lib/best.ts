import type { Prisma } from "@prisma/client";

/** "Best" lists are transparent filters + an explicit ranking rule — never paid placement. */
export const BEST_LISTS: { slug: string; title: string; blurb: string; criteria: string; where: Prisma.ShoeGenerationWhereInput; orderBy?: Prisma.ShoeGenerationOrderByWithRelationInput[] }[] = [
  { slug: "beginners", title: "Best running shoes for beginners", blurb: "Forgiving, comfortable daily shoes for newer runners.", criteria: "Positioned by the manufacturer for newer runners; no carbon plate.", where: { categories: { some: { category: { slug: "beginner-shoes" } } }, specification: { plateType: { not: "CARBON" } } } },
  { slug: "daily", title: "Best daily running shoes", blurb: "Versatile trainers that handle most of your week.", criteria: "Intended for daily training.", where: { categories: { some: { category: { slug: "daily-trainers" } } } } },
  { slug: "marathon", title: "Best marathon running shoes", blurb: "Shoes for marathon training blocks and race day.", criteria: "Intended for long runs or racing on road.", where: { specification: { usages: { hasSome: ["LONG_RUN", "RACE"] }, surfaces: { has: "ROAD" } } } },
  { slug: "long-distance", title: "Best running shoes for long distances", blurb: "Highly cushioned shoes for long, easy kilometres.", criteria: "Intended for long runs with high or max cushioning.", where: { specification: { usages: { has: "LONG_RUN" }, cushioning: { in: ["HIGH", "MAX"] } } } },
  { slug: "lightweight", title: "Best lightweight running shoes", blurb: "Shoes with a recorded weight of 240 g or less.", criteria: "Recorded weight ≤ 240 g; sorted lightest first.", where: { specification: { weightGrams: { lte: 240 } } }, orderBy: [{ specification: { weightGrams: "asc" } }] },
  { slug: "cushioned", title: "Best cushioned running shoes", blurb: "Maximum-cushion shoes for comfort-first running.", criteria: "Max cushioning classification.", where: { specification: { cushioning: "MAX" } } },
  { slug: "budget", title: "Best budget running shoes", blurb: "Verified current prices of ₹5,000 or less.", criteria: "Lowest verified current price ≤ ₹5,000; sorted by price.", where: { lowestPrice: { not: null, lte: 5000 } }, orderBy: [{ lowestPrice: "asc" }] },
  { slug: "stability", title: "Best stability running shoes", blurb: "Supportive shoes for runners who want a more guided ride.", criteria: "Stability classification (guide rails, posts or wide stable bases).", where: { specification: { stability: { in: ["STABILITY", "MOTION_CONTROL"] } } } },
  { slug: "super-trainers", title: "Best super trainers", blurb: "Race-day foams built to handle everyday mileage.", criteria: "Super-trainer category: premium PEBA/TPU-class foams in a durable training shoe.", where: { categories: { some: { category: { slug: "super-trainers" } } } } },
  { slug: "racing", title: "Best carbon-plated racing shoes", blurb: "Plated super shoes for 10K to marathon race day.", criteria: "Carbon plate, intended for racing.", where: { specification: { plateType: "CARBON", usages: { has: "RACE" } } } },
  { slug: "wide-feet", title: "Best running shoes for wide feet", blurb: "Models offered in wide and extra-wide widths.", criteria: "Wide or extra-wide width option recorded.", where: { specification: { widthOptions: { hasSome: ["WIDE", "EXTRA_WIDE"] } } } },
  { slug: "entry-level", title: "Best entry-level running shoes", blurb: "Dependable first pairs that don't break the bank.", criteria: "Entry-level tier.", where: { categories: { some: { category: { slug: "entry-level" } } } } },
  { slug: "new-2025", title: "Best new running shoes of 2025", blurb: "The newest generations on the catalogue.", criteria: "Released in 2025.", where: { releaseYear: { gte: 2025 } } },
  { slug: "trail", title: "Best trail running shoes", blurb: "Grip and protection for off-road routes.", criteria: "Intended for trail surfaces.", where: { categories: { some: { category: { slug: "trail-running" } } } } },
];

export const BEST_DEFAULT_ORDER: Prisma.ShoeGenerationOrderByWithRelationInput[] = [
  { avgRating: { sort: "desc", nulls: "last" } }, { reviewCount: "desc" }, { popularityScore: "desc" }, { releaseYear: { sort: "desc", nulls: "last" } },
];
export const BEST_RANKING_NOTE = "Ranked by approved I’m a Runner user rating, then number of reviews, then popularity on I’m a Runner, then recency. Sponsored placements and affiliate commissions never affect these lists.";
