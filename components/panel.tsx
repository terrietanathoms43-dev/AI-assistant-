import type { ReactNode } from "react";
export function Panel({title,action,children}: {title:string; action?:ReactNode; children:ReactNode}) {
 return <section aria-label={title} className="min-w-0 overflow-hidden rounded-lg border bg-card"><div className="flex items-center justify-between gap-3 border-b px-4 py-2.5"><h2 className="text-sm font-semibold">{title}</h2>{action}</div>{children}</section>;
}
