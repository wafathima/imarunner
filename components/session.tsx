"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export interface SessionData {
  loaded: boolean;
  user: { initial: string; name: string | null; isAdmin: boolean; unread: number } | null;
  wishlist: Set<string>;
  reviewed: Set<string>;
}
interface Ctx extends SessionData { refresh: () => void; setWish: (id: string, on: boolean) => void; markReviewed: (id: string) => void }

const empty: SessionData = { loaded: false, user: null, wishlist: new Set(), reviewed: new Set() };
const SessionCtx = createContext<Ctx>({ ...empty, refresh: () => {}, setWish: () => {}, markReviewed: () => {} });

/** Fetches the visitor's session once per page load; pages themselves stay cacheable. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<SessionData>(empty);
  const refresh = useCallback(() => {
    fetch("/api/session", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setS({ loaded: true, user: d.user, wishlist: new Set(d.wishlist), reviewed: new Set(d.reviewed) }))
      .catch(() => setS((p) => ({ ...p, loaded: true })));
  }, []);
  useEffect(refresh, [refresh]);
  const value = useMemo<Ctx>(() => ({
    ...s, refresh,
    setWish: (id, on) => setS((p) => { const w = new Set(p.wishlist); if (on) w.add(id); else w.delete(id); return { ...p, wishlist: w }; }),
    markReviewed: (id) => setS((p) => ({ ...p, reviewed: new Set(p.reviewed).add(id) })),
  }), [s, refresh]);
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export const useSession = () => useContext(SessionCtx);
