import type { Config } from "tailwindcss";

export default {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        elevated: "rgb(var(--elevated) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        accent: { DEFAULT: "rgb(var(--accent) / <alpha-value>)", bright: "rgb(var(--accent-bright) / <alpha-value>)", ink: "rgb(var(--accent-ink) / <alpha-value>)", soft: "rgb(var(--accent-soft) / <alpha-value>)" },
        good: "rgb(var(--good) / <alpha-value>)",
        warn: "rgb(var(--warn) / <alpha-value>)",
        bad: "rgb(var(--bad) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "'Inter Variable'", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "'Bricolage Grotesque Variable'", "'Inter Variable'", "ui-sans-serif", "sans-serif"],
        serif: ["var(--font-serif)", "'Instrument Serif'", "Georgia", "serif"],
      },
      borderRadius: { xl: "14px", "2xl": "20px", "3xl": "28px" },
      boxShadow: {
        card: "0 1px 2px rgb(11 18 32 / 0.04), 0 10px 30px -16px rgb(14 60 110 / 0.18)",
        lift: "0 2px 6px rgb(11 18 32 / 0.05), 0 30px 60px -24px rgb(14 80 140 / 0.35)",
        glow: "0 0 0 1px rgb(var(--accent-bright) / 0.35), 0 18px 50px -18px rgb(var(--glow) / 0.65)",
      },
      keyframes: {
        rise: { "0%": { transform: "translateY(12px)" }, "100%": { transform: "translateY(0)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: { rise: "rise .7s cubic-bezier(.2,.7,.2,1) both", shimmer: "shimmer 1.4s infinite" },
    },
  },
  plugins: [],
} satisfies Config;
