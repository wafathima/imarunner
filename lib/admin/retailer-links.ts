/** Image CDNs that retailers serve official product images from (used for SiteStripe/affiliate images). */
export const RETAILER_IMAGE_HOSTS = ["m.media-amazon.com", "images-eu.ssl-images-amazon.com", "images-na.ssl-images-amazon.com", "rukminim1.flixcart.com", "rukminim2.flixcart.com", "rukminim3.flixcart.com", "assets.myntassets.com", "assets.ajio.com", "img.tatacliq.com", "contents.mediadecathlon.com"];

export function imageHostAllowed(url: string) {
  try { const u = new URL(url); return u.protocol === "https:" && RETAILER_IMAGE_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`)); } catch { return false; }
}

/** Derive a stable external id from a retailer product URL (ASIN, Flipkart pid, Myntra id) or hash it. */
export function externalIdFromUrl(url: string): string | null {
  const asin = url.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1];
  if (asin) return asin.toUpperCase();
  const pid = url.match(/[?&]pid=([A-Z0-9]+)/i)?.[1];
  if (pid) return pid.toUpperCase();
  const myntra = url.match(/myntra\.com\/.+\/(\d{6,})\/buy/)?.[1];
  if (myntra) return myntra;
  return null;
}
