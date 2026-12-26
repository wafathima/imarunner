import { authorize, handler, ok } from "@/lib/api";
import { prisma } from "@/lib/db";
export const POST = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => { await authorize("content.write"); await prisma.contactMessage.update({ where: { id: (await params).id }, data: { handled: true } }); return ok({ handled: true }); });
