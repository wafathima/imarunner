import { z } from "zod";
export const saleSchema = z.object({
  name: z.string().trim().min(3).max(120),
  slug: z.string().regex(/^[a-z0-9-]+$/).max(80).optional().nullable(),
  retailerId: z.string().nullable().optional(),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  description: z.string().trim().min(10).max(600),
  tips: z.string().max(1200).nullable().optional(),
  photo: z.enum(["road", "trail", "long-run", "track", "wet-road", "sunset", "stairs", "lacing", "hero-dawn-run"]).nullable().optional(),
  isActive: z.boolean().optional(),
});
export const saleData = (b: z.infer<typeof saleSchema>) => ({ ...b, slug: b.slug || undefined, startsAt: b.startsAt ? new Date(b.startsAt) : null, endsAt: b.endsAt ? new Date(b.endsAt) : null });
