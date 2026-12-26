import { redirect } from "next/navigation";

/** Price history lives per shoe (/price-history/[slug]); the bare path goes to the retailer price overview. */
export default function PriceHistoryIndex() {
  redirect("/price-comparison");
}
