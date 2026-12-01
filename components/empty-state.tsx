import { Inbox } from "lucide-react";
export function EmptyState({message}: {message:string}) {
 return <div className="m-4 rounded-lg border border-dashed p-6 text-center"><Inbox aria-hidden className="mx-auto mb-3 size-5 text-muted-foreground"/><p className="text-sm text-muted-foreground">{message}</p></div>;
}
