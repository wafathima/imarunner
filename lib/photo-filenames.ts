/** Matches bulk-upload file names to shoes: "nike-pegasus-41-2.jpg" → { slug: "nike-pegasus-41", order: 2 }. */
export function matchPhotoFile(fileName: string, slugs: Set<string>): { slug: string; order: number } | null {
  const base = fileName.toLowerCase().replace(/\.(jpe?g|png|webp|avif)$/i, "").trim().replace(/[\s_]+/g, "-");
  const m = base.match(/^(.*?)(?:-(\d{1,2}))?$/);
  if (!m) return null;
  const [, stem, n] = m;
  if (n && slugs.has(stem)) return { slug: stem, order: Number(n) };
  if (slugs.has(base)) return { slug: base, order: 0 };
  return null;
}
