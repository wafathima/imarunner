import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { DEFAULT_PRICE_RULES, type PriceRules } from "./validation/commerce";

export const SETTING_DEFAULTS = {
  "prices.rules": DEFAULT_PRICE_RULES as PriceRules,
  "prices.genuineDropMinPct": 10,
  "prices.majorDropPct": 20,
  "prices.dropWindowDays": 30,
  "data.staleListingHours": 48,
  "data.staleGenerationDays": 180,
  "discovery.minConfidence": 0.55,
  "site.newsletterEnabled": true,
} as const;
export type SettingKey = keyof typeof SETTING_DEFAULTS;

export async function getSetting<K extends SettingKey>(key: K): Promise<(typeof SETTING_DEFAULTS)[K]> {
  const row = await prisma.appSetting.findUnique({ where: { key } });
  return (row?.value as (typeof SETTING_DEFAULTS)[K]) ?? SETTING_DEFAULTS[key];
}

export async function setSetting(key: SettingKey, value: unknown, userId: string | null) {
  await prisma.appSetting.upsert({
    where: { key },
    create: { key, value: value as Prisma.InputJsonValue, updatedById: userId },
    update: { value: value as Prisma.InputJsonValue, updatedById: userId },
  });
}
