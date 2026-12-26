import { LegalPage } from "@/components/legal";
export const metadata = { title: "Affiliate disclosure", description: "How I’m a Runner earns money: we may earn a commission from Amazon, Flipkart and Myntra links at no extra cost to you. It never affects rankings.", alternates: { canonical: "/affiliate-disclosure" } };
export default function Page() {
  return (
    <LegalPage title="Affiliate disclosure" eyebrow="How we make money" updated="25 November 2026">
      <p>I’m a Runner is free to use. We earn revenue in the following ways, and we tell you when it applies:</p>
      <ul>
        <li><strong>Affiliate commissions.</strong> When you click a retailer link (marked “View deal”) and buy, the retailer may pay us a commission at no extra cost to you. Programmes we may participate in include Amazon Associates, Flipkart Affiliate, and affiliate networks representing Myntra, AJIO, Tata CLiQ and brand stores.</li>
        <li><strong>Sponsored placements.</strong> Brands may pay for placements. These are always labelled “Sponsored”.</li>
        <li><strong>Display advertising, premium data and brand analytics</strong> may be offered in future and will be clearly identified.</li>
      </ul>
      <h2>What money never changes</h2>
      <ul>
        <li>Search ranking, filters and comparison results.</li>
        <li>“Best running shoes” lists, which use published criteria.</li>
        <li>AI shoe advisor recommendations, which are computed only from product data and your answers.</li>
        <li>Prices — we show the price a retailer reports, regardless of commission.</li>
      </ul>
      <p>As an Amazon Associate, I’m a Runner earns from qualifying purchases.</p>
    </LegalPage>
  );
}
