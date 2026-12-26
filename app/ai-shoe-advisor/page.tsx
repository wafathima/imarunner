import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { AdvisorWizard } from "@/components/advisor-wizard";
import { Breadcrumbs, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "AI running shoe advisor", description: "Answer 12 questions and get five running shoe recommendations ranked from real product data — with reasons and limitations.", alternates: { canonical: "/ai-shoe-advisor" } };

export default async function Advisor() {
  const brands = await prisma.brand.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { slug: true, name: true } });
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "AI shoe advisor" }]} />
      <PageHeader eyebrow="AI shoe advisor" title="Your top five, honestly ranked." subtitle="A weighted ranking engine scores every shoe in our database against your answers: budget, purpose, surface, cushioning, support, weight, mileage, fit and brand. It only recommends real products we track — and tells you their limitations." />
      <AdvisorWizard brands={brands} />
    </div>
  );
}
