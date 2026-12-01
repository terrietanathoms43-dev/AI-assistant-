"use client";
import Link from "next/link";
import {ArrowRight,Clock,MessagesSquare,Hash,CheckCircle2,Sparkles} from "lucide-react";
import {Panel} from "@/components/panel";
import {EmptyState} from "@/components/empty-state";
import {primaryClass} from "@/components/ui/button";
import {useWorkspace} from "./provider";
import {WelcomeArt} from "./welcome-art";
import {recentConversations,conversationKey,prioritizeTasks} from "@/lib/intelligence";

export function Today(){
 const {commitments,messages,topics}=useWorkspace();
 const open=prioritizeTasks(commitments);
 const review=commitments.filter(c=>c.status==="review");
 const next=open[0]??review[0];
 const recent=recentConversations(messages);
 return <div className="grid gap-6">
  <section className="flex items-center justify-between gap-4 rounded-lg border border-welcome-border bg-welcome p-5 md:p-6">
   <div className="min-w-0">
    <p className="flex items-center gap-2 text-xs font-medium text-violet-ink"><Sparkles className="size-4" aria-hidden/> A little more clarity</p>
    <h2 className="mt-3 text-xl font-semibold tracking-tight">{next?.title??"You're all caught up"}</h2>
    <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">{next?.detail??"There are no open tasks right now."}</p>
    {next&&<p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Clock className="size-4 shrink-0" aria-hidden/>{next.due==="Not scheduled"?"No due date":`Due ${next.due}`} · {next.sourceId?"Evidence-linked task":"Session task"}</p>}
    <Link href="/commitments" className={primaryClass+" mt-4 min-h-11 sm:min-h-9"}>{next?.status==="review"?"Review task":next?"View next task":"View tasks"}<ArrowRight className="size-4" aria-hidden/></Link>
   </div>
   <WelcomeArt/>
  </section>
  <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b pb-4">
   <Link href="/conversations" className="flex items-center gap-2 text-sm hover:text-link"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mint-soft text-mint-ink"><MessagesSquare className="size-4" aria-hidden/></span><span><strong className="font-medium">{new Set(messages.map(conversationKey)).size}</strong> chats</span></Link>
   <Link href="/topics" className="flex items-center gap-2 text-sm hover:text-link"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-violet-soft text-violet-ink"><Hash className="size-4" aria-hidden/></span><span><strong className="font-medium">{topics.filter(t=>t.following).length}</strong> topics</span></Link>
   <Link href="/commitments" className="flex items-center gap-2 text-sm hover:text-link"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-peach-soft text-peach-ink"><Clock className="size-4" aria-hidden/></span><span><strong className="font-medium">{review.length}</strong> to review</span></Link>
  </div>
  <div className="grid items-start gap-6 lg:grid-cols-2">
   <Panel title="Needs your attention" action={<Link className="text-xs font-medium text-link" href="/commitments">View tasks</Link>}>{review.length?<div className="divide-y">{review.slice(0,3).map(c=><Link key={c.id} href="/commitments" className="flex min-h-16 items-start gap-3 px-4 py-3 hover:bg-accent"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-peach-soft text-peach-ink"><Clock className="size-4" aria-hidden/></span><div className="min-w-0"><p className="text-sm font-medium">{c.title}</p><p className="mt-1 text-xs text-muted-foreground">Confirm responsibility · {c.due}</p></div></Link>)}</div>:<EmptyState message="Nothing is waiting for review."/>}</Panel>
   <Panel title="Recent conversations" action={<Link className="text-xs font-medium text-link" href="/conversations">View chats</Link>}><div className="divide-y">{recent.map((m,i)=><Link key={m.id} href="/conversations" className="flex min-h-16 items-start gap-3 px-4 py-3 hover:bg-accent"><span aria-hidden="true" className={"grid size-9 shrink-0 place-items-center rounded-full text-xs font-medium "+(["bg-violet-soft text-violet-ink","bg-mint-soft text-mint-ink","bg-peach-soft text-peach-ink"][i%3])}>{m.conversation.split(" ").map(w=>w[0]).join("").slice(0,2)}</span><div className="min-w-0"><p className="text-sm font-medium">{m.conversation}</p><p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{m.body}</p></div></Link>)}</div></Panel>
  </div>
  <p className="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="size-4 shrink-0" aria-hidden/>Demo mode · No messaging account is connected.</p>
 </div>;
}
