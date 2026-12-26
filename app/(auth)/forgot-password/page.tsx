import { Suspense } from "react";
import { ForgotForm } from "@/components/auth-forms";
import { googleAuthConfigured } from "@/lib/env";
export const metadata = { title: "Forgot password", robots: { index: false } };
export default function Page() {
  void googleAuthConfigured;
  return (<><h1 className="text-3xl font-bold">Forgot password</h1><p className="mb-6 mt-2 text-sm text-muted">We'll email you a link to reset it.</p><Suspense><ForgotForm /></Suspense></>);
}
