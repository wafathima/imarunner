"use client";
import { useEffect, useState } from "react";
import { Icon } from "./icons";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark" | "system">("system");
  useEffect(() => { try { setTheme((localStorage.getItem("rs-theme") as "light" | "dark") ?? "system"); } catch {} }, []);
  const apply = (t: "light" | "dark" | "system") => {
    setTheme(t);
    try { if (t === "system") localStorage.removeItem("rs-theme"); else localStorage.setItem("rs-theme", t); } catch {}
    if (t === "system") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", t);
  };
  const next = theme === "system" ? "dark" : theme === "dark" ? "light" : "system";
  const I = theme === "dark" ? Icon.Moon : theme === "light" ? Icon.Sun : Icon.Auto;
  return (
    <button type="button" onClick={() => apply(next)} className="grid h-9 w-9 place-items-center overflow-hidden rounded-full text-ink/70 transition hover:bg-accent-soft hover:text-accent" aria-label={`Theme: ${theme}. Switch to ${next}`} title={`Theme: ${theme}`}>
      <span key={theme} className="theme-icon-in"><I size={17} /></span>
    </button>
  );
}

export const themeInitScript = `try{var t=localStorage.getItem('rs-theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}`;
