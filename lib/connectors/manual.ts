/** Manual editorial import (CSV/JSON uploaded by an admin). Never runs on a schedule. */
import type { Connector } from "./types";

export const manualConnector: Connector = {
  kind: "MANUAL",
  requiredEnv: () => [],
  requiredConfig: () => [],
  capabilities: { discovery: false, offers: false, announcements: false },
  async healthCheck() {
    return { ok: true, message: "Manual imports are processed on upload" };
  },
};
