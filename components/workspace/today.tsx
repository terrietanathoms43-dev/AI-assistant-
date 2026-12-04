"use client";
import Link from "next/link";
import {MessagesSquare,Hash,Plug,Sparkles,Zap,Phone,ArrowRight,ChevronRight} from "lucide-react";
import Image from "next/image";
import {Panel} from "@/components/panel";
import {EmptyState} from "@/components/empty-state";
import {useWorkspace} from "./provider";
import {recentConversations,conversationKey} from "@/lib/intelligence";
export function Today(){
 const {messages,topics,selectedChats,conversationIndex}=useWorkspace();
 const recent=recentConversations(messages);
 const actual=messages.filter(m=>m.source==="excerpt");
 const recentKeys=new Set(recent.map(conversationKey));
 const recap=conversationIndex.contexts.filter(c=>recentKeys.has(c.key));
 return <div className="grid gap-6">
 <section aria-label="Welcome to Bubbli" className="bubbli-overview-welcome min-w-0">
 <div className="bubbli-reference-hero relative isolate overflow-hidden rounded-[28px] px-5 pt-6 pb-10 sm:px-8 sm:pt-8 sm:pb-12">
  <div className="bubbli-hero-glow" aria-hidden="true"/>
  <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full sm:h-20" viewBox="0 0 400 80" preserveAspectRatio="none"><path d="M0 28Q35 2 70 28Q92 8 124 29Q159 6 192 30Q217 10 248 28Q281 0 315 27Q359 2 400 29V80H0Z" fill="var(--hero-cloud-back)"/><path d="M0 58Q29 22 64 49Q93 27 123 52Q158 16 195 45Q221 27 250 54Q283 18 320 44Q362 15 400 51V80H0Z" fill="var(--hero-cloud-front)"/></svg>
  <h2 className="relative z-10 flex flex-wrap items-center gap-x-2 text-2xl font-bold tracking-tight text-violet-ink sm:text-[30px]">Stay in the loop<svg className="size-7 shrink-0 text-[#ECA83A]" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 8l3-6m3 10 8-5m-6 10 8 1" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"/></svg></h2>
  <div className="relative grid min-h-[132px] grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] items-end gap-1 sm:min-h-[180px] sm:gap-6">
   <p className="z-10 self-start pt-2 text-sm leading-relaxed text-foreground sm:max-w-[28rem] sm:pt-4 sm:text-base">Bring your WhatsApp conversations to Bubbli, find answers and get helpful context recaps. <span aria-hidden="true" className="text-violet-ink">♥</span></p>
   <Image src="/bubbli-hero-girl-vector.svg" alt="" aria-hidden="true" data-bubbli-art="approved-laptop-girl" width={320} height={312} unoptimized priority className="relative z-[1] -mb-5 -mr-5 h-auto w-[calc(100%+1.25rem)] max-w-[250px] justify-self-end object-contain object-bottom sm:-mb-7 sm:-mr-8 sm:w-[calc(100%+2rem)]"/>
  </div>
 </div>
 <nav aria-label="Quick actions" className="relative z-10 -mt-5 grid min-w-0 grid-cols-3 gap-2 px-1 sm:-mt-7 sm:gap-4 sm:px-4">
 {[
 {href:"/conversations",label:"Add chats",icon:Phone,tone:"bubbli-quick-whatsapp"},
 {href:"/assistant",label:"Chat with assistant",icon:Sparkles,tone:"bubbli-quick-assistant"},
 {href:"/assistant?recap=1",label:"Get summaries",icon:Zap,tone:"bubbli-quick-summary"}
 ].map(({href,label,icon:Icon,tone})=><Link href={href} key={href} className="bubbli-quick-action flex min-h-[108px] min-w-0 flex-col items-center justify-center gap-2 rounded-[26px] px-2 py-3 text-center text-sm font-semibold leading-snug sm:min-h-[124px] sm:p-5"><span className={"grid size-10 shrink-0 place-items-center rounded-full sm:size-12 "+tone}><Icon className="size-6" aria-hidden/></span><span>{label}</span></Link>)}
 </nav>
 </section>
 <div className="grid items-start gap-6 lg:grid-cols-2"><Panel title="Recent conversations" action={<Link className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-link" href="/conversations">View all<ArrowRight className="size-4" aria-hidden/></Link>}>{recent.length?<div className="grid gap-2 p-2">{recent.map((m,i)=><Link key={conversationKey(m)} href="/conversations" className="bubbli-recent-card flex min-h-[76px] items-center gap-3 rounded-2xl px-3 py-3 hover:bg-accent"><span className={"grid size-10 shrink-0 place-items-center rounded-full text-sm font-medium "+["bg-violet-soft text-violet-ink","bg-mint-soft text-mint-ink","bg-peach-soft text-peach-ink"][i%3]}>{m.conversation.slice(0,1).toUpperCase()}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline justify-between gap-x-2"><p className="text-sm font-semibold [overflow-wrap:anywhere]">{m.conversation==="Local excerpts"?"Saved messages":m.conversation}</p><span className="text-xs text-muted-foreground">{m.time}</span></div><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{m.body}</p></div><ChevronRight className="size-4 shrink-0 text-violet-ink" aria-hidden/></Link>)}</div>:<EmptyState message="Import a permitted conversation to get started."/>}</Panel>
 <Panel title="Conversation highlights" action={<Link className="text-xs font-medium text-link" href="/assistant">View recap</Link>}>{recap.length?<div className="divide-y">{recap.map((g,i)=><div key={i} className="px-4 py-3"><p className="text-sm font-semibold">{g.label}</p><p className="mt-1 text-sm">{g.summary}</p><p className="mt-2 text-xs text-violet-ink">{g.tags.join(" · ")}</p></div>)}</div>:<EmptyState message="Conversation context appears automatically after your first import."/>}</Panel></div>
 {conversationIndex.topics.length>0&&<Panel title="Automatically detected topics" action={<Link href="/topics" className="text-xs font-medium text-link">View context</Link>}><div className="flex flex-wrap gap-2 p-3">{conversationIndex.topics.slice(0,6).map(t=><Link key={t.name} href="/topics" className="rounded-full bg-violet-soft px-3 py-2 text-xs text-violet-ink">{t.name} · {t.count}</Link>)}</div></Panel>}
 <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b pb-4"><Link href="/conversations" className="flex items-center gap-2 text-sm hover:text-link"><MessagesSquare className="size-4 text-mint-ink" aria-hidden/>{selectedChats.length} selected chats</Link><Link href="/topics" className="flex items-center gap-2 text-sm hover:text-link"><Hash className="size-4 text-violet-ink" aria-hidden/>{topics.filter(t=>t.following).length} followed topics</Link><Link href="/connections" className="flex items-center gap-2 text-sm hover:text-link"><Plug className="size-4 text-peach-ink" aria-hidden/>Connections</Link></div>
 <p className="text-xs text-muted-foreground">{actual.length} messages saved on this device. No live WhatsApp or external agent is connected. <Link href="/tutorial" className="text-link underline">Learn with a tutorial</Link></p>
 </div>;
}
