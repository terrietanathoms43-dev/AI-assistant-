import type {ReactNode} from "react";
import {BubbleMascot} from "@/components/shell/brand-mark";
export function PageHeader({title,description,action}: {title:string;description?:string;action?:ReactNode}){
 return <header className="bubbli-paper mb-6 flex flex-wrap items-start justify-between gap-3 rounded-xl border bg-card p-4 md:p-5"><div className="min-w-0 flex-1"><h1 className="text-xl font-semibold md:text-2xl">{title}</h1>{description&&<p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground">{description}</p>}</div>{action??<BubbleMascot className="size-12 shrink-0 md:size-14"/>}</header>;
}
