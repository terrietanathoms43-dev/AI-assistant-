import type { ReactNode } from "react";
export function Panel({title,action,children}: {title:string; action?:ReactNode; children:ReactNode}) {
 return <section aria-label={title} className="min-w-0 overflow-hidden rounded-xl border bg-card"><div className="bubbli-panel-heading flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"><h2 className="text-sm font-semibold">{title}</h2>{action}</div>{children}</section>;
}
