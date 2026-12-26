import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { getPublicRunner, isHandle, publicAuthor, publicRunnerHandles, updatePublicProfile, AUTHOR_SELECT } from "@/lib/runner-profile";

const DOMAIN = "@runnerprofile.test";
let runner: { id: string; email: string };
let quiet: { id: string; email: string };
let genIds: string[];

async function user(tag: string) {
  const roleId = (await prisma.role.findUniqueOrThrow({ where: { key: "user" } })).id;
  const email = `${tag}-${Date.now()}${DOMAIN}`;
  const u = await prisma.user.create({ data: { email, name: `${tag} Realname Surname`, roleId, emailVerifiedAt: new Date() } });
  return { id: u.id, email };
}

beforeAll(async () => {
  [runner, quiet] = await Promise.all([user("asha"), user("quiet")]);
  genIds = (await prisma.shoeGeneration.findMany({ where: { publishStatus: "PUBLISHED", deletedAt: null }, take: 3, select: { id: true } })).map((g) => g.id);
  await prisma.review.create({ data: { userId: runner.id, generationId: genIds[0], overall: 5, title: "Approved one", body: "a".repeat(60), status: "APPROVED", helpfulCount: 3,
    media: { create: [{ kind: "PHOTO", url: "/uploads/2026-12/testphoto1.webp", position: 0 }] } } });
  await prisma.review.create({ data: { userId: runner.id, generationId: genIds[1], overall: 2, title: "Still pending", body: "p".repeat(60), status: "PENDING" } });
  await prisma.review.create({ data: { userId: runner.id, generationId: genIds[2], overall: 4, title: "Deleted one", body: "d".repeat(60), status: "APPROVED", deletedAt: new Date() } });
  await prisma.review.create({ data: { userId: quiet.id, generationId: genIds[0], overall: 4, title: "Quiet review", body: "q".repeat(60), status: "APPROVED" } });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  await prisma.$disconnect();
});

describe("public runner profiles", () => {
  it("are off by default: no handle, no page, plain first name on reviews", async () => {
    const u = await prisma.user.findUniqueOrThrow({ where: { id: quiet.id }, select: AUTHOR_SELECT });
    expect(publicAuthor(u)).toEqual({ author: "quiet", authorHandle: null });
    expect(await getPublicRunner("runner-abcdefgh")).toBeNull();
    expect(await getPublicRunner("../../etc")).toBeNull();
  });

  it("need a display name and refuse links", async () => {
    await expect(updatePublicProfile(runner.id, { enabled: true })).rejects.toMatchObject({ code: "display_name_required" });
    await expect(updatePublicProfile(runner.id, { enabled: true, displayName: "Asha R.", publicBio: "Follow me at www.spam.com" })).rejects.toMatchObject({ code: "links_not_allowed" });
    await expect(updatePublicProfile(runner.id, { enabled: true, displayName: "Asha R.", city: "https://x.in" })).rejects.toMatchObject({ code: "links_not_allowed" });
  });

  it("opting in creates a random handle and a page with only public fields and approved reviews", async () => {
    const r = await updatePublicProfile(runner.id, { enabled: true, displayName: "Asha R.", publicBio: "Weekend half-marathoner.", city: "Pune" });
    expect(r.enabled).toBe(true);
    expect(isHandle(r.handle!)).toBe(true);
    expect(r.handle).not.toContain(runner.id);
    const page = await getPublicRunner(r.handle!);
    expect(page).not.toBeNull();
    expect(page!.displayName).toBe("Asha R.");
    expect(page!.city).toBe("Pune");
    expect(page!.reviews.map((x) => x.title)).toEqual(["Approved one"]); // pending and deleted are hidden
    expect(page!.counts).toEqual({ reviews: 1, photos: 1, helpful: 3 });
    const json = JSON.stringify(page);
    expect(json).not.toContain(runner.email);
    expect(json).not.toContain(runner.id);
    expect(json).not.toContain("Realname");
    expect(json).not.toContain("Surname");
    const u = await prisma.user.findUniqueOrThrow({ where: { id: runner.id }, select: AUTHOR_SELECT });
    expect(publicAuthor(u)).toEqual({ author: "Asha R.", authorHandle: r.handle });
    expect((await publicRunnerHandles()).map((x) => x.handle)).toContain(r.handle);
  });

  it("opting out hides the page and the link, and opting back in keeps the same handle", async () => {
    const before = (await prisma.userProfile.findUniqueOrThrow({ where: { userId: runner.id } })).publicHandle!;
    await updatePublicProfile(runner.id, { enabled: false });
    expect(await getPublicRunner(before)).toBeNull();
    const u = await prisma.user.findUniqueOrThrow({ where: { id: runner.id }, select: AUTHOR_SELECT });
    expect(publicAuthor(u).authorHandle).toBeNull();
    expect((await publicRunnerHandles()).map((x) => x.handle)).not.toContain(before);
    const again = await updatePublicProfile(runner.id, { enabled: true });
    expect(again.handle).toBe(before);
    expect(await getPublicRunner(before)).not.toBeNull();
  });

  it("disappears when the account is erased", async () => {
    const h = (await prisma.userProfile.findUniqueOrThrow({ where: { userId: runner.id } })).publicHandle!;
    await prisma.user.update({ where: { id: runner.id }, data: { deletedAt: new Date() } });
    expect(await getPublicRunner(h)).toBeNull();
    await prisma.user.update({ where: { id: runner.id }, data: { deletedAt: null } });
  });
});
