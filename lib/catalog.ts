/** Read-side catalogue queries used by pages and public APIs. */
import { Prisma, type CushioningLevel, type Surface, type Usage, type WidthOption, type StabilityLevel } from "@prisma/client";
import { prisma } from "./db";
import { cached } from "./redis";
import { num } from "./format";

export const cardInclude = {
  model: { include: { brand: true } },
  specification: true,
  categories: { include: { category: true } },
  images: { orderBy: { position: "asc" }, take: 2 },
  listings: { where: { status: "ACTIVE", verified: true, imageUrl: { not: null } }, select: { imageUrl: true, retailer: { select: { name: true } } }, take: 1 },
} satisfies Prisma.ShoeGenerationInclude;

export type CardGeneration = Prisma.ShoeGenerationGetPayload<{ include: typeof cardInclude }>;

export interface ShoeCardData {
  id: string;
  slug: string;
  fullName: string;
  brand: string;
  brandSlug: string;
  brandAccent: string | null;
  model: string;
  generationLabel: string | null;
  releaseYear: number | null;
  releaseStatus: string;
  price: number | null;
  mrp: number | null;
  avgRating: number | null;
  reviewCount: number;
  category: string | null;
  categories: string[];
  weightGrams: number | null;
  dropMm: number | null;
  heelStackMm: number | null;
  carbon: boolean;
  imageUrl: string | null;
  imageAlt: string | null;
  imageCredit: string | null;
  /** Second photo, shown on hover on devices with a mouse. */
  hoverImageUrl?: string | null;
  isLowestObserved: boolean;
  dataOrigin: string;
  verificationStatus: string;
  isSponsored: boolean;
}

export function toCard(g: CardGeneration): ShoeCardData {
  const s = g.specification;
  return {
    id: g.id, slug: g.slug, fullName: g.fullName, brand: g.model.brand.name, brandSlug: g.model.brand.slug, brandAccent: g.model.brand.accentColor,
    model: g.model.name, generationLabel: g.generationLabel, releaseYear: g.releaseYear, releaseStatus: g.releaseStatus,
    price: num(g.lowestPrice), mrp: num(g.lowestPriceMrp), avgRating: num(g.avgRating), reviewCount: g.reviewCount,
    category: g.categories.find((c) => c.category.kind === "run_type")?.category.name ?? g.categories[0]?.category.name ?? null,
    categories: g.categories.map((c) => c.category.slug),
    weightGrams: s?.weightGrams ?? null, dropMm: num(s?.dropMm), heelStackMm: num(s?.heelStackMm), carbon: s?.plateType === "CARBON",
    imageUrl: g.images[0]?.url ?? g.listings[0]?.imageUrl ?? null, imageAlt: g.images[0]?.alt ?? g.fullName,
    imageCredit: g.images[0] ? g.images[0].credit : g.listings[0] ? `Image: ${g.listings[0].retailer.name}` : null,
    hoverImageUrl: g.images[1]?.url ?? null,
    isLowestObserved: g.lowestPrice !== null && g.lowestObservedPrice !== null && Number(g.lowestPrice) <= Number(g.lowestObservedPrice), dataOrigin: g.dataOrigin, verificationStatus: g.verificationStatus, isSponsored: g.isSponsored,
  };
}

export const publicWhere: Prisma.ShoeGenerationWhereInput = { publishStatus: "PUBLISHED", deletedAt: null };

// ───────────────────────── Search ─────────────────────────

const PURPOSE_WORDS: Record<string, string> = {
  marathon: "marathon-training", long: "marathon-training", trail: "trail-running", race: "racing-shoes", racing: "racing-shoes", tempo: "tempo-training",
  speed: "tempo-training", daily: "daily-trainers", beginner: "beginner-shoes", beginners: "beginner-shoes", stability: "stability-shoes",
  neutral: "neutral-shoes", recovery: "recovery-shoes", road: "road-running",
};

export function parseQueryIntent(q: string) {
  const lower = q.toLowerCase();
  const price = lower.match(/(?:under|below|less than|<)\s*₹?\s*(\d[\d,]*)\s*(k)?/);
  const priceMax = price ? Number(price[1].replace(/,/g, "")) * (price[2] ? 1000 : 1) : null;
  const categories = Object.entries(PURPOSE_WORDS).filter(([w]) => new RegExp(`\\b${w}\\b`).test(lower)).map(([, c]) => c);
  const carbon = /\bcarbon\b|\bplated?\b/.test(lower);
  const text = lower.replace(/(?:under|below|less than|<)\s*₹?\s*\d[\d,]*\s*k?/g, " ").replace(/\b(running|shoes?|for|best|cheap|the|with|plate|carbon|men'?s?|women'?s?)\b/g, " ").replace(new RegExp(`\\b(${Object.keys(PURPOSE_WORDS).join("|")})\\b`, "g"), " ").replace(/\s+/g, " ").trim();
  return { priceMax, categories: [...new Set(categories)], carbon, text };
}

/** Typo-tolerant generation search (pg_trgm similarity + substring). Returns ids by relevance. */
export async function searchGenerationIds(text: string, limit = 200): Promise<{ id: string; score: number }[]> {
  const q = text.toLowerCase().trim();
  if (!q) return [];
  const rows = await prisma.$queryRaw<{ id: string; score: number }[]>(Prisma.sql`
    SELECT g.id, GREATEST(similarity(g.search_text, ${q}), word_similarity(${q}, g.search_text), CASE WHEN g.search_text LIKE ${"%" + q + "%"} THEN 1 ELSE 0 END)::float AS score
    FROM shoe_generations g
    WHERE g."publishStatus" = 'PUBLISHED' AND g."deletedAt" IS NULL
      AND (g.search_text % ${q} OR word_similarity(${q}, g.search_text) > 0.35 OR g.search_text LIKE ${"%" + q + "%"})
    ORDER BY score DESC, g."releaseYear" DESC NULLS LAST
    LIMIT ${limit}`);
  return rows;
}

export async function suggestions(q: string) {
  const intent = parseQueryIntent(q);
  const text = intent.text || q;
  return cached(`sugg:${q.toLowerCase()}`, 300, async () => {
    const ids = text.length >= 2 ? await searchGenerationIds(text, 6) : [];
    const gens = ids.length ? await prisma.shoeGeneration.findMany({ where: { id: { in: ids.map((i) => i.id) } }, include: { model: { include: { brand: true } } } }) : [];
    const ordered = ids.map((i) => gens.find((g) => g.id === i.id)!).filter(Boolean);
    const brands = text.length >= 2 ? await prisma.$queryRaw<{ slug: string; name: string }[]>(Prisma.sql`SELECT slug, name FROM brands WHERE "deletedAt" IS NULL AND (lower(name) % ${text.toLowerCase()} OR lower(name) LIKE ${"%" + text.toLowerCase() + "%"}) ORDER BY similarity(lower(name), ${text.toLowerCase()}) DESC LIMIT 3`) : [];
    const cats = intent.categories.length ? await prisma.category.findMany({ where: { slug: { in: intent.categories } } }) : [];
    return {
      shoes: ordered.map((g) => ({ slug: g.slug, name: g.fullName, brand: g.model.brand.name, year: g.releaseYear, price: num(g.lowestPrice) })),
      brands,
      categories: cats.map((c) => ({ slug: c.slug, name: c.name })),
      priceMax: intent.priceMax,
    };
  });
}

// ───────────────────────── Listing / filters ─────────────────────────

export interface ShoeFilters {
  q?: string;
  brand?: string[];
  category?: string[];
  priceMin?: number;
  priceMax?: number;
  gender?: string;
  size?: string;
  weightMax?: number;
  dropMin?: number;
  dropMax?: number;
  stackMin?: number;
  stackMax?: number;
  cushioning?: string[];
  stability?: string[];
  surface?: string[];
  usage?: string[];
  distance?: string;
  width?: string[];
  waterproof?: boolean;
  carbon?: boolean;
  ratingMin?: number;
  retailer?: string[];
  verifiedPrice?: boolean;
  status?: string[];
  sort?: string;
  page?: number;
  perPage?: number;
}

const arr = (v: string | string[] | undefined) => (v === undefined ? undefined : (Array.isArray(v) ? v : v.split(",")).filter(Boolean));
const n = (v: string | string[] | undefined) => { const x = Number(Array.isArray(v) ? v[0] : v); return v !== undefined && v !== "" && Number.isFinite(x) ? x : undefined; };
const s1 = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export function filtersFromParams(p: Record<string, string | string[] | undefined>): ShoeFilters {
  return {
    q: s1(p.q), brand: arr(p.brand), category: arr(p.category), priceMin: n(p.priceMin), priceMax: n(p.priceMax), gender: s1(p.gender), size: s1(p.size),
    weightMax: n(p.weightMax), dropMin: n(p.dropMin), dropMax: n(p.dropMax), stackMin: n(p.stackMin), stackMax: n(p.stackMax),
    cushioning: arr(p.cushioning), stability: arr(p.stability), surface: arr(p.surface), usage: arr(p.usage), distance: s1(p.distance), width: arr(p.width),
    waterproof: s1(p.waterproof) === "1" ? true : undefined, carbon: s1(p.carbon) === "1" ? true : undefined, ratingMin: n(p.ratingMin), retailer: arr(p.retailer),
    verifiedPrice: s1(p.verifiedPrice) === "1" ? true : undefined, status: arr(p.status), sort: s1(p.sort), page: n(p.page), perPage: n(p.perPage),
  };
}

const DISTANCE_USAGE: Record<string, Usage[]> = { short: ["TEMPO", "INTERVALS", "DAILY"], medium: ["DAILY"], long: ["LONG_RUN"], race: ["RACE"] };

function buildWhere(f: ShoeFilters, ids: string[] | null): Prisma.ShoeGenerationWhereInput {
  const spec: Prisma.ShoeSpecificationWhereInput = {};
  const and: Prisma.ShoeGenerationWhereInput[] = [publicWhere];
  if (ids) and.push({ id: { in: ids } });
  if (f.brand?.length) and.push({ model: { brand: { slug: { in: f.brand } } } });
  if (f.category?.length) and.push({ categories: { some: { category: { slug: { in: f.category } } } } });
  if (f.priceMin !== undefined || f.priceMax !== undefined) and.push({ lowestPrice: { not: null, ...(f.priceMin !== undefined ? { gte: f.priceMin } : {}), ...(f.priceMax !== undefined ? { lte: f.priceMax } : {}) } });
  if (f.verifiedPrice) and.push({ lowestPrice: { not: null } });
  if (f.gender && ["MEN", "WOMEN"].includes(f.gender)) and.push({ gender: { in: [f.gender as "MEN" | "WOMEN", "UNISEX"] } });
  if (f.size) and.push({ listings: { some: { status: "ACTIVE", verified: true, sizesAvailable: { has: f.size } } } });
  if (f.weightMax !== undefined) spec.weightGrams = { lte: f.weightMax };
  if (f.dropMin !== undefined || f.dropMax !== undefined) spec.dropMm = { ...(f.dropMin !== undefined ? { gte: f.dropMin } : {}), ...(f.dropMax !== undefined ? { lte: f.dropMax } : {}) };
  if (f.stackMin !== undefined || f.stackMax !== undefined) spec.heelStackMm = { ...(f.stackMin !== undefined ? { gte: f.stackMin } : {}), ...(f.stackMax !== undefined ? { lte: f.stackMax } : {}) };
  if (f.cushioning?.length) spec.cushioning = { in: f.cushioning as CushioningLevel[] };
  if (f.stability?.length) spec.stability = { in: f.stability as StabilityLevel[] };
  if (f.surface?.length) spec.surfaces = { hasSome: f.surface as Surface[] };
  if (f.usage?.length || (f.distance && DISTANCE_USAGE[f.distance])) spec.usages = { hasSome: [...((f.usage ?? []) as Usage[]), ...(f.distance ? DISTANCE_USAGE[f.distance] ?? [] : [])] };
  if (f.width?.length) spec.widthOptions = { hasSome: f.width as WidthOption[] };
  if (f.waterproof) spec.waterproof = true;
  if (f.carbon) spec.plateType = "CARBON";
  if (Object.keys(spec).length) and.push({ specification: spec });
  if (f.ratingMin !== undefined) and.push({ avgRating: { gte: f.ratingMin } });
  if (f.retailer?.length) and.push({ listings: { some: { status: "ACTIVE", verified: true, retailer: { slug: { in: f.retailer } } } } });
  if (f.status?.length) and.push({ releaseStatus: { in: f.status as never } });
  return { AND: and };
}

const SORTS: Record<string, Prisma.ShoeGenerationOrderByWithRelationInput[]> = {
  popularity: [{ popularityScore: "desc" }, { reviewCount: "desc" }, { releaseYear: { sort: "desc", nulls: "last" } }, { id: "asc" }],
  newest: [{ releaseDate: { sort: "desc", nulls: "last" } }, { releaseYear: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "asc" }],
  price_asc: [{ lowestPrice: { sort: "asc", nulls: "last" } }, { id: "asc" }],
  price_desc: [{ lowestPrice: { sort: "desc", nulls: "last" } }, { id: "asc" }],
  rating: [{ avgRating: { sort: "desc", nulls: "last" } }, { reviewCount: "desc" }, { id: "asc" }],
  lightest: [{ specification: { weightGrams: { sort: "asc", nulls: "last" } } }, { id: "asc" }],
};

export const SORT_OPTIONS = [
  ["popularity", "Popularity"], ["newest", "Newest"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"],
  ["rating", "Highest rated"], ["lightest", "Lightest"], ["discount", "Biggest discount"], ["relevance", "Best match"],
] as const;

export async function listShoes(f: ShoeFilters) {
  const key = `list:${JSON.stringify(f)}`;
  return cached(key, 90, async () => {
    const intent = f.q ? parseQueryIntent(f.q) : null;
    let ids: string[] | null = null;
    let relevance: Map<string, number> | null = null;
    if (intent) {
      if (intent.priceMax && f.priceMax === undefined) f = { ...f, priceMax: intent.priceMax };
      if (intent.categories.length && !f.category?.length) f = { ...f, category: intent.categories };
      if (intent.carbon) f = { ...f, carbon: true };
      if (intent.text) {
        const hits = await searchGenerationIds(intent.text, 500);
        ids = hits.map((h) => h.id);
        relevance = new Map(hits.map((h) => [h.id, h.score]));
      }
    }
    const where = buildWhere(f, ids);
    const perPage = Math.min(Math.max(f.perPage ?? 24, 1), 60);
    const page = Math.max(f.page ?? 1, 1);
    const sort = f.sort ?? (relevance ? "relevance" : "popularity");
    const total = await prisma.shoeGeneration.count({ where });
    let rows: CardGeneration[];
    if (sort === "discount" || sort === "relevance") {
      const all = await prisma.shoeGeneration.findMany({ where, include: cardInclude, orderBy: [...SORTS.popularity] });
      const disc = (g: CardGeneration) => (g.lowestPrice && g.lowestPriceMrp && Number(g.lowestPriceMrp) > 0 ? 1 - Number(g.lowestPrice) / Number(g.lowestPriceMrp) : -1);
      all.sort(sort === "discount" ? (a, b) => disc(b) - disc(a) : (a, b) => (relevance?.get(b.id) ?? 0) - (relevance?.get(a.id) ?? 0));
      rows = all.slice((page - 1) * perPage, page * perPage);
    } else {
      rows = await prisma.shoeGeneration.findMany({ where, include: cardInclude, orderBy: SORTS[sort] ?? SORTS.popularity, skip: (page - 1) * perPage, take: perPage });
    }
    return { items: rows.map(toCard), total, page, pages: Math.max(1, Math.ceil(total / perPage)), perPage, sort, appliedIntent: intent };
  });
}

/** Facet counts over the currently filtered set (each facet ignores its own selection). */
export async function facetCounts(f: ShoeFilters) {
  return cached(`facets:${JSON.stringify(f)}`, 120, async () => {
    const ids = f.q && parseQueryIntent(f.q).text ? (await searchGenerationIds(parseQueryIntent(f.q).text, 500)).map((h) => h.id) : null;
    const base = (omit: keyof ShoeFilters) => buildWhere({ ...f, [omit]: undefined }, ids);
    const [brands, cats, cush, stab] = await Promise.all([
      prisma.shoeGeneration.findMany({ where: base("brand"), select: { model: { select: { brand: { select: { slug: true, name: true } } } } } }),
      prisma.shoeGeneration.findMany({ where: base("category"), select: { categories: { select: { category: { select: { slug: true, name: true } } } } } }),
      prisma.shoeGeneration.findMany({ where: base("cushioning"), select: { specification: { select: { cushioning: true } } } }),
      prisma.shoeGeneration.findMany({ where: base("stability"), select: { specification: { select: { stability: true } } } }),
    ]);
    const count = <T,>(xs: T[], key: (x: T) => string | null | undefined) => { const m = new Map<string, number>(); for (const x of xs) { const k = key(x); if (k) m.set(k, (m.get(k) ?? 0) + 1); } return Object.fromEntries(m); };
    return {
      brand: count(brands, (b) => b.model.brand.slug),
      category: count(cats.flatMap((c) => c.categories), (c) => c.category.slug),
      cushioning: count(cush, (c) => c.specification?.cushioning),
      stability: count(stab, (c) => c.specification?.stability),
    };
  });
}

export async function cardsWhere(where: Prisma.ShoeGenerationWhereInput, orderBy: Prisma.ShoeGenerationOrderByWithRelationInput[] = SORTS.popularity, take = 8) {
  const rows = await prisma.shoeGeneration.findMany({ where: { AND: [publicWhere, where] }, include: cardInclude, orderBy, take });
  return rows.map(toCard);
}

export async function getGenerationBySlug(slug: string) {
  return prisma.shoeGeneration.findFirst({
    where: { slug, deletedAt: null },
    include: {
      model: { include: { brand: true, generations: { where: publicWhere, orderBy: [{ generationNumber: { sort: "asc", nulls: "first" } }, { releaseYear: { sort: "asc", nulls: "first" } }], select: { id: true, slug: true, name: true, generationLabel: true, releaseYear: true } } } },
      specification: true,
      specSources: { include: { dataSource: { select: { name: true } } } },
      categories: { include: { category: true } },
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: { createdAt: "asc" } },
      previousGeneration: { select: { slug: true, fullName: true } },
      nextGeneration: { select: { slug: true, fullName: true, publishStatus: true } },
      assessments: { where: { status: "APPROVED" } },
      videos: { orderBy: { position: "asc" } },
      listings: { where: { status: { in: ["ACTIVE", "UNAVAILABLE"] }, verified: true }, include: { retailer: true, dataSource: { select: { name: true } } }, orderBy: { price: { sort: "asc", nulls: "last" } } },
    },
  });
}
export type GenerationDetail = NonNullable<Awaited<ReturnType<typeof getGenerationBySlug>>>;

export async function compareShoesData(ids: string[]) {
  const gens = await prisma.shoeGeneration.findMany({ where: { id: { in: ids }, ...publicWhere }, include: cardInclude });
  return ids.map((id) => gens.find((g) => g.id === id)).filter((g): g is CardGeneration => !!g);
}

export function toCompareShoe(g: CardGeneration) {
  const s = g.specification;
  return {
    id: g.id, slug: g.slug, fullName: g.fullName, brand: g.model.brand.name, generationLabel: g.generationLabel, releaseYear: g.releaseYear,
    price: num(g.lowestPrice), avgRating: num(g.avgRating), reviewCount: g.reviewCount,
    spec: s ? {
      weightGrams: s.weightGrams, heelStackMm: num(s.heelStackMm), forefootStackMm: num(s.forefootStackMm), dropMm: num(s.dropMm),
      cushioning: s.cushioning, stability: s.stability, upperMaterial: s.upperMaterial, midsoleMaterial: s.midsoleMaterial, midsoleTechnology: s.midsoleTechnology,
      outsoleMaterial: s.outsoleMaterial, widthOptions: s.widthOptions, surfaces: s.surfaces, usages: s.usages, plateType: s.plateType, waterproof: s.waterproof,
    } : null,
  };
}
