import { LegalPage } from "@/components/legal";
export const metadata = { title: "Terms and conditions", description: "The terms for using I’m a Runner: accounts, reviews, price information, affiliate links and the limits of our running shoe recommendations.", alternates: { canonical: "/terms" } };
export default function Page() {
  return (
    <LegalPage title="Terms and conditions" eyebrow="Legal" updated="25 November 2026">
      <p><em>Template — have qualified counsel review before launch.</em></p>
      <h2>Using I’m a Runner</h2>
      <p>I’m a Runner provides running shoe information, comparisons and links to third-party retailers. Purchases happen on retailer websites under their terms.</p>
      <h2>Accuracy</h2>
      <p>We work hard to keep data accurate and label every value's source, but specifications and prices can change. Prices are shown as reported by the retailer at the time of the last check. Always confirm price, size and availability on the retailer's site.</p>
      <h2>Reviews & user content</h2>
      <p>You must only post genuine reviews of shoes you have used. Don't post content that is unlawful, misleading, abusive or infringes others' rights. We moderate content and may remove it. You grant I’m a Runner a licence to display content you submit.</p>
      <h2>Not medical advice</h2>
      <p>Content and recommendations are general information and not a substitute for professional advice.</p>
      <h2>Acceptable use</h2>
      <p>Don't scrape, overload or attempt to bypass security of the service. Automated access requires written permission.</p>
      <h2>Liability</h2>
      <p>To the extent permitted by law, I’m a Runner is not liable for purchases made through third-party retailers.</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India.</p>
    </LegalPage>
  );
}
