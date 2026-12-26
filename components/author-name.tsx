import Link from "next/link";

/** Review author: links to their public runner profile only when they opted in (handle present). */
export function AuthorName({ author, authorHandle, className }: { author: string; authorHandle?: string | null; className?: string }) {
  if (!authorHandle) return <span className={className}>{author}</span>;
  return <Link href={`/runners/${authorHandle}`} className={`font-medium text-ink underline decoration-accent/40 underline-offset-2 hover:text-accent ${className ?? ""}`}>{author}</Link>;
}
