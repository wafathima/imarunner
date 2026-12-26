"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

/**
 * Site-wide touch feedback, mounted once in the root layout:
 *  - a light-blue ripple from the exact point you tap or click on buttons, chips and cards
 *  - a short vibration on phones that support it (Android) for button taps
 *  - a progress bar at the top of the screen while the next page loads
 * Everything is event-delegated (one listener for the whole page) and switches off for reduced motion.
 */
const BTN = ".btn, .btn-primary, .btn-dark, .btn-ghost";
const RIPPLE = `${BTN}, .chip, [data-ripple]`;
const PRESSABLE = `button, [role='button'], ${BTN}, .chip, [data-ripple], a.card, header nav a`;

function Ripples() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)");
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const t = e.target as Element | null;
      const press = t?.closest?.(PRESSABLE) as HTMLElement | null;
      if (!press || press.matches(":disabled, [aria-disabled='true']")) return;
      if (coarse.matches && "vibrate" in navigator) { try { navigator.vibrate(8); } catch { /* not allowed */ } }
      if (reduce.matches) return;
      const host = t?.closest?.(RIPPLE) as HTMLElement | null;
      if (!host) return;
      const r = host.getBoundingClientRect();
      const size = Math.hypot(r.width, r.height) * 2;
      const dot = document.createElement("span");
      dot.className = "ripple";
      dot.setAttribute("aria-hidden", "true");
      dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      if (getComputedStyle(host).position === "static") host.style.position = "relative";
      host.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
      setTimeout(() => dot.remove(), 900);
    };
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
  return null;
}

function RouteProgress() {
  const path = usePathname();
  const search = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A new page arrived: finish the bar, then hide it.
  useEffect(() => {
    setState((s) => (s === "loading" ? "done" : s));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 450);
  }, [path, search]);

  // Start the bar when an internal link to a different page is clicked.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // Capture phase: Next.js <Link> cancels the native click, so listen before it does.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      clearTimeout(timer.current);
      setState("loading");
      timer.current = setTimeout(() => setState("idle"), 10000); // never stick around
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (state === "idle") return null;
  return <div aria-hidden className={`route-bar ${state === "done" ? "route-bar-done" : ""}`}><span /></div>;
}

export function Feel() {
  return (
    <>
      <Ripples />
      <Suspense fallback={null}><RouteProgress /></Suspense>
    </>
  );
}
