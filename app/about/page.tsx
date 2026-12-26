import Link from "next/link";
import { ATHLETES, ATHLETE_DISCLAIMER } from "@/lib/athletes";
import { prisma } from "@/lib/db";
import { LegalPage } from "@/components/legal";
export const metadata = { title: "About I’m a Runner", description: "How I’m a Runner researches running shoes, sources data and stays independent.", alternates: { canonical: "/about" } };
export default async function About() {
  const [gens, brands, verified] = await Promise.all([prisma.shoeGeneration.count({ where: { publishStatus: "PUBLISHED", deletedAt: null } }), prisma.brand.count({ where: { deletedAt: null } }), prisma.shoeGeneration.count({ where: { publishStatus: "PUBLISHED", verificationStatus: "VERIFIED" } })]);
  return (
    <LegalPage title="About I’m a Runner" eyebrow="Our mission">
      <p>I’m a Runner is an independent running shoe research platform for India. We help runners discover, compare and buy the right shoe with specifications that carry their sources, honest comparisons and price history built only from prices we actually recorded.</p>
      <h2>What's in the database today</h2>
      <ul><li><strong>{gens}</strong> shoe generations across <strong>{brands}</strong> brands.</li><li><strong>{verified}</strong> generations whose identity has been verified by our data team. The rest are labelled as pending verification.</li></ul>
      <h2>How our data works</h2>
      <ul>
        <li><strong>Every generation is its own record.</strong> Pegasus 40 and Pegasus 41 have separate specs, prices and reviews. We never overwrite an older generation's data.</li>
        <li><strong>Every value has a source label:</strong> manufacturer claim, lab measurement, editorial assessment, retailer data, user reviews — or “demo · unverified” for seeded data still awaiting verification.</li>
        <li><strong>Prices come only from authorised sources:</strong> retailer APIs, affiliate programme feeds and direct partnerships. If a source isn't connected, we say so rather than show estimates.</li>
        <li><strong>Automated discovery, human approval.</strong> Our systems monitor brand catalogues, press releases and retailer feeds daily. New shoes and spec changes are reviewed by an editor before publishing.</li>
      </ul>
      <h2>Independence</h2>
      <p>We earn money through affiliate commissions and clearly labelled sponsorships. Neither affects our comparisons, “best” lists or AI recommendations. Read our <Link href="/affiliate-disclosure">affiliate disclosure</Link>.</p>
      <h2>Not medical advice</h2>
      <p>I’m a Runner content and recommendations are general information. We don't diagnose conditions or claim any shoe prevents injury. If you have pain or an injury, please see a qualified professional.</p>
      <h2 id="athlete-credits">Athlete quotes and photo credits</h2>
      <p>We quote running greats around the site for inspiration. Each quote links to the published source where the athlete said or wrote it, and each photo is a freely licensed image from Wikimedia Commons. {ATHLETE_DISCLAIMER} We never show athletes next to a specific shoe, brand or price.</p>
      <ul>
        {ATHLETES.map((a) => (
          <li key={a.slug}>
            <strong>{a.name}</strong>: quote from <a href={a.quoteSource} target="_blank" rel="noopener noreferrer">{a.quoteSourceLabel}</a>.
            {a.image ? <> Photo by <a href={a.image.sourceUrl} target="_blank" rel="noopener noreferrer">{a.image.author}</a>, {a.image.licenceUrl ? <a href={a.image.licenceUrl} target="_blank" rel="noopener noreferrer">{a.image.licence}</a> : a.image.licence}.</> : " No photo used."}
          </li>
        ))}
      </ul>
    </LegalPage>
  );
}
