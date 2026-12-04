import type {Message} from "@/lib/types";
export function Evidence({message}:{message:Message}){
 return <article className="min-w-0 px-4 py-3"><div className="flex flex-wrap items-baseline justify-between gap-1"><span className="text-[13px] font-medium [overflow-wrap:anywhere]">{message.sender} <span className="font-normal text-muted-foreground">· {message.conversation==="Local excerpts"?"Saved messages":message.conversation}</span></span><span className="text-xs text-muted-foreground">{message.time}</span></div><p className="mt-1 [overflow-wrap:anywhere] whitespace-pre-wrap leading-relaxed">{message.body}</p><p className="mt-1 text-xs text-muted-foreground">{message.source==="demo"?"Fictional example":message.imported?"WhatsApp backup":"Saved message"}</p></article>;
}
