import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { latestPosts, syncInstagram } from "@/lib/instagram";

afterAll(() => prisma.$disconnect());

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
function fakeInstagram(media: object[], opts: { expired?: boolean } = {}) {
  const calls: string[] = [];
  const f = async (url: string) => {
    calls.push(url);
    const u = new URL(url);
    if (u.host === "graph.instagram.com") {
      if (opts.expired) return new Response(JSON.stringify({ error: { message: "Error validating access token", code: 190 } }), { status: 400 });
      expect(u.searchParams.get("access_token")).toBe("test-token");
      return new Response(JSON.stringify({ data: media }), { status: 200 });
    }
    return new Response(JSON.stringify({}), { status: 200, headers: {} }).arrayBuffer().then(() => new Response(JPEG, { status: 200 }));
  };
  return { f, calls };
}
const stored: number[] = [];
const store = async (buf: Buffer) => { stored.push(buf.length); return { url: `/uploads/test/ig-${stored.length}.jpg` }; };
const post = (id: string, caption: string, ts: string, type = "IMAGE") => ({ id, caption, media_type: type, media_url: `https://scontent.cdninstagram.com/${id}.jpg`, thumbnail_url: `https://scontent.cdninstagram.com/${id}-t.jpg`, permalink: `https://www.instagram.com/p/${id}/`, timestamp: ts });

describe("Instagram → website mirror", () => {
  it("adds new posts, copies images, links shoes named in the caption", async () => {
    const { f } = fakeInstagram([post("ig2", "Tempo Tuesday in the Nike Pegasus 41 🔥 #runningindia", "2026-12-04T06:00:00+0000"), post("ig1", "Monsoon pick: #novablast5", "2026-12-01T06:00:00+0000", "VIDEO")]);
    const r = await syncInstagram({ fetch: f, store, token: "test-token" });
    expect(r).toMatchObject({ configured: true, processed: 2, created: 2, removed: 0, errors: 0 });
    const posts = await latestPosts(10);
    expect(posts.map((p) => p.externalId)).toEqual(["ig2", "ig1"]);
    expect(posts[0].imageUrl).toMatch(/^\/uploads\/test\//);
    expect(posts[0].shoes.map((s) => s.generation.slug)).toEqual(["nike-pegasus-41"]);
    expect(posts[1].shoes.map((s) => s.generation.slug)).toEqual(["asics-novablast-5"]);
    const peg = await prisma.shoeGeneration.findUniqueOrThrow({ where: { slug: "nike-pegasus-41" } });
    expect((await latestPosts(3, peg.id)).map((p) => p.externalId)).toEqual(["ig2"]);
  });

  it("updates edited captions without re-downloading, and removes posts deleted on Instagram", async () => {
    const before = stored.length;
    const { f } = fakeInstagram([post("ig2", "Edited: easy run in the Pegasus 41", "2026-12-04T06:00:00+0000")]);
    const r = await syncInstagram({ fetch: f, store, token: "test-token" });
    expect(r).toMatchObject({ created: 0, updated: 1 });
    expect(stored.length).toBe(before); // image kept from the first sync
    // ig1 is older than the oldest fetched post, so it is kept (not proof of deletion)
    expect((await latestPosts(10)).map((p) => p.externalId)).toEqual(["ig2", "ig1"]);
    const { f: f2 } = fakeInstagram([post("ig3", "New", "2026-12-05T06:00:00+0000"), post("ig1", "Monsoon pick: #novablast5", "2026-12-01T06:00:00+0000", "VIDEO")]);
    const r2 = await syncInstagram({ fetch: f2, store, token: "test-token" });
    expect(r2.removed).toBe(1); // ig2 deleted on Instagram
    expect((await latestPosts(10)).map((p) => p.externalId)).toEqual(["ig3", "ig1"]);
  });

  it("hidden posts stay off the site", async () => {
    await prisma.socialPost.update({ where: { externalId: "ig3" }, data: { hidden: true } });
    expect((await latestPosts(10)).map((p) => p.externalId)).toEqual(["ig1"]);
  });

  it("reports an expired token clearly and does nothing without a token", async () => {
    const { f } = fakeInstagram([], { expired: true });
    await expect(syncInstagram({ fetch: f, store, token: "test-token" })).rejects.toThrow(/expired or was revoked/);
    const saved = process.env.INSTAGRAM_ACCESS_TOKEN; delete process.env.INSTAGRAM_ACCESS_TOKEN;
    expect(await syncInstagram({ fetch: f, store })).toMatchObject({ configured: false, processed: 0 });
    if (saved) process.env.INSTAGRAM_ACCESS_TOKEN = saved;
  });
});
