import { z } from "zod";
export const articleSchema = z.object({
  title: z.string().trim().min(5).max(200),
  slug: z.string().regex(/^[a-z0-9-]+$/, "lowercase letters, numbers and hyphens").max(120).optional().nullable(),
  type: z.enum(["REVIEW", "BUYING_GUIDE", "COMPARISON", "BRAND", "TECHNOLOGY", "RELEASE", "RANKING", "PRICE_GUIDE"]),
  excerpt: z.string().max(400).nullable().optional(),
  bodyMd: z.string().min(20).max(100_000),
  coverImageUrl: z.string().max(500).nullable().optional(),
  seoTitle: z.string().max(70).nullable().optional(),
  seoDescription: z.string().max(170).nullable().optional(),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]),
  publishAt: z.string().nullable().optional(),
  isSponsored: z.boolean().optional(),
  generationIds: z.array(z.string()).optional(),
  categoryId: z.string().nullable().optional(),
});
