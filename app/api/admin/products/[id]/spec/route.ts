import { authorize, handler, ok, parseBody } from "@/lib/api";
import { audit } from "@/lib/audit";
import { notifyShoeChanged } from "@/lib/indexnow";
import { specSchema, updateSpecification } from "@/lib/admin/catalog-admin";
export const PUT = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const u = await authorize("specs.write");
  const { id } = await params;
  const b = await parseBody(req, specSchema);
  const r = await updateSpecification(id, b, u.id);
  await audit(u.id, "spec.update", "shoe_specification", id, undefined, { changed: r.changed, origin: b.origin, sourceUrl: b.sourceUrl });
  if (r.changed) notifyShoeChanged(id);
  return ok(r);
});
