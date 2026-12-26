"use client";
import { ErrorState } from "@/components/ui";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="container-x py-20"><ErrorState body="We couldn't load this page. Please try again." action={<button onClick={reset} className="btn-dark">Try again</button>} /></div>;
}
