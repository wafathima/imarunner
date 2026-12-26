import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { addShoePhoto, angleOf, removeShoePhoto, reorderShoePhotos, setPhotoAngle } from "@/lib/shoe-photos";

let genId = "";
const positions = async () => (await prisma.shoeImage.findMany({ where: { generationId: genId }, orderBy: { position: "asc" }, select: { id: true, position: true } }));
const add = (i: number) => addShoePhoto(genId, { url: `/uploads/2026-12/photostest${i}.webp`, licence: "Owned — test" });

beforeAll(async () => {
  const g = await prisma.shoeGeneration.findFirstOrThrow({ where: { publishStatus: "PUBLISHED", deletedAt: null, images: { none: {} } }, select: { id: true }, orderBy: { createdAt: "asc" } });
  genId = g.id;
});
afterAll(async () => {
  await prisma.shoeImage.deleteMany({ where: { generationId: genId, url: { startsWith: "/uploads/2026-12/photostest" } } });
  await prisma.$disconnect();
});

describe("shoe photos", () => {
  it("adds up to four photos in order, with slot alt text, then refuses a fifth", async () => {
    const a = await add(0); const b = await add(1); await add(2); await add(3);
    expect(a.position).toBe(0); expect(b.position).toBe(1);
    expect(a.alt).toMatch(/side view$/); expect(b.alt).toMatch(/other side$/);
    await expect(add(4)).rejects.toMatchObject({ status: 409 });
    expect((await positions()).length).toBe(4);
  });
  it("reorders and rejects incomplete orders", async () => {
    const ids = (await positions()).map((p) => p.id);
    await reorderShoePhotos(genId, [ids[2], ids[0], ids[1], ids[3]]);
    expect((await positions()).map((p) => p.id)).toEqual([ids[2], ids[0], ids[1], ids[3]]);
    // the angle stays with the photo, not the slot
    expect(angleOf((await prisma.shoeImage.findUniqueOrThrow({ where: { id: ids[2] } })).alt)).toBe("Top view");
    const tagged = await setPhotoAngle(genId, ids[2], "Side view");
    expect(angleOf(tagged.alt)).toBe("Side view");
    await expect(reorderShoePhotos(genId, [ids[0], ids[1]])).rejects.toMatchObject({ status: 422 });
  });
  it("closes the gap when the main photo is removed", async () => {
    const before = await positions();
    await removeShoePhoto(genId, before[0].id);
    const after = await positions();
    expect(after.map((p) => p.position)).toEqual([0, 1, 2]);
    expect(after[0].id).toBe(before[1].id);
    await expect(removeShoePhoto(genId, "nope")).rejects.toMatchObject({ status: 404 });
  });
});
