import {BubbleMascot} from "@/components/shell/brand-mark";
export function EmptyState({message}:{message:string}){
 return <div className="bubbli-paper m-4 rounded-xl border border-dashed bg-background p-6 text-center"><span className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-violet-soft"><BubbleMascot className="size-10"/></span><p className="text-sm leading-relaxed text-muted-foreground">{message}</p></div>;
}