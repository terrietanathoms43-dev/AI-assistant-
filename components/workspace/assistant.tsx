"use client";
import {useState,useRef,useEffect} from "react";
import {ArrowUp,MessageSquare,Plus,Trash2,Pencil,Copy,Menu,Share2} from "lucide-react";
import {Button} from "@/components/ui/button";
import {conversationKey} from "@/lib/intelligence";
import {replyToQuestion} from "@/lib/assistant-local";
import type {AssistantThread} from "@/lib/types";
import {useWorkspace} from "./provider";
import {Evidence} from "./evidence";
import {BubbleMascot} from "@/components/shell/brand-mark";
export function Assistant(){
 const {messages,selectedChats,assistantName,setAssistantName,threads,activeThread,setActiveThread,newThread,deleteThread,updateThread}=useWorkspace();
 const thread=threads.find(t=>t.id===activeThread)??threads[0];
 const [query,setQuery]=useState("");const [history,setHistory]=useState(false);
 const [naming,setNaming]=useState(false);const [name,setName]=useState(assistantName);const [feedback,setFeedback]=useState("");
 const [deleting,setDeleting]=useState<string|null>(null);
 const last=useRef<HTMLDivElement>(null);
 const options=new Map(messages.map(m=>[conversationKey(m),m.conversation]));for(const c of selectedChats)options.set("selected:"+c.id,c.label);
 const safeScope=thread.scope==="all"||options.has(thread.scope)?thread.scope:"";
 useEffect(()=>{last.current?.scrollIntoView({block:"nearest"});},[activeThread,thread.turns.length]);
 function submit(){
  const text=query.trim();if(!text||text.length>2000||!safeScope||thread.turns.length>=100)return;
  const reply=replyToQuestion(messages,{...thread,scope:safeScope},text);
  const next:AssistantThread={...thread,scope:reply.scope,title:thread.turns.length?thread.title:text.slice(0,48),turns:[...thread.turns,{id:crypto.randomUUID(),role:"user",text},{id:crypto.randomUUID(),role:"assistant",text:reply.text,sourceIds:reply.sourceIds,draft:reply.draft}]};
  updateThread(next);setQuery("");setFeedback("");
 }
 function switchThread(id:string){setActiveThread(id);setQuery("");setFeedback("");setHistory(false);setDeleting(null);}
 return <section className="grid min-w-0 gap-3 lg:grid-cols-[220px_minmax(0,1fr)]">
 <aside className={(history?"block":"hidden")+" bubbli-paper rounded-xl border bg-card p-3 lg:block"} aria-label="Assistant chat history">
 <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-semibold">Your chats</h2><Button aria-label="New chat" onClick={()=>{newThread();setQuery("");setFeedback("");setHistory(false);}}><Plus className="size-4" aria-hidden/>New</Button></div>
 <div className="mt-3 grid max-h-[60vh] gap-1 overflow-y-auto">{threads.map(t=><div key={t.id} className={"flex min-w-0 items-center gap-1 rounded-md "+(t.id===thread.id?"bg-accent":"")}><button className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-2 text-left text-sm" aria-current={t.id===thread.id?"true":undefined} onClick={()=>switchThread(t.id)}><MessageSquare className="size-4 shrink-0" aria-hidden/><span className="truncate">{t.title}</span></button><button className="grid size-10 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted" aria-label={"Delete "+t.title} onClick={()=>setDeleting(t.id)}><Trash2 className="size-4" aria-hidden/></button></div>)}</div>
 {deleting&&<div className="mt-3 grid gap-2 border-t pt-3"><p className="text-xs">Delete this assistant chat?</p><div className="flex flex-wrap gap-2"><Button onClick={()=>{deleteThread(deleting);setDeleting(null);setQuery("");setFeedback("");}}>Delete chat</Button><Button onClick={()=>setDeleting(null)}>Cancel</Button></div></div>}
 </aside>
 <div className="flex min-h-[60vh] min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
 <header className="flex flex-wrap items-center gap-2 border-b p-3"><button className="grid size-10 place-items-center rounded-md border lg:hidden" aria-label="Chat history" aria-expanded={history} onClick={()=>setHistory(v=>!v)}><Menu className="size-5" aria-hidden/></button><span className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-soft text-violet-ink"><BubbleMascot className="size-8"/></span><div className="min-w-0 flex-1"><p className="truncate font-semibold">{assistantName}</p><p className="text-xs text-muted-foreground">Local context mode</p></div><button className="grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-accent" aria-label="Name assistant" onClick={()=>{setName(assistantName);setNaming(v=>!v);}}><Pencil className="size-4" aria-hidden/></button><Button className="lg:hidden" aria-label="New chat" onClick={()=>{newThread();setQuery("");setFeedback("");}}><Plus className="size-4" aria-hidden/></Button></header>
 {naming&&<form className="flex flex-wrap items-end gap-2 border-b p-3" onSubmit={e=>{e.preventDefault();if(setAssistantName(name))setNaming(false);}}><label className="grid min-w-0 flex-1 gap-1 text-xs font-medium">Assistant name<input className="min-h-11 min-w-0 rounded-md border bg-background px-3" value={name} maxLength={40} required onChange={e=>setName(e.target.value)}/></label><Button type="submit" variant="primary">Save name</Button></form>}
 <div className="bubbli-chat-paper flex-1 space-y-5 p-4 sm:p-6" aria-live="polite">
 {!thread.turns.length&&<div className="mx-auto max-w-md py-10 text-center"><span className="mx-auto grid size-20 place-items-center rounded-full bg-violet-soft"><BubbleMascot className="size-16"/></span><h2 className="mt-4 text-xl font-semibold">What would you like to know?</h2><p className="mt-2 text-sm text-muted-foreground">Ask {assistantName} about a conversation, request a recap, or prepare a reply. Only shared local evidence is available.</p></div>}
 {thread.turns.map(turn=><div key={turn.id} className={turn.role==="user"?"ml-auto max-w-[90%] rounded-2xl rounded-br-sm bg-violet-soft px-4 py-3 text-violet-ink":"mr-auto max-w-[95%] rounded-2xl rounded-bl-sm border bg-card px-4 py-3"}>{turn.role==="assistant"&&<p className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground"><BubbleMascot className="size-7 shrink-0"/>{assistantName}</p>}<p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">{turn.text}</p>
 {turn.sourceIds?.length? <details className="mt-3 rounded-lg border"><summary className="cursor-pointer px-3 py-2 text-sm font-medium">Conversation evidence ({messages.filter(m=>turn.sourceIds?.includes(m.id)).length})</summary><div className="divide-y border-t">{turn.sourceIds.map(id=>messages.find(m=>m.id===id)).filter(m=>m!==undefined).map(m=><Evidence key={m.id} message={m}/>)}</div></details>:null}
 {turn.draft!==undefined&&<div className="mt-3 grid gap-2 rounded-lg border p-3"><label className="grid gap-1 text-sm">Review response<textarea className="min-w-0 rounded-md border bg-background p-2 text-sm" rows={3} value={turn.draft} onChange={e=>updateThread({...thread,turns:thread.turns.map(t=>t.id===turn.id?{...t,draft:e.target.value.slice(0,2000)}:t)})}/></label><div className="flex flex-wrap gap-2"><Button disabled={!turn.draft?.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(turn.draft??"");setFeedback("Draft copied. Select the intended chat in WhatsApp and send it yourself.");}catch{setFeedback("Copy unavailable. Select the draft text manually.");}}}><Copy className="size-4" aria-hidden/>Copy draft</Button><Button variant="primary" disabled={!turn.draft?.trim()} onClick={async()=>{if(!navigator.share){setFeedback("Sharing is unavailable in this browser. Copy the draft and open WhatsApp.");return;}try{await navigator.share({text:turn.draft});setFeedback("Draft handed to the system share menu. Confirm the recipient and sending in WhatsApp; delivery is not verified.");}catch{setFeedback("Sharing cancelled or unavailable. Nothing has been confirmed as sent.");}}}><Share2 className="size-4" aria-hidden/>Share reviewed reply</Button></div></div>}</div>)}
 <div ref={last}/>
 </div>
 <form className="sticky bottom-0 grid gap-2 border-t bg-card p-3" onSubmit={e=>{e.preventDefault();submit();}}>
 <label className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">Conversation context<select value={safeScope} className="max-w-full min-h-9 min-w-0 rounded-md border bg-background px-2 text-sm" onChange={e=>updateThread({...thread,scope:e.target.value})}>{!safeScope&&<option value="">Choose context</option>}<option value="all">All shared conversations</option>{[...options].map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>
 <div className="flex min-w-0 items-end gap-2 rounded-2xl border bg-background p-2"><textarea aria-label="Message assistant" className="min-h-12 min-w-0 flex-1 resize-y bg-transparent p-2 text-sm outline-none" rows={2} maxLength={2000} placeholder={"Message "+assistantName+"…"} value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}}/><Button type="submit" variant="primary" className="size-11 shrink-0 rounded-full p-0" aria-label="Send message" disabled={!query.trim()||!safeScope||thread.turns.length>=100}><ArrowUp className="size-5" aria-hidden/></Button></div>
 <p className="text-xs text-muted-foreground">{feedback||"Session only. No live AI model or automatic WhatsApp sending."}</p>
 </form></div></section>;
}
