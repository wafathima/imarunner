import Link from "next/link";
export default function Forbidden() {
  return <div className="py-24 text-center"><h1 className="text-3xl font-bold">403 — Permission required</h1><p className="mt-2 text-muted">Your role doesn't include access to this section.</p><Link href="/admin" className="btn-dark mt-6">Admin home</Link></div>;
}
