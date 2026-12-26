import { Suspense } from "react";
import { RegisterForm } from "@/components/auth-forms";
import { googleAuthConfigured } from "@/lib/env";
import { AthleteQuote } from "@/components/athlete-quote";
export const metadata = { title: "Create account", robots: { index: false } };
export default function Page() {
  void googleAuthConfigured;
  return (<><h1 className="text-3xl font-bold">Create account</h1><p className="mb-6 mt-2 text-sm text-muted">Join I’m a Runner — save shoes, set price alerts and write reviews.</p><Suspense><RegisterForm google={googleAuthConfigured()} /></Suspense><AthleteQuote slug="avinash-sable" variant="inline" className="mt-8 border-t border-line pt-6 [&_blockquote]:text-xl" /></>);
}
