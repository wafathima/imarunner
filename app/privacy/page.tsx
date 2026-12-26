import Link from "next/link";
import { LegalPage } from "@/components/legal";
export const metadata = { title: "Privacy policy", description: "How I’m a Runner collects, uses and protects your data under India’s DPDP Act, including cookies, analytics and how to export or delete your account.", alternates: { canonical: "/privacy" } };
export default function Page() {
  return (
    <LegalPage title="Privacy policy" eyebrow="Your data" updated="25 November 2026">
      <p>This policy explains how I’m a Runner processes personal data, in line with India's Digital Personal Data Protection Act, 2023 (DPDP Act) and applicable rules. <em>This is a template that must be reviewed by qualified legal counsel before launch.</em></p>
      <h2>Data we collect</h2>
      <ul>
        <li><strong>Account data:</strong> email, name, password hash (never the password), optional profile details (running experience, weekly distance, shoe size, favourite brands).</li>
        <li><strong>Activity you create:</strong> wishlists, comparisons, price alerts, reviews, notification preferences.</li>
        <li><strong>Usage analytics:</strong> page views and feature use tied to a random per-session key. IP addresses are stored only as one-way hashes for abuse prevention.</li>
        <li><strong>Affiliate clicks:</strong> which retailer link was clicked, when, and from which page.</li>
      </ul>
      <h2>Purposes & consent</h2>
      <p>We process data to provide your account features, send notifications you opt into, prevent abuse and improve the product. Marketing emails (newsletter) require separate, explicit, double opt-in consent which you can withdraw at any time.</p>
      <h2>Your rights</h2>
      <ul>
        <li><strong>Access & portability:</strong> download all your data from <Link href="/settings">Settings → Download my data</Link>.</li>
        <li><strong>Correction:</strong> edit your profile at any time.</li>
        <li><strong>Erasure:</strong> delete your account from <Link href="/settings">Settings</Link>. Personal data is erased; published reviews are anonymised.</li>
        <li><strong>Grievance redressal:</strong> contact our Grievance Officer via the <Link href="/contact">contact page</Link>. We respond within the timelines required by law.</li>
      </ul>
      <h2>Retention</h2>
      <p>Account data is kept while your account is active. Sessions expire after 30 days. Analytics events are retained for 13 months. Email logs for 90 days. Deleted accounts are purged immediately except where retention is legally required.</p>
      <h2>Security</h2>
      <p>Passwords are hashed with bcrypt; sessions use secure, HTTP-only cookies; data is encrypted in transit (HTTPS). Access to admin systems is role-based and audit-logged.</p>
      <h2>Children</h2>
      <p>I’m a Runner is not intended for users under 18. We don't knowingly process children's data.</p>
    </LegalPage>
  );
}
