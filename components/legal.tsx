import type { ReactNode } from "react";
import { Breadcrumbs, PageHeader } from "./ui";
import { appUrl } from "@/lib/env";
export function LegalPage({ title, eyebrow, updated, children }: { title: string; eyebrow?: string; updated?: string; children: ReactNode }) {
  return (
    <div className="container-x py-10">
      <div className="mx-auto max-w-3xl">
        <Breadcrumbs base={appUrl()} items={[{ name: title }]} />
        <PageHeader eyebrow={eyebrow} title={title} subtitle={updated ? `Last updated ${updated}` : undefined} />
        <div className="prose-rs">{children}</div>
      </div>
    </div>
  );
}
