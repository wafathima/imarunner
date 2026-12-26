/**
 * Brand press-release / newsroom RSS or Atom feeds (official announcements).
 * config: { urls: string[], includeKeywords?: string[] }
 * Only items mentioning running footwear are kept; everything goes to the approval queue.
 */
import type { DataSource } from "@prisma/client";
import { ConnectorError, type Connector, type ConnectorContext, type NormalizedItem } from "./types";
import { sha256 } from "../crypto";

const cfg = (s: DataSource) => (s.config ?? {}) as { urls?: string[]; includeKeywords?: string[] };
const DEFAULT_KEYWORDS = ["running shoe", "running shoes", "runner", "marathon", "trail", "racing shoe", "road running", "launch", "introduces", "unveils"];

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

export function parseFeedXml(xml: string): Array<{ title: string; link: string | null; description: string; publishedAt: string | null; guid: string | null }> {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/g) ?? [];
  return blocks.map((b) => {
    const tag = (t: string) => b.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`))?.[1] ?? null;
    const atomLink = b.match(/<link[^>]*href="([^"]+)"/)?.[1] ?? null;
    return {
      title: decode(tag("title") ?? ""),
      link: (tag("link") && decode(tag("link")!)) || atomLink,
      description: decode(tag("description") ?? tag("summary") ?? tag("content") ?? "").slice(0, 2000),
      publishedAt: tag("pubDate") ?? tag("published") ?? tag("updated"),
      guid: tag("guid") ?? tag("id"),
    };
  });
}

export const rssConnector: Connector = {
  kind: "RSS",
  requiredEnv: () => [],
  requiredConfig: (s) => (cfg(s).urls?.length ? [] : ["urls"]),
  capabilities: { discovery: false, offers: false, announcements: true },
  async healthCheck(ctx) {
    const items = await this.discover!(ctx);
    return { ok: true, message: `Feeds reachable — ${items.length} running-related items` };
  },
  async discover(ctx: ConnectorContext) {
    const c = cfg(ctx.source);
    if (!c.urls?.length) throw new ConnectorError("No feed URLs configured", false);
    const kws = (c.includeKeywords?.length ? c.includeKeywords : DEFAULT_KEYWORDS).map((k) => k.toLowerCase());
    const out: NormalizedItem[] = [];
    for (const url of c.urls) {
      const res = await ctx.fetch(url);
      if (!res.ok) { await ctx.log("WARN", `Feed ${url} HTTP ${res.status}`); continue; }
      for (const it of parseFeedXml(await res.text())) {
        const text = `${it.title} ${it.description}`.toLowerCase();
        if (!kws.some((k) => text.includes(k))) continue;
        out.push({ kind: "announcement", externalId: it.guid ?? sha256(it.link ?? it.title).slice(0, 24), title: it.title, url: it.link, description: it.description, publishedAt: it.publishedAt });
      }
    }
    return out;
  },
};
