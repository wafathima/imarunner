import type { DataSource } from "@prisma/client";
import type { SpecRecord } from "../validation/specs";

export type IntegrationState = "CONNECTED" | "CONFIGURED" | "NOT_CONNECTED" | "PENDING_CONFIGURATION" | "ERROR" | "DISABLED";

export interface IntegrationStatus {
  state: IntegrationState;
  label: string;
  missingEnv: string[];
  missingConfig: string[];
  detail: string;
}

/** Connector-agnostic representation of one product/offer/announcement from a source. */
export interface NormalizedItem {
  kind: "product" | "announcement";
  externalId: string;
  title: string;
  brand?: string | null;
  url?: string | null;
  affiliateUrl?: string | null;
  imageUrl?: string | null;
  price?: number | null;
  mrp?: number | null;
  currency?: string | null;
  inStock?: boolean | null;
  sizes?: string[];
  colourway?: string | null;
  description?: string | null;
  releaseDate?: string | null;
  releaseStatus?: "ANNOUNCED" | "UPCOMING" | "RELEASED" | "DISCONTINUED" | null;
  gender?: "MEN" | "WOMEN" | "UNISEX" | null;
  specs?: SpecRecord;
  publishedAt?: string | null;
}

export interface ConnectorLogger {
  (level: "DEBUG" | "INFO" | "WARN" | "ERROR", message: string, context?: Record<string, unknown>): Promise<void> | void;
}

export interface ConnectorContext {
  source: DataSource;
  log: ConnectorLogger;
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  signal?: AbortSignal;
}

export interface OfferRequest {
  externalId: string;
  url: string;
}

export interface Connector {
  kind: DataSource["connector"];
  /** Env var names this connector needs (values are read server-side only). */
  requiredEnv(source: DataSource): string[];
  /** Non-secret config keys required in DataSource.config. */
  requiredConfig(source: DataSource): string[];
  capabilities: { discovery: boolean; offers: boolean; announcements: boolean };
  healthCheck(ctx: ConnectorContext): Promise<{ ok: boolean; message: string }>;
  discover?(ctx: ConnectorContext): Promise<NormalizedItem[]>;
  fetchOffers?(ctx: ConnectorContext, items: OfferRequest[]): Promise<NormalizedItem[]>;
  /** Targeted product search (e.g. "HOKA Bondi 9 running shoes") — used to find catalogue shoes that have no listing/image yet. */
  searchProducts?(ctx: ConnectorContext, queries: string[]): Promise<NormalizedItem[]>;
}

export class ConnectorError extends Error {
  constructor(message: string, public retryable: boolean, public status?: number) {
    super(message);
  }
}
