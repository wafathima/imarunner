/**
 * Refresh the long-lived Instagram token before it expires (~60 days):
 *   npm run instagram:refresh-token
 * Reads INSTAGRAM_ACCESS_TOKEN from the environment and prints a fresh token for you to paste back into your
 * server environment (.env locally, or the Vercel dashboard). The token is printed only to your own terminal.
 */
import { refreshInstagramToken } from "../lib/instagram";

try { process.loadEnvFile(".env"); } catch { /* use the shell environment */ }

async function main() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) throw new Error("INSTAGRAM_ACCESS_TOKEN is not set in this shell / .env");
  const r = await refreshInstagramToken(token, (url, init) => fetch(url, init));
  const days = Math.round(r.expires_in / 86400);
  console.log(`\nNew token (valid ~${days} days). Replace INSTAGRAM_ACCESS_TOKEN with:\n\n${r.access_token}\n`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
