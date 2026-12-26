import { describe, expect, it } from "vitest";
import { youtubeId } from "@/lib/youtube";
import { QUIZZES, RIVAL_PAIRS, pairSlug } from "@/lib/growth";
import { advisorAnswersSchema } from "@/lib/advisor";

describe("growth features", () => {
  it("parses YouTube URLs and rejects others", () => {
    expect(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://vimeo.com/123")).toBeNull();
    expect(youtubeId("https://www.youtube.com/watch?v=bad")).toBeNull();
  });
  it("every quiz preset is a valid advisor input", () => {
    for (const q of QUIZZES) expect(() => advisorAnswersSchema.parse(q.answers)).not.toThrow();
  });
  it("flat-feet quiz carries a medical disclaimer", () => {
    expect(QUIZZES.find((q) => q.slug === "flat-feet-comfort")!.intro).toMatch(/isn't medical advice/);
  });
  it("vs pairs are distinct shoes and build stable slugs", () => {
    for (const [a, b] of RIVAL_PAIRS) expect(a).not.toBe(b);
    expect(pairSlug("nike-pegasus-41", "asics-novablast-5")).toBe("nike-pegasus-41-vs-asics-novablast-5");
  });
});
