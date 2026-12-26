import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { EmptyState } from "@/components/ui";
export const metadata = { title: "Saved comparisons", robots: { index: false } };
export default async function Saved() {
  const u = await requireUser();
  const cs = await prisma.comparison.findMany({ where: { userId: u.id, saved: true }, include: { items: { include: { generation: { select: { fullName: true } } }, orderBy: { position: "asc" } } }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Saved comparisons</h1>
      {cs.length ? <ul className="card divide-y divide-line">{cs.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-4"><Link href={`/compare?c=${c.shareKey}`} className="font-semibold hover:text-accent">{c.items.map((i) => i.generation.fullName).join(" vs ")}</Link><span className="text-xs text-muted">{formatDate(c.createdAt)} · {c.viewCount} views</span></li>)}</ul> : <EmptyState icon="⇄" title="No saved comparisons" body="Build a comparison and press “Save comparison”." action={<Link href="/compare" className="btn-dark">Compare shoes</Link>} />}
    </div>
  );
}
