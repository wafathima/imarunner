import type { DataSource } from "@prisma/client";
import { hasEnv } from "../env";
import { amazonConnector } from "./amazon";
import { flipkartConnector } from "./flipkart";
import { feedConnector } from "./feed";
import { rssConnector } from "./rss";
import { manualConnector } from "./manual";
import type { Connector, IntegrationStatus } from "./types";

export const CONNECTORS: Record<DataSource["connector"], Connector> = {
  AMAZON_PAAPI: amazonConnector,
  FLIPKART_AFFILIATE: flipkartConnector,
  PRODUCT_FEED: feedConnector,
  RSS: rssConnector,
  MANUAL: manualConnector,
};

export const getConnector = (s: Pick<DataSource, "connector">) => CONNECTORS[s.connector];

/**
 * Honest integration status. "CONNECTED" requires a real successful sync or health check
 * after the last error. Missing credentials always yield NOT_CONNECTED.
 */
export function integrationStatus(s: DataSource): IntegrationStatus {
  const c = getConnector(s);
  const env = hasEnv(c.requiredEnv(s));
  const missingConfig = c.requiredConfig(s);
  const base = { missingEnv: env.missing, missingConfig };
  if (s.connector === "MANUAL") return { ...base, state: "CONFIGURED", label: "Manual import", detail: "Data enters through admin uploads and editorial verification." };
  if (!s.enabled) return { ...base, state: "DISABLED", label: "Disabled", detail: "Disabled by an administrator." };
  if (!env.ok) return { ...base, state: "NOT_CONNECTED", label: "Not Connected", detail: `Missing credentials: ${env.missing.join(", ")}` };
  if (missingConfig.length) return { ...base, state: "NOT_CONNECTED", label: "Not Connected", detail: `Missing configuration: ${missingConfig.join(", ")}` };
  if (!s.isApproved) return { ...base, state: "PENDING_CONFIGURATION", label: "Pending approval", detail: "Configured, but an administrator must confirm the source's terms permit this use." };
  if (s.lastErrorAt && (!s.lastSuccessAt || s.lastErrorAt > s.lastSuccessAt)) return { ...base, state: "ERROR", label: "Error", detail: s.lastError ?? "Last sync failed" };
  if (s.lastSuccessAt) return { ...base, state: "CONNECTED", label: "Connected", detail: "Last sync succeeded." };
  return { ...base, state: "CONFIGURED", label: "Configured — awaiting first sync", detail: "Credentials present; no successful sync yet." };
}

export const isRunnable = (s: DataSource) => ["CONNECTED", "CONFIGURED", "ERROR"].includes(integrationStatus(s).state) && s.connector !== "MANUAL";
