import Link from "next/link";
import { AthleteQuote } from "@/components/athlete-quote";

export default function NotFound() {
  return (
    <div className="container-x py-20">
      <div className="text-center">
        <p className="eyebrow justify-center">404</p>
        <h1 className="mt-3 text-4xl font-bold">This page went off-route.</h1>
        <p className="mt-3 text-muted">The page you're looking for doesn't exist or has moved. Every runner takes a wrong turn sometimes.</p>
        <div className="mt-8 flex justify-center gap-3"><Link href="/" className="btn-dark">Home</Link><Link href="/running-shoes" className="btn-ghost">Browse shoes</Link></div>
      </div>
      <AthleteQuote slug="eliud-kipchoge" variant="card" className="mx-auto mt-14 max-w-2xl" />
    </div>
  );
}
