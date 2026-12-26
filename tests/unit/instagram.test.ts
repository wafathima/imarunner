import { describe, expect, it } from "vitest";
import { displayImage, isInstagramCdn, matchShoes } from "@/lib/instagram";

const gens = [
  { id: "p41", name: "Pegasus 41", fullName: "Nike Pegasus 41" },
  { id: "p4", name: "Pegasus 4", fullName: "Nike Pegasus 4" },
  { id: "nb5", name: "Novablast 5", fullName: "ASICS Novablast 5" },
  { id: "on", name: "Cloud", fullName: "On Cloud" },
];

describe("Instagram caption → shoe matching", () => {
  it("matches full names, short names and hashtags", () => {
    expect(matchShoes("New drop: Nike Pegasus 41 in the monsoon colourway", gens)).toEqual(["p41"]);
    expect(matchShoes("pegasus 41 vs novablast 5 — which one?", gens).sort()).toEqual(["nb5", "p41"]);
    expect(matchShoes("Tempo day #novablast5 #runningindia", gens)).toEqual(["nb5"]);
  });
  it("never matches a shorter generation inside a longer one, or tiny names", () => {
    expect(matchShoes("Pegasus 41 review", gens)).not.toContain("p4");
    expect(matchShoes("Head in the cloud today", gens)).toEqual([]);
    expect(matchShoes(null, gens)).toEqual([]);
  });
});

describe("Instagram media helpers", () => {
  it("picks the right display image per media type", () => {
    expect(displayImage({ id: "1", media_type: "IMAGE", media_url: "a", permalink: "", timestamp: "" })).toBe("a");
    expect(displayImage({ id: "1", media_type: "VIDEO", media_url: "v.mp4", thumbnail_url: "t", permalink: "", timestamp: "" })).toBe("t");
    expect(displayImage({ id: "1", media_type: "CAROUSEL_ALBUM", children: { data: [{ media_type: "VIDEO", thumbnail_url: "c1" }] }, permalink: "", timestamp: "" })).toBe("c1");
  });
  it("only downloads from Instagram CDNs over https", () => {
    expect(isInstagramCdn("https://scontent-bom1-1.cdninstagram.com/v/t51/abc.jpg?x=1")).toBe(true);
    expect(isInstagramCdn("https://scontent.xx.fbcdn.net/abc.jpg")).toBe(true);
    expect(isInstagramCdn("http://scontent.cdninstagram.com/a.jpg")).toBe(false);
    expect(isInstagramCdn("https://evilcdninstagram.com/a.jpg")).toBe(false);
    expect(isInstagramCdn("https://169.254.169.254/latest")).toBe(false);
  });
});
