import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const shortId = (len = 10) => randomBytes(len).toString("base64url").replace(/[-_]/g, "").slice(0, len);

/** One-way hash of IP addresses for abuse prevention — raw IPs are never stored. */
export const hashIp = (ip: string | null | undefined) =>
  ip ? createHmac("sha256", process.env.SESSION_SECRET || "runspec").update(ip).digest("hex").slice(0, 32) : null;

export function safeEqual(a: string, b: string) {
  const A = Buffer.from(a), B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}
