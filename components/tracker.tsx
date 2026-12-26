"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** First-party, cookie-less page-view analytics (anonymous session key in sessionStorage). */
export function Tracker() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith("/admin")) return;
    let key = "";
    try { key = sessionStorage.getItem("rs-sk") ?? ""; if (!key) { key = crypto.randomUUID(); sessionStorage.setItem("rs-sk", key); } } catch {}
    const body = JSON.stringify({ type: "page_view", path, sessionKey: key });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => undefined);
  }, [path]);
  return null;
}

export function track(type: string, props: Record<string, unknown> = {}, entityId?: string) {
  let key = "";
  try { key = sessionStorage.getItem("rs-sk") ?? ""; } catch {}
  fetch("/api/track", { method: "POST", body: JSON.stringify({ type, props, entityId, sessionKey: key, path: location.pathname }), headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => undefined);
}
