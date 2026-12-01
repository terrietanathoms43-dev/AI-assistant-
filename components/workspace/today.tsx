"use client";
import Link from "next/link";
import {ArrowRight,CheckCircle2,Clock,MessagesSquare} from "lucide-react";
import {Panel} from "@/components/panel";
import {EmptyState} from "@/components/empty-state";
import {primaryClass} from "@/components/ui/button";
import {useWorkspace} from "./provider";
export function Today(){
 const {commitments,messages,topics}=useWorkspace();
 const open=commitments.filter(c=>c.status==="open");
 const review=commitments.filter(c=>c.status==="review");
 const next=open[0]??review[0];
 return <div className="grid gap-6">
  <section className="rounded-lg border bg-card p-5"><p className="text-xs text-muted-foreground">Next action</p><h2 className="mt-2 text-lg font-medium">{next?.title??"You’re all caught up"}</h2><p className="mt-1 max-w-prose text-muted-foreground">{next?.detail??"Review your conversations when you're ready."}</p>{next&&<p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Clock className="size-4" aria-hidden/>Due {next.due} · Fictional example</p>}<Link href="/commitments" className={primaryClass+" mt-4"}>Review commitments <ArrowRight className="size-4" aria-hidden/></Link></section>
  <div className="grid grid-cols-3 gap-3">{[{label:"Conversations",value:new Set(messages.map(m=>m.conversation)).size,href:"/conversations"},{label:"Following",value:topics.filter(t=>t.following).length,href:"/topics"},{label:"Needs review",value:review.length,href:"/commitments"}].map(v=><Link key={v.href} href={v.href} className="rounded-lg border bg-card p-3 hover:bg-accent sm:p-4"><p className="text-xs text-muted-foreground">{v.label}</p><p className="mt-1 text-lg font-medium tabular-nums">{v.value}</p></Link>)}</div>
  <div className="grid gap-6 lg:grid-cols-2"><Panel title="Needs your attention" action={<Link className="text-xs text-link" href="/commitments">See all</Link>}>{review.length?<div className="divide-y">{review.map(c=><Link key={c.id} href="/commitments" className="flex items-start gap-3 px-4 py-3 hover:bg-accent"><Clock className="mt-0.5 size-4 text-status-awaiting-fg" aria-hidden/><div><p className="text-[13px] font-medium">{c.title}</p><p className="mt-1 text-xs text-muted-foreground">Confirm responsibility · {c.due}</p></div></Link>)}</div>:<EmptyState message="Nothing is waiting for review."/>}</Panel>
  <Panel title="Recent context" action={<Link className="text-xs text-link" href="/conversations">See all</Link>}><div className="divide-y">{messages.slice(0,3).map(m=><Link key={m.id} href="/conversations" className="flex items-start gap-3 px-4 py-3 hover:bg-accent"><MessagesSquare className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden/><div className="min-w-0"><p className="text-[13px] font-medium">{m.conversation}</p><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{m.body}</p></div></Link>)}</div></Panel></div>
  <p className="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="size-4" aria-hidden/>Demo mode · No messaging account is connected.</p>
 </div>;
}
