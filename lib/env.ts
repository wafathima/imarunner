/** Server-only configuration helpers. Never import from client components. */
export const appUrl = () => process.env.APP_URL?.replace(/\/$/, "") || "http://localhost:3000";

export function hasEnv(keys: string[]): { ok: boolean; missing: string[] } {
  const missing = keys.filter((k) => !process.env[k] || process.env[k]!.trim() === "");
  return { ok: missing.length === 0, missing };
}

export const smtpConfigured = () => hasEnv(["SMTP_HOST", "SMTP_FROM"]).ok;
export const googleAuthConfigured = () => hasEnv(["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]).ok;
export const llmConfigured = () => hasEnv(["ANTHROPIC_API_KEY"]).ok;
