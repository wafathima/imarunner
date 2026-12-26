import { marked } from "marked";
import DOMPurify from "isomorphic-dompurify";

/** Render editorial markdown to sanitized HTML (XSS-safe). */
export function renderMarkdown(md: string): string {
  const html = marked.parse(md, { async: false, gfm: true }) as string;
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: ["style", "iframe", "form", "input"], FORBID_ATTR: ["style", "onerror", "onclick"] });
}

export function readingMinutes(md: string) {
  return Math.max(1, Math.round(md.split(/\s+/).length / 220));
}
