import { describe, expect, it } from "vitest";
import { byMostHelpful, helpfulScore, MEDIA_BONUS } from "@/lib/review-rank";

const r = (id: string, helpfulCount: number, media: number, createdAt = "2026-12-01T00:00:00Z") => ({ id, helpfulCount, createdAt, media: Array(media).fill({}) });

describe("most helpful ranking", () => {
  it("adds a fixed bonus for reviews with photos or videos", () => {
    expect(helpfulScore(r("a", 3, 0))).toBe(3);
    expect(helpfulScore(r("b", 3, 2))).toBe(3 + MEDIA_BONUS);
  });
  it("puts photo reviews first on ties and near-ties, but a clearly more helpful text review still wins", () => {
    const list = [r("text4", 4, 0), r("photo3", 3, 1), r("text3", 3, 0), r("text9", 9, 0), r("photo0", 0, 1)];
    expect(list.sort(byMostHelpful()).map((x) => x.id)).toEqual(["text9", "photo3", "text4", "text3", "photo0"]);
  });
  it("breaks equal scores by newest first and can use live counts", () => {
    const old = r("old", 2, 0, "2026-01-01T00:00:00Z"), fresh = r("new", 2, 0, "2026-12-01T00:00:00Z");
    expect([old, fresh].sort(byMostHelpful()).map((x) => x.id)).toEqual(["new", "old"]);
    const live = new Map([["old", 10]]);
    expect([fresh, old].sort(byMostHelpful((x) => live.get(x.id) ?? x.helpfulCount)).map((x) => x.id)).toEqual(["old", "new"]);
  });
});
