"use client";
import {useState,useRef,useEffect,useSyncExternalStore} from "react";
import {ArrowUp,MessageSquare,Plus,Trash2,Pencil,Copy,PanelLeft,Share2,X} from "lucide-react";
import {Button} from "@/components/ui/button";
import {conversationKey} from "@/lib/intelligence";
import {replyToQuestion} from "@/lib/assistant-local";
import type {AssistantThread} from "@/lib/types";
import {useWorkspace} from "./provider";
import {Evidence} from "./evidence";
import {BubbleMascot} from "@/components/shell/brand-mark";
import {CloudArt,HeadphoneMascot} from "./welcome-art";
const desktopQuery="(min-width: 1024px)";
function subscribeDesktop(onChange:()=>void){
 const media=window.matchMedia(desktopQuery);
 media.addEventListener("change",onChange);
 return ()=>media.removeEventListener("change",onChange);
}
function getDesktop(){return window.matchMedia(desktopQuery).matches;}
function getServerDesktop(){return false;}
export function Assistant({initialQuery=""}:{initialQuery?:string}){
 const {messages,selectedChats,assistantName,setAssistantName,threads,activeThread,setActiveThread,newThread,deleteThread,updateThread}=useWorkspace();
 const thread=threads.find(t=>t.id===activeThread)??threads[0];
 const [query,setQuery]=useState(initialQuery);const [history,setHistory]=useState(false);
 const desktop=useSyncExternalStore(subscribeDesktop,getDesktop,getServerDesktop);
 const drawer=useRef<HTMLDialogElement>(null);
 const historyToggle=useRef<HTMLButtonElement>(null);
 const [naming,setNaming]=useState(false);const [name,setName]=useState(assistantName);const [feedback,setFeedback]=useState("");
 const [deleting,setDeleting]=useState<string|null>(null);
 const last=useRef<HTMLDivElement>(null);
 const options=new Map(messages.map(m=>[conversationKey(m),m.conversation]));for(const c of selectedChats)options.set("selected:"+c.id,c.label);
 const safeScope=thread.scope==="all"||options.has(thread.scope)?thread.scope:"";
 useEffect(()=>{last.current?.scrollIntoView({block:"nearest"});},[activeThread,thread.turns.length]);
 useEffect(()=>{
  const dialog=drawer.current;
  if(!dialog)return;
  if(history&&!desktop){if(!dialog.open)dialog.showModal();}
  else if(dialog.open)dialog.close();
 },[history,desktop]);
 function closeHistory(){setHistory(false);setDeleting(null);requestAnimationFrame(()=>historyToggle.current?.focus());}
 function startThread(){newThread();setQuery("");setFeedback("");setDeleting(null);if(!desktop)closeHistory();}

 function submit(){
  const text=query.trim();if(!text||text.length>2000||!safeScope||thread.turns.length>=100)return;
  const reply=replyToQuestion(messages,{...thread,scope:safeScope},text);
  const next:AssistantThread={...thread,scope:reply.scope,title:thread.turns.length?thread.title:text.slice(0,48),turns:[...thread.turns,{id:crypto.randomUUID(),role:"user",text},{id:crypto.randomUUID(),role:"assistant",text:reply.text,sourceIds:reply.sourceIds,draft:reply.draft}]};
  updateThread(next);setQuery("");setFeedback("");
 }
 function switchThread(id:string){setActiveThread(id);setQuery("");setFeedback("");setDeleting(null);if(!desktop)closeHistory();}
 const historyContent=<div className="flex min-h-0 flex-1 flex-col gap-2">
 <div className="flex items-center gap-2"><BubbleMascot className="size-9 shrink-0"/><h2 id="assistant-history-title" className="min-w-0 flex-1 text-sm font-semibold">Your chats</h2><button type="button" aria-label="Close chat history" className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-accent" onClick={closeHistory}><X className="size-5" aria-hidden/></button></div>
 <Button variant="primary" aria-label="New chat" className="w-full min-h-11 justify-center" onClick={startThread}><Plus className="size-4" aria-hidden/>New chat</Button>
 <div className="mt-3 grid min-h-0 flex-1 content-start gap-1 overflow-y-auto">{threads.map(t=><div key={t.id} className={"flex min-w-0 items-center gap-1 rounded-md "+(t.id===thread.id?"bg-accent":"")}><button className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-2 text-left text-sm" aria-current={t.id===thread.id?"true":undefined} onClick={()=>switchThread(t.id)}><MessageSquare className="size-4 shrink-0" aria-hidden/><span className="truncate">{t.title}</span></button><button className="grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted" aria-label={"Delete "+t.title} onClick={()=>setDeleting(t.id)}><Trash2 className="size-4" aria-hidden/></button></div>)}</div>
 {deleting&&<div className="mt-3 grid gap-2 border-t pt-3"><p className="text-xs">Delete this assistant chat?</p><div className="flex flex-wrap gap-2"><Button onClick={()=>{deleteThread(deleting);setDeleting(null);setQuery("");setFeedback("");}}>Delete chat</Button><Button onClick={()=>setDeleting(null)}>Cancel</Button></div></div>}
 <div className="mt-auto flex justify-center pt-4"><CloudArt className="w-24"/></div>
 </div>;
 return <section className={"grid min-w-0 gap-3 "+(history&&desktop?"lg:grid-cols-[240px_minmax(0,1fr)]":"grid-cols-1")}>
 {history&&desktop&&<aside id="assistant-history-desktop" aria-labelledby="assistant-history-title" className="bubbli-paper sticky top-4 flex max-h-[calc(100dvh-2rem)] min-w-0 flex-col self-start overflow-hidden rounded-xl border bg-card p-3">{historyContent}</aside>}
 <dialog ref={drawer} id="assistant-history-mobile" aria-labelledby={!desktop&&history?"assistant-history-title":undefined} className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-[min(320px,calc(100vw-2rem))] max-w-none overflow-hidden border-r bg-card text-foreground backdrop:bg-black/35" onCancel={e=>{e.preventDefault();closeHistory();}} onClick={e=>{if(e.target===e.currentTarget){const rect=e.currentTarget.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeHistory();}}}>
 {!desktop&&history&&<div className="bubbli-paper flex h-full min-h-0 flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">{historyContent}</div>}
 </dialog>
 <div className="flex min-h-[60vh] min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
 <header className="flex flex-wrap items-center gap-2 border-b p-3"><button ref={historyToggle} type="button" className="grid size-11 shrink-0 place-items-center rounded-lg border text-violet-ink hover:bg-violet-soft" aria-label="Chat history" aria-expanded={history} aria-controls={desktop?(history?"assistant-history-desktop":undefined):"assistant-history-mobile"} onClick={()=>history?closeHistory():setHistory(true)}><PanelLeft className="size-5" aria-hidden/></button><span className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-soft text-violet-ink"><BubbleMascot className="size-8"/></span><div className="min-w-0 flex-1"><p className="truncate font-semibold">{assistantName}</p><p className="text-xs text-muted-foreground">Local context mode</p></div><button className="grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent" aria-label="Name assistant" onClick={()=>{setName(assistantName);setNaming(v=>!v);}}><Pencil className="size-4" aria-hidden/></button>{!history&&<Button className="min-h-11" aria-label="New chat" onClick={startThread}><Plus className="size-4" aria-hidden/></Button>}</header>
 {naming&&<form className="flex flex-wrap items-end gap-2 border-b p-3" onSubmit={e=>{e.preventDefault();if(setAssistantName(name))setNaming(false);}}><label className="grid min-w-0 flex-1 gap-1 text-xs font-medium">Assistant name<input className="min-h-11 min-w-0 rounded-md border bg-background px-3" value={name} maxLength={40} required onChange={e=>setName(e.target.value)}/></label><Button type="submit" variant="primary">Save name</Button></form>}
 <div className="bubbli-chat-paper flex-1 space-y-5 p-4 sm:p-6" aria-live="polite">
 {!thread.turns.length&&<div className="mx-auto max-w-md py-10 text-center"><div className="mx-auto flex justify-center"><HeadphoneMascot className="w-28 sm:w-36"/></div><h2 className="mt-4 text-xl font-semibold">What would you like to know?</h2><p className="mt-2 text-sm text-muted-foreground">Ask {assistantName} about a conversation, request a recap, or prepare a reply. Only shared local evidence is available.</p></div>}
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
