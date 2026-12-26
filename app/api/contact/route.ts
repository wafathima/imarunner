import { z } from "zod";
import { handler, limit, ok, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { notifyAdmins } from "@/lib/notify";

const schema = z.object({ name: z.string().trim().min(1).max(100), email: z.string().email().max(200), topic: z.enum(["general", "data_correction", "partnership", "privacy", "press"]), message: z.string().trim().min(10).max(5000) });

export const POST = handler(async (req: Request) => {
  await limit(req, "contact", 5, 3600);
  const b = await parseBody(req, schema);
  const m = await prisma.contactMessage.create({ data: b });
  await notifyAdmins("admin.contact", `New contact message: ${b.topic.replace("_", " ")}`, `From ${b.name}: ${b.message.slice(0, 200)}`, { link: "/admin/content#messages", email: false, dedupeKey: m.id });
  return ok({ received: true }, 201);
});
