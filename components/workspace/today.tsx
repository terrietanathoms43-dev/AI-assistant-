"use client";
import Link from "next/link";
import {ArrowRight,MessagesSquare,Hash,Plug,Sparkles} from "lucide-react";
import {Panel} from "@/components/panel";
import {EmptyState} from "@/components/empty-state";
import {primaryClass} from "@/components/ui/button";
import {useWorkspace} from "./provider";
import {WelcomeArt} from "./welcome-art";
import {recentConversations,conversationKey,planningEvidence} from "@/lib/intelligence";
export function Today(){
 const {messages,topics,selectedChats}=useWorkspace();
 const recent=recentConversations(messages);
 const actual=messages.filter(m=>m.source==="excerpt");
 const recap=planningEvidence(messages);
 return <div className="grid gap-6">
 <section className="bubbli-hero relative flex items-end justify-between gap-2 overflow-hidden rounded-2xl border border-welcome-border p-4 sm:gap-5 sm:p-6"><div className="relative z-10 min-w-0 flex-1 self-center"><p className="flex items-center gap-2 text-xs font-medium text-violet-ink"><Sparkles className="size-4" aria-hidden/> Your little conversation companion</p><h2 className="mt-3 text-xl font-semibold tracking-tight">Stay in the loop</h2><p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">Find the conversation you need, catch up, and share context with your favorite agent.</p><Link href="/assistant" className={primaryClass+" mt-4 min-h-11 sm:min-h-9"}>Find context<ArrowRight className="size-4" aria-hidden/></Link></div><WelcomeArt/></section>
 <div className="grid grid-cols-3 gap-2 sm:gap-4" aria-label="Quick actions">
 {[
 {href:"/conversations",label:"Import WhatsApp",icon:MessagesSquare,tone:"bg-mint-soft text-mint-ink"},
 {href:"/assistant",label:"Chat with AI",icon:Sparkles,tone:"bg-violet-soft text-violet-ink"},
 {href:"/connections",label:"AI connections",icon:Plug,tone:"bg-peach-soft text-peach-ink"}
 ].map(({href,label,icon:Icon,tone})=><Link href={href} key={href} className="bubbli-paper flex min-w-0 flex-col items-center gap-2 rounded-2xl border bg-card px-2 py-4 text-center text-sm font-medium transition-colors hover:bg-accent sm:p-5"><span className={"grid size-12 place-items-center rounded-full "+tone}><Icon className="size-6" aria-hidden/></span><span>{label}</span></Link>)}
 </div>
 <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b pb-4"><Link href="/conversations" className="flex items-center gap-2 text-sm hover:text-link"><MessagesSquare className="size-4 text-mint-ink" aria-hidden/>{selectedChats.length} selected chats</Link><Link href="/topics" className="flex items-center gap-2 text-sm hover:text-link"><Hash className="size-4 text-violet-ink" aria-hidden/>{topics.filter(t=>t.following).length} followed topics</Link><Link href="/connections" className="flex items-center gap-2 text-sm hover:text-link"><Plug className="size-4 text-peach-ink" aria-hidden/>Connections</Link></div>
 <div className="grid items-start gap-6 lg:grid-cols-2"><Panel title="Recent conversations" action={<Link className="text-xs font-medium text-link" href="/conversations">View chats</Link>}>{recent.length?<div className="divide-y">{recent.map((m,i)=><Link key={conversationKey(m)} href="/conversations" className="flex min-h-16 items-start gap-3 px-4 py-3 hover:bg-accent"><span className={"grid size-10 shrink-0 place-items-center rounded-full text-sm font-medium "+["bg-violet-soft text-violet-ink","bg-mint-soft text-mint-ink","bg-peach-soft text-peach-ink"][i%3]}>{m.conversation.slice(0,1).toUpperCase()}</span><div className="min-w-0"><p className="text-sm font-medium [overflow-wrap:anywhere]">{m.conversation}</p><p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{m.body}</p></div></Link>)}</div>:<EmptyState message="Import a permitted conversation to get started."/>}</Panel>
 <Panel title="Conversation highlights" action={<Link className="text-xs font-medium text-link" href="/assistant">View recap</Link>}><div className="divide-y">{recap.map(g=><div key={g.label} className="px-4 py-3"><p className="text-sm font-medium">{g.label}</p><p className="mt-1 text-xs text-muted-foreground">{g.messages.length} recent keyword matches</p></div>)}</div><p className="px-4 py-3 text-xs text-muted-foreground">Evidence matches, not verified decisions or an AI summary.</p></Panel></div>
 <p className="text-xs text-muted-foreground">{actual.length} shared local messages · Fictional examples are included. No live WhatsApp or external agent is connected.</p>
 </div>;
}
