import { OG_SIZE, ogCard } from "@/lib/og";

export const alt = "I’m a Runner — compare running shoes, specs and prices in India";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ eyebrow: "Running shoes in India", title: "Find your fit. Own your stride.", subtitle: "Compare specs with sources, prices from Indian retailers and honest guides.", facts: ["Specs with sources", "Price history", "AI advisor"] });
}
