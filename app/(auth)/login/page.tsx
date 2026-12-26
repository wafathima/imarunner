import { Suspense } from "react";
import { LoginForm } from "@/components/auth-forms";
import { googleAuthConfigured } from "@/lib/env";
export const metadata = { title: "Sign in", robots: { index: false } };
export default function Page() {
  void googleAuthConfigured;
  return (<><h1 className="text-3xl font-bold">Sign in</h1><p className="mb-6 mt-2 text-sm text-muted">Welcome back.</p><Suspense><LoginForm google={googleAuthConfigured()} /></Suspense></>);
}
