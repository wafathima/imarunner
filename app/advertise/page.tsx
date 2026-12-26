import Link from "next/link";
import { LegalPage } from "@/components/legal";
export const metadata = { title: "Advertise & brand partnerships", description: "Advertise running shoes and gear to Indian runners on I’m a Runner. Sponsored placements are always clearly labelled and never change our rankings.", alternates: { canonical: "/advertise" } };
export default function Advertise() {
  return (
    <LegalPage title="Partner with I’m a Runner" eyebrow="For brands & retailers">
      <p>I’m a Runner reaches runners at the moment they're choosing their next pair. We offer partnerships that keep our independence intact.</p>
      <h2>Sponsored placements</h2>
      <p>Featured spots on the homepage and category pages, always labelled <strong>Sponsored</strong> and shown separately from editorial lists. Paid placements never change search ranking, comparisons, "best" lists or AI advisor results.</p>
      <h2>Brand insights</h2>
      <p>Aggregated, privacy-safe insight into how runners research your shoes: views, which competitor models they compare yours against, saves, retailer click-outs and sizing feedback from reviews. No personal data is shared.</p>
      <h2>Product data partnerships</h2>
      <p>Share an authorised product and price feed so your catalogue, specifications and official images stay accurate on I’m a Runner.</p>
      <p><Link href="/contact">Contact us</Link> and choose “Brand / retailer partnership”.</p>
    </LegalPage>
  );
}
