import type { ReactNode } from "react";
export function AdminHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>{subtitle && <p className="mt-1 max-w-3xl text-sm text-muted">{subtitle}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export function Panel({ title, children, actions, className }: { title?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`card overflow-hidden ${className ?? ""}`}>
      {title && <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-3"><h2 className="font-semibold">{title}</h2>{actions}</div>}
      {children}
    </section>
  );
}
export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: ReactNode }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <div className="overflow-x-auto">
      <table className="table-x">
        <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{hasRows ? children : <tr><td colSpan={head.length} className="py-10 text-center text-sm text-muted">{empty ?? "Nothing here yet."}</td></tr>}</tbody>
      </table>
    </div>
  );
}
