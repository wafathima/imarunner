import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { cardInclude, toCard } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { RemoveWishlist } from "@/components/account-forms";
import { EmptyState } from "@/components/ui";
export const metadata = { title: "Wishlist", robots: { index: false } };
export default async function Wishlist() {
  const u = await requireUser();
  const items = await prisma.wishlistItem.findMany({ where: { wishlist: { userId: u.id } }, include: { generation: { include: cardInclude } }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">Wishlist</h1>{items.length >= 2 && <Link href={`/compare?ids=${items.slice(0, 4).map((i) => i.generationId).join(",")}`} className="btn-ghost btn-sm">Compare {Math.min(4, items.length)}</Link>}</div>
      {items.length ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{items.map((i) => <div key={i.id} className="flex flex-col"><div className="flex-1"><ProductCard s={toCard(i.generation)} /></div><div className="mt-1 text-right"><RemoveWishlist id={i.id} /></div></div>)}</div> : <EmptyState icon="♡" title="Your wishlist is empty" body="Save shoes while you browse to keep track of prices and compare later." action={<Link href="/running-shoes" className="btn-dark">Browse shoes</Link>} />}
    </div>
  );
}
