import { z } from "zod";
export const placementSchema = z.object({
  slot: z.enum(["homepage_featured", "category_banner"]),
  generationId: z.string().min(1),
  sponsorName: z.string().trim().min(2).max(80),
  label: z.string().trim().min(3).max(40).default("Sponsored"),
  startsAt: z.string().min(10),
  endsAt: z.string().min(10),
  isActive: z.boolean().default(true),
});
