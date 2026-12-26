import { CardGridSkeleton } from "@/components/ui";
import { BrandLoader } from "@/components/brand-loader";
export default function Loading() {
  return <div className="container-x py-10" aria-busy="true"><BrandLoader /><CardGridSkeleton /></div>;
}
