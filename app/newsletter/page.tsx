import Link from "next/link";
export const metadata = { title: "Newsletter", robots: { index: false } };
const MSG: Record<string, [string, string]> = {
  confirmed: ["You're subscribed", "Thanks for confirming. You'll receive only the topics you chose."],
  unsubscribed: ["You've been unsubscribed", "You won't receive further newsletter emails. You can resubscribe any time from the homepage."],
  invalid: ["That link isn't valid", "It may have expired or already been used."],
};
export default async function Newsletter({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [t, b] = MSG[(await searchParams).status ?? "invalid"] ?? MSG.invalid;
  return <div className="container-x max-w-xl py-24 text-center"><h1 className="text-3xl font-bold">{t}</h1><p className="mt-3 text-muted">{b}</p><Link href="/" className="btn-dark mt-8">Back to I’m a Runner</Link></div>;
}
