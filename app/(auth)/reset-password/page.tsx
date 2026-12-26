import { Suspense } from "react";
import { ResetForm } from "@/components/auth-forms";
import { googleAuthConfigured } from "@/lib/env";
export const metadata = { title: "Reset password", robots: { index: false } };
export default function Page() {
  void googleAuthConfigured;
  return (<><h1 className="text-3xl font-bold">Reset password</h1><p className="mb-6 mt-2 text-sm text-muted">Choose a new password.</p><Suspense><ResetForm /></Suspense></>);
}
