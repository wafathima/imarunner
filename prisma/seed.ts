import { PrismaClient, type Prisma } from "@prisma/client";
import { BRANDS, CATEGORIES, RETAILERS, SHOES, deriveCategories } from "./seed-data";
import { GUIDES } from "./guides";
import { SALE_EVENTS_SEED } from "../lib/growth";
import { COMMONS_IMAGES } from "./commons-images";
import { applyVerifiedSpecs, catalogueDescription, cleanDemoData } from "./apply-verified-specs";
import { PERMISSIONS, ROLE_NAMES, ROLE_PERMISSIONS } from "../lib/auth/permissions";
import { DEFAULT_RULES } from "../lib/ingestion/rules";
import { DEFAULT_SCHEDULES } from "../lib/jobs/queue";
import { slugify } from "../lib/format";

const prisma = new PrismaClient();
const MAJOR_BRANDS = ["nike", "adidas", "asics", "puma", "new-balance", "brooks", "hoka", "saucony", "on", "mizuno"];

async function main() {
  // Roles & permissions
  for (const [key, description] of Object.entries(PERMISSIONS)) await prisma.permission.upsert({ where: { key }, create: { key, description }, update: { description } });
  for (const [key, perms] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await prisma.role.upsert({ where: { key }, create: { key, name: ROLE_NAMES[key] }, update: { name: ROLE_NAMES[key] } });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    for (const p of perms) {
      const perm = await prisma.permission.findUniqueOrThrow({ where: { key: p } });
      await prisma.rolePermission.create({ data: { roleId: role.id, permissionId: perm.id } });
    }
  }

  // Publishing rules & schedules (defaults only; admin edits are preserved)
  for (const [changeType, r] of Object.entries(DEFAULT_RULES)) await prisma.publishingRule.upsert({ where: { changeType: changeType as never }, create: { changeType: changeType as never, mode: r.mode, description: r.description }, update: {} });
  for (const [jobType, s] of Object.entries(DEFAULT_SCHEDULES)) await prisma.jobSchedule.upsert({ where: { jobType: jobType as never }, create: { jobType: jobType as never, cron: s.cron, description: s.description, maxAttempts: s.maxAttempts }, update: {} });

  // Brands, categories, retailers
  for (const b of BRANDS) await prisma.brand.upsert({ where: { slug: b.slug }, create: { ...b, logoText: b.name }, update: {} });
  for (const [i, c] of CATEGORIES.entries()) await prisma.category.upsert({ where: { slug: c.slug }, create: { ...c, position: i }, update: { name: c.name, description: c.description, position: i } });
  for (const r of RETAILERS) await prisma.retailer.upsert({ where: { slug: r.slug }, create: r, update: { allowedDomains: r.allowedDomains } });

  // Data sources — all start Not Connected until credentials/config are provided.
  const retailer = async (slug: string) => (await prisma.retailer.findUniqueOrThrow({ where: { slug } })).id;
  const sources: Prisma.DataSourceUncheckedCreateInput[] = [
    { key: "amazon-paapi-in", name: "Amazon India — Product Advertising API 5.0", type: "RETAILER_API", connector: "AMAZON_PAAPI", endpoint: "https://webservices.amazon.in/paapi5", authMethod: "aws_sigv4", credentialEnvKeys: ["AMAZON_PAAPI_ACCESS_KEY", "AMAZON_PAAPI_SECRET_KEY", "AMAZON_PAAPI_PARTNER_TAG"], retailerId: await retailer("amazon-in"), rateLimitPerMinute: 55, config: { host: "webservices.amazon.in", region: "eu-west-1", marketplace: "www.amazon.in" } },
    { key: "flipkart-affiliate", name: "Flipkart Affiliate API", type: "RETAILER_API", connector: "FLIPKART_AFFILIATE", endpoint: "https://affiliate-api.flipkart.net/affiliate/1.0", authMethod: "header_token", credentialEnvKeys: ["FLIPKART_AFFILIATE_ID", "FLIPKART_AFFILIATE_TOKEN"], retailerId: await retailer("flipkart"), rateLimitPerMinute: 20 },
    { key: "myntra-feed", name: "Myntra — partner / affiliate product feed", type: "AFFILIATE_FEED", connector: "PRODUCT_FEED", authMethod: "header_token", retailerId: await retailer("myntra"), rateLimitPerMinute: 10, config: { format: "csv" } },
    { key: "ajio-feed", name: "AJIO — affiliate product feed", type: "AFFILIATE_FEED", connector: "PRODUCT_FEED", authMethod: "header_token", retailerId: await retailer("ajio"), rateLimitPerMinute: 10, config: { format: "csv" } },
    { key: "tatacliq-feed", name: "Tata CLiQ — affiliate product feed", type: "AFFILIATE_FEED", connector: "PRODUCT_FEED", authMethod: "header_token", retailerId: await retailer("tata-cliq"), rateLimitPerMinute: 10, config: { format: "csv" } },
    { key: "decathlon-feed", name: "Decathlon India — partner product feed", type: "AFFILIATE_FEED", connector: "PRODUCT_FEED", authMethod: "header_token", retailerId: await retailer("decathlon-in"), rateLimitPerMinute: 10, config: { format: "csv" } },
  ];
  for (const slug of MAJOR_BRANDS) {
    const b = await prisma.brand.findUniqueOrThrow({ where: { slug } });
    sources.push({ key: `${slug}-catalogue-feed`, name: `${b.name} — authorised catalogue feed`, type: "BRAND_CATALOG", connector: "PRODUCT_FEED", authMethod: "header_token", brandId: b.id, rateLimitPerMinute: 10 });
    sources.push({ key: `${slug}-newsroom`, name: `${b.name} — official newsroom / press releases`, type: "PRESS_RSS", connector: "RSS", authMethod: "none", brandId: b.id, rateLimitPerMinute: 10 });
  }
  for (const s of sources) await prisma.dataSource.upsert({ where: { key: s.key }, create: s, update: {} });
  for (const s of await prisma.dataSource.findMany({ where: { retailerId: { not: null } } })) {
    for (const purpose of ["prices", "stock", "discovery"]) await prisma.retailerIntegration.upsert({ where: { retailerId_dataSourceId_purpose: { retailerId: s.retailerId!, dataSourceId: s.id, purpose } }, create: { retailerId: s.retailerId!, dataSourceId: s.id, purpose }, update: {} });
  }

  // Shoes (demo seed — pending verification)
  const created = new Map<string, string>(); // brand|model|gen → id
  for (const s of SHOES) {
    const brand = await prisma.brand.findUniqueOrThrow({ where: { slug: s.brand } });
    const model = await prisma.shoeModel.upsert({ where: { brandId_name: { brandId: brand.id, name: s.model } }, create: { brandId: brand.id, name: s.model, slug: slugify(`${brand.name} ${s.model}`) }, update: {} });
    const name = [s.model, s.gen].filter(Boolean).join(" ");
    const fullName = `${brand.name === "Decathlon / Kalenji" ? "Decathlon" : brand.name} ${name}`;
    const slug = slugify(fullName);
    const prevId = s.prev !== undefined ? created.get(`${s.brand}|${s.model}|${s.prev || ""}`) ?? null : null;
    const gen = await prisma.shoeGeneration.upsert({
      where: { slug },
      create: {
        modelId: model.id, name, fullName, slug, generationLabel: s.gen, generationNumber: s.gen ? parseInt(s.gen.replace(/^v/i, ""), 10) : null,
        releaseYear: s.year ?? null, releaseStatus: s.status ?? "RELEASED", gender: "UNISEX", countryAvailability: ["IN"],
        description: catalogueDescription(fullName, brand.name),
        officialUrl: brand.officialUrl, previousGenerationId: prevId, dataOrigin: "DEMO_SEED", verificationStatus: "PENDING", publishStatus: "PUBLISHED",
      },
      update: {},
    });
    created.set(`${s.brand}|${s.model}|${s.gen ?? ""}`, gen.id);
    const spec = {
      dropMm: s.drop ?? null, weightGrams: s.weight ?? null, heelStackMm: s.heel ?? null, forefootStackMm: s.forefoot ?? null,
      midsoleTechnology: s.midsole ?? null, outsoleMaterial: s.outsole ?? null, upperMaterial: s.upper ?? null,
      cushioning: s.cushioning ?? null, stability: s.stability ?? null, plateType: s.plate ?? null,
      widthOptions: s.widths ?? [], surfaces: s.surfaces, usages: s.usages, waterproof: s.waterproof ?? null,
    };
    await prisma.shoeSpecification.upsert({ where: { generationId: gen.id }, create: { generationId: gen.id, ...spec }, update: {} });
    for (const [field, v] of Object.entries(spec)) {
      if (v === null || (Array.isArray(v) && !v.length)) continue;
      await prisma.specificationSource.upsert({ where: { generationId_field: { generationId: gen.id, field } }, create: { generationId: gen.id, field, origin: "DEMO_SEED", verificationStatus: "PENDING", note: "Demonstration seed value — verify against the official product page." }, update: {} });
    }
    for (const c of deriveCategories(s)) {
      const cat = await prisma.category.findUniqueOrThrow({ where: { slug: c } });
      await prisma.shoeCategory.upsert({ where: { generationId_categoryId: { generationId: gen.id, categoryId: cat.id } }, create: { generationId: gen.id, categoryId: cat.id }, update: {} });
    }
  }
  await cleanDemoData(prisma);
  await applyVerifiedSpecs(prisma);
  await prisma.$executeRawUnsafe(`SELECT runspec_refresh_search_text(NULL)`);

  // Editorial guides
  for (const g of GUIDES) {
    const a = await prisma.article.upsert({
      where: { slug: g.slug },
      create: { slug: g.slug, type: g.type, title: g.title, excerpt: g.excerpt, bodyMd: g.body, status: "PUBLISHED", publishedAt: new Date(), seoTitle: g.title, seoDescription: ("seoDescription" in g ? g.seoDescription : undefined) ?? g.excerpt },
      update: {},
    });
    if (g.type === "BUYING_GUIDE") {
      const cat = g.category ? await prisma.category.findUnique({ where: { slug: g.category } }) : null;
      await prisma.buyingGuide.upsert({ where: { articleId: a.id }, create: { articleId: a.id, categoryId: cat?.id ?? null }, update: {} });
    }
  }

  // Retail sale events (no dates — admins add them when retailers announce)
  for (const e of SALE_EVENTS_SEED) {
    const r = await prisma.retailer.findUnique({ where: { slug: e.retailer } });
    await prisma.saleEvent.upsert({ where: { slug: e.slug }, create: { slug: e.slug, name: e.name, retailerId: r?.id ?? null, description: e.description, tips: e.tips, photo: e.photo }, update: {} });
  }

  // Verified, freely licensed product photos
  for (const img of COMMONS_IMAGES) {
    const g = await prisma.shoeGeneration.findUnique({ where: { slug: img.slug } });
    const url = `/images/shoes/${img.slug}.webp`;
    if (g && !(await prisma.shoeImage.findFirst({ where: { generationId: g.id, url } }))) {
      await prisma.shoeImage.create({ data: { generationId: g.id, url, alt: img.alt, credit: img.credit, licence: img.licence, position: 0 } });
    }
  }

  // Optional bootstrap administrator from env
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const { hashPassword } = await import("../lib/auth/password");
    const role = await prisma.role.findUniqueOrThrow({ where: { key: "super_admin" } });
    const u = await prisma.user.upsert({
      where: { email: process.env.ADMIN_EMAIL.toLowerCase() },
      create: { email: process.env.ADMIN_EMAIL.toLowerCase(), name: "Administrator", passwordHash: await hashPassword(process.env.ADMIN_PASSWORD), roleId: role.id, emailVerifiedAt: new Date() },
      update: { roleId: role.id },
    });
    await prisma.adminUser.upsert({ where: { userId: u.id }, create: { userId: u.id, title: "Super administrator" }, update: {} });
    await prisma.userProfile.upsert({ where: { userId: u.id }, create: { userId: u.id }, update: {} });
    console.log(`Admin ready: ${u.email}`);
  }
  const counts = { brands: await prisma.brand.count(), generations: await prisma.shoeGeneration.count(), sources: await prisma.dataSource.count(), guides: await prisma.article.count() };
  console.log("Seed complete", counts);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
