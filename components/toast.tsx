"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Toast = { id: number; message: string; tone: "default" | "good" | "bad" };
const Ctx = createContext<(message: string, tone?: Toast["tone"]) => void>(() => undefined);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((message: string, tone: Toast["tone"] = "default") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 sm:bottom-6">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto animate-rise rounded-full px-4 py-2.5 text-sm font-medium shadow-lift ${t.tone === "bad" ? "bg-bad text-white" : t.tone === "good" ? "bg-ink text-bg" : "bg-ink text-bg"}`}>
            <span className="inline-flex items-center gap-2">{t.tone === "good" && <span className="grid h-5 w-5 place-items-center rounded-full bg-accent-bright text-[#03182b]"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>}{t.message}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
