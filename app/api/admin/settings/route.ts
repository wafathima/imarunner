import { z } from "zod";
import { ApiError, authorize, handler, ok, parseBody } from "@/lib/api";
import { audit } from "@/lib/audit";
import { getSetting, setSetting, SETTING_DEFAULTS, type SettingKey } from "@/lib/settings";

export const PUT = handler(async (req: Request) => {
  const u = await authorize("settings.manage");
  const b = await parseBody(req, z.object({ key: z.string(), value: z.unknown() }));
  if (!(b.key in SETTING_DEFAULTS)) throw new ApiError(422, "unknown_setting", "Unknown setting");
  const def = SETTING_DEFAULTS[b.key as SettingKey];
  if (typeof def !== typeof b.value) throw new ApiError(422, "invalid_type", `Expected ${typeof def}`);
  const before = await getSetting(b.key as SettingKey);
  await setSetting(b.key as SettingKey, b.value, u.id);
  await audit(u.id, "setting.update", "app_setting", b.key, before, b.value);
  return ok({ key: b.key, value: b.value });
});
