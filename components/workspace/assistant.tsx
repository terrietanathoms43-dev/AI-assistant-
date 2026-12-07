"use client";
import {useState,useRef,useEffect,useSyncExternalStore,useMemo} from "react";
import Link from "next/link";
import {ArrowLeft,MessageSquare,Plus,Trash2,Pencil,Copy,PanelLeft,Share2,X,Search,Sparkles,Paperclip,ClipboardList,MessageCircle,Send,ArrowDown} from "lucide-react";
import {Button} from "@/components/ui/button";
import {conversationKey} from "@/lib/intelligence";
import {replyToQuestion} from "@/lib/assistant-local";
import {prepareAIContext,readAIReply} from "@/lib/assistant-ai";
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
export function Assistant({initialQuery="",initialScope=""}:{initialQuery?:string;initialScope?:string}){
 const {messages,conversationIndex,selectedChats,assistantName,setAssistantName,threads,activeThread,setActiveThread,newThread,deleteThread,updateThread}=useWorkspace();
 const thread=threads.find(t=>t.id===activeThread)??threads[0];
 const [ai,setAI]=useState({configured:false,authorized:false});
 const [aiDialog,setAIDialog]=useState(false);const [aiConsent,setAIConsent]=useState(false);const [aiError,setAIError]=useState("");const [thinking,setThinking]=useState(false);
 const pending=useRef(false);
 useEffect(()=>{let alive=true;fetch("/api/assistant",{cache:"no-store"}).then(r=>r.json()).then(v=>{if(alive)setAI({configured:v.configured===true,authorized:v.authorized===true});}).catch(()=>{});return()=>{alive=false;};},[]);
 const [query,setQuery]=useState(initialQuery);const [history,setHistory]=useState(false);
 const desktop=useSyncExternalStore(subscribeDesktop,getDesktop,getServerDesktop);
 const drawer=useRef<HTMLDialogElement>(null);
 const historyToggle=useRef<HTMLButtonElement>(null);
 const [naming,setNaming]=useState(false);const [name,setName]=useState(assistantName);const [feedback,setFeedback]=useState("");
 const [deleting,setDeleting]=useState<string|null>(null);
 const [historyQuery,setHistoryQuery]=useState("");
 
 const layoutRef=useRef<HTMLElement>(null);
 const composer=useRef<HTMLTextAreaElement>(null);
 const last=useRef<HTMLDivElement>(null);
 const pinned=useRef(true);
 const [showJump,setShowJump]=useState(false);
 const options=useMemo(()=>{const map=new Map(messages.map(m=>[conversationKey(m),m.conversation]));for(const c of selectedChats)map.set("selected:"+c.id,c.label);return map;},[messages,selectedChats]);
 const initialApplied=useRef(false);
 useEffect(()=>{if(!initialApplied.current&&initialScope&&options.has(initialScope)){initialApplied.current=true;updateThread({...thread,scope:initialScope});}},[initialScope,options,thread,updateThread]);
 const safeScope=thread.scope==="all"||options.has(thread.scope)?thread.scope:"";
 useEffect(()=>{if(pinned.current&&thread.turns.length)last.current?.scrollIntoView({block:"end"});},[activeThread,thread.turns.length]);
 useEffect(()=>{
  function handleBack(e:Event){
   if(history){e.preventDefault();setHistory(false);setDeleting(null);setHistoryQuery("");requestAnimationFrame(()=>historyToggle.current?.focus());}
   else if(aiDialog){e.preventDefault();setAIDialog(false);setAIConsent(false);}
   else if(naming){e.preventDefault();setNaming(false);}
   else {const exit=layoutRef.current?.querySelector<HTMLAnchorElement>(".bubbli-assistant-exit");if(exit){e.preventDefault();exit.click();}}
  }
  window.addEventListener("bubbli:back",handleBack);return()=>window.removeEventListener("bubbli:back",handleBack);
 },[history,aiDialog,naming]);
 useEffect(()=>{
  // Android browsers may resize only the visual viewport when their keyboard opens.
  const viewport=window.visualViewport;
  const layout=layoutRef.current;
  if(!viewport||!layout)return;
  const fit=()=>{layout.style.setProperty("--bubbli-chat-height",viewport.height+"px");layout.style.setProperty("--bubbli-chat-top",viewport.offsetTop+"px");if(pinned.current)requestAnimationFrame(()=>{if(pinned.current)last.current?.scrollIntoView({block:"end"});});};
  fit();viewport.addEventListener("resize",fit);viewport.addEventListener("scroll",fit);
  return ()=>{viewport.removeEventListener("resize",fit);viewport.removeEventListener("scroll",fit);};
 },[]);

 useEffect(()=>{
  const dialog=drawer.current;
  if(!dialog)return;
  if(history&&!desktop){if(!dialog.open)dialog.showModal();}
  else if(dialog.open)dialog.close();
 },[history,desktop]);
 function closeHistory(){setHistory(false);setDeleting(null);setHistoryQuery("");requestAnimationFrame(()=>historyToggle.current?.focus());}
 function startThread(){if(pending.current)return;pinned.current=true;setShowJump(false);newThread();setQuery("");setFeedback("");setDeleting(null);if(!desktop)closeHistory();}

 function enableAI(){
  if(!aiConsent){setAIError("Confirm permission to process relevant messages with OpenAI.");return;}
  if(!ai.authorized){setAIError("Sign in to your Bubbli account to use AI.");return;}
  setAIError("");setAIDialog(false);setFeedback("AI enabled. Send your question.");
 }
 async function submit(){
  const text=query.trim();if(!text||text.length>2000||!safeScope||thread.turns.length>=99||pending.current)return;
  if(ai.configured&&(!ai.authorized||!aiConsent)){setAIDialog(true);return;}
  pinned.current=true;setShowJump(false);
  const currentThread={...thread,scope:safeScope};
  const userTurn={id:crypto.randomUUID(),role:"user" as const,text};
  if(!ai.configured){
   const reply=replyToQuestion(messages,currentThread,text,conversationIndex);
   updateThread({...currentThread,scope:reply.scope,title:thread.turns.length?thread.title:text.slice(0,48),turns:[...thread.turns,userTurn,{id:crypto.randomUUID(),role:"assistant",text:reply.text,sourceIds:reply.sourceIds,draft:reply.draft}]});setQuery("");setFeedback("");return;
  }
  pending.current=true;setThinking(true);setFeedback("");setQuery("");
  const prepared=prepareAIContext(messages,currentThread,text);
  const next={...currentThread,scope:prepared.scope,title:thread.turns.length?thread.title:text.slice(0,48),turns:[...thread.turns,userTurn]};
  updateThread(next);
  try{
   const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"answer",consent:true,...prepared}),signal:AbortSignal.timeout(55000)});
   const data=await response.json();
   if(response.status===401){setAI({...ai,authorized:false});setAIDialog(true);throw Error("Your sign-in session expired. Sign in again and retry.");}
   const reply=readAIReply(data.reply,prepared.evidence.map(m=>m.id));
   if(!response.ok||!reply)throw Error(typeof data.error==="string"?data.error:"AI unavailable.");
   await updateThread({...next,turns:[...next.turns,{id:crypto.randomUUID(),role:"assistant",text:reply.text,sourceIds:reply.sourceIds,draft:reply.draft}]});
  }catch(e){setFeedback(e instanceof Error?e.message:"AI request failed. Retry.");setQuery(text);await updateThread(currentThread);}
  finally{pending.current=false;setThinking(false);}
 }
 function switchThread(id:string){if(pending.current)return;pinned.current=true;setShowJump(false);setActiveThread(id);setQuery("");setFeedback("");setDeleting(null);if(!desktop)closeHistory();}
 const visibleThreads=[...threads].reverse().filter(t=>t.title.toLowerCase().includes(historyQuery.trim().toLowerCase()));
 const activeCategory=selectedChats.find(chat=>"selected:"+chat.id===safeScope)?.category;
 const historyContent=<div className="flex min-h-0 flex-1 flex-col gap-3">
 <div className="flex items-center gap-2"><BubbleMascot className="size-9 shrink-0"/><h2 id="assistant-history-title" className="min-w-0 flex-1 text-sm font-semibold text-violet-ink">Your chats</h2><button type="button" aria-label="Close chat history" className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent" onClick={closeHistory}><X className="size-5" aria-hidden/></button></div>
 <label className="bubbli-inbox-search flex min-h-11 min-w-0 items-center gap-2 rounded-full border bg-card px-3"><Search className="size-4 shrink-0 text-violet-ink" aria-hidden/><input className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" aria-label="Search chat history" placeholder="Find a chat" value={historyQuery} onChange={e=>setHistoryQuery(e.target.value)}/></label>
 <div className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto"><p className="px-2 pt-1 text-xs font-semibold text-muted-foreground">Saved on this device</p>
 {visibleThreads.length?visibleThreads.map(t=><div key={t.id} className="bubbli-history-row flex min-w-0 items-center gap-1 rounded-xl" data-active={t.id===thread.id}><button className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-sm leading-snug" aria-label={"Open "+t.title} aria-current={t.id===thread.id?"true":undefined} onClick={()=>switchThread(t.id)}><MessageSquare className="size-4 shrink-0 text-violet-ink" aria-hidden/><span className="line-clamp-2 [overflow-wrap:anywhere]">{t.title}</span></button><button className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted" aria-label={"Delete "+t.title} onClick={()=>setDeleting(t.id)}><Trash2 className="size-4" aria-hidden/></button></div>):<p className="px-2 py-3 text-sm text-muted-foreground">No matching chats.</p>}</div>
 {deleting&&<div className="grid gap-2 rounded-xl border bg-card p-3"><p className="text-sm">Delete this assistant chat?</p><div className="flex flex-wrap gap-2"><Button onClick={()=>{deleteThread(deleting);setDeleting(null);setQuery("");setFeedback("");}}>Delete chat</Button><Button onClick={()=>setDeleting(null)}>Cancel</Button></div></div>}
 <div className="flex justify-center pt-2"><CloudArt className="w-28"/></div>
 <Button variant="primary" aria-label="New chat" className="bubbli-new-chat w-full min-h-11 justify-center rounded-full" onClick={startThread}><Plus className="size-4" aria-hidden/>New chat</Button>
 </div>;
 return <section ref={layoutRef} className={"bubbli-assistant-layout grid min-w-0 gap-3 "+(history&&desktop?"lg:grid-cols-[240px_minmax(0,1fr)]":"grid-cols-1")}>
 {history&&desktop&&<aside id="assistant-history-desktop" aria-labelledby="assistant-history-title" className="bubbli-history-panel flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[24px] border p-3">{historyContent}</aside>}
 <dialog ref={drawer} id="assistant-history-mobile" aria-labelledby={!desktop&&history?"assistant-history-title":undefined} className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-[min(320px,calc(100vw-2rem))] max-w-none overflow-hidden rounded-r-[24px] border-r bg-card text-foreground backdrop:bg-black/35" onCancel={e=>{e.preventDefault();closeHistory();}} onClick={e=>{if(e.target===e.currentTarget){const rect=e.currentTarget.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeHistory();}}}>
 {!desktop&&history&&<div className="bubbli-history-panel flex h-full min-h-0 flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">{historyContent}</div>}
 </dialog>
 <div className="bubbli-assistant-shell flex min-w-0 flex-col overflow-hidden rounded-[24px] border bg-card">
 <header className="bubbli-assistant-header flex shrink-0 items-center gap-1 border-b px-2 py-1"><Link href="/" aria-label="Exit assistant" className="bubbli-assistant-exit grid size-11 shrink-0 place-items-center rounded-full text-violet-ink hover:bg-violet-soft md:hidden"><ArrowLeft className="size-5" aria-hidden/></Link><button ref={historyToggle} type="button" className="grid size-11 shrink-0 place-items-center rounded-full text-violet-ink hover:bg-violet-soft" aria-label="Chat history" aria-expanded={history} aria-controls={desktop?(history?"assistant-history-desktop":undefined):"assistant-history-mobile"} onClick={()=>history?closeHistory():setHistory(true)}><PanelLeft className="size-5" aria-hidden/></button><span className="bubbli-header-mascot grid size-8 shrink-0 place-items-center rounded-full bg-violet-soft text-violet-ink"><BubbleMascot className="size-6"/></span><div className="min-w-0 flex-1"><p className="flex items-center gap-1 text-sm font-bold leading-tight text-violet-ink"><span className="truncate">{assistantName}</span><Sparkles className="size-4 shrink-0 text-[#DFA73F]" aria-hidden/></p><label className="flex min-w-0 items-center text-xs text-muted-foreground"><span className="sr-only">Conversation context</span><select aria-label="Conversation context" value={safeScope} className="bubbli-header-context w-full min-w-0 rounded-md bg-transparent text-xs leading-tight" disabled={thinking} onChange={e=>updateThread({...thread,scope:e.target.value})}>{!safeScope&&<option value="">Choose context</option>}<option value="all">All chats</option>{[...options].map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label><span className="sr-only">{ai.configured?"OpenAI assistant available":"Local assistant"}</span></div><button className="grid size-11 shrink-0 place-items-center rounded-full text-violet-ink hover:bg-accent" aria-label="Name assistant" onClick={()=>{setName(assistantName);setNaming(v=>!v);}}><Pencil className="size-4" aria-hidden/></button>{!history&&<Button className="size-11 shrink-0 rounded-full p-0" aria-label="New chat" onClick={startThread}><Plus className="size-4" aria-hidden/></Button>}</header>
 {naming&&<form className="flex flex-wrap items-end gap-2 border-b p-3" onSubmit={async e=>{e.preventDefault();if(await setAssistantName(name))setNaming(false);}}><label className="grid min-w-0 flex-1 gap-1 text-xs font-medium">Assistant name<input className="min-h-11 min-w-0 rounded-md border bg-background px-3" value={name} maxLength={40} required onChange={e=>setName(e.target.value)}/></label><Button type="submit" variant="primary">Save name</Button></form>}
 <div className="bubbli-assistant-topic hidden shrink-0 flex-wrap md:flex items-center justify-between gap-2 border-b px-4 py-2.5"><h2 className="min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere]">{thread.title==="New chat"?"New conversation":thread.title}</h2>{activeCategory&&activeCategory!=="Uncategorized"?<span className="bubbli-category-tag rounded-full px-2 py-1 text-xs font-medium" data-category={activeCategory}>{activeCategory}</span>:null}<span className="rounded-full bg-violet-soft px-2 py-1 text-xs font-medium text-violet-ink">{safeScope==="all"?"All chats":options.get(safeScope)??"Choose context"}</span></div>
 <div className="relative min-h-0 flex-1"><div onScroll={e=>{const el=e.currentTarget;pinned.current=el.scrollHeight-el.scrollTop-el.clientHeight<96;setShowJump(!pinned.current);}} className="bubbli-assistant-paper h-full space-y-3 overflow-y-auto p-3 sm:p-5" aria-live="polite" aria-label="Conversation messages">
 {!thread.turns.length&&<div className="mx-auto max-w-md py-6 text-center sm:py-10"><div className="mx-auto flex justify-center"><HeadphoneMascot className="w-28 sm:w-36"/></div><h2 className="mt-4 text-xl font-semibold">What would you like to know?</h2><p className="mt-2 text-sm text-muted-foreground">Ask {assistantName} about a conversation, request a recap, or prepare a reply. Your imported conversations provide context automatically.</p><div className="mt-5 flex flex-wrap justify-center gap-2">{[{label:"Get a recap",prompt:"Give me a recap of my shared conversations."},{label:"Find a conversation",prompt:"Show conversation "},{label:"Prepare a reply",prompt:"Create a response for "}].map(item=><button type="button" key={item.label} className="bubbli-assistant-suggestion min-h-11 rounded-full px-3 text-sm font-medium" onClick={()=>{setQuery(item.prompt);composer.current?.focus();}}>{item.label}</button>)}</div></div>}
 {thread.turns.map(turn=><div key={turn.id} data-role={turn.role} className={turn.role==="user"?"bubbli-user-bubble ml-auto w-fit max-w-[88%] rounded-[20px] rounded-br-sm px-3 py-2":"bubbli-assistant-bubble mr-auto w-fit max-w-[96%] rounded-[20px] rounded-bl-sm border px-3 py-2"}>{turn.role==="assistant"&&<p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-violet-ink"><BubbleMascot className="size-5 shrink-0"/>{assistantName}</p>}<div className={turn.role==="assistant"&&turn.text.startsWith("Here is a local evidence recap")?"bubbli-recap rounded-xl p-3":""}>{turn.role==="assistant"&&turn.text.startsWith("Here is a local evidence recap")&&<p className="mb-2 flex items-center gap-2 text-sm font-semibold text-violet-ink"><ClipboardList className="size-4" aria-hidden/>Context recap</p>}<p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">{turn.text}</p></div>
 {turn.sourceIds?.length? <details className="bubbli-evidence-box mt-2 rounded-xl border"><summary className="min-h-9 cursor-pointer px-2.5 py-2 text-xs font-medium text-violet-ink"><Paperclip className="mr-1 inline size-4" aria-hidden/>Sources ({messages.filter(m=>turn.sourceIds?.includes(m.id)).length})</summary><div className="grid gap-2 border-t p-2">{turn.sourceIds.map(id=>messages.find(m=>m.id===id)).filter(m=>m!==undefined).map(m=><div key={m.id} className="bubbli-source-card min-w-0 rounded-xl border"><div className="flex items-center gap-2 px-3 pt-3 text-xs font-semibold text-mint-ink"><MessageCircle className="size-4 shrink-0" aria-hidden/>{m.imported?(m.id.startsWith("backup:")?"WhatsApp backup":"Previously imported WhatsApp chat"):m.source==="demo"?"Sample conversation":"Shared excerpt"}</div><Evidence message={m}/></div>)}</div></details>:null}
 {turn.draft!==undefined&&<div className="bubbli-evidence-box mt-3 grid gap-2 rounded-2xl border p-3"><label className="grid gap-1 text-sm">Review response<textarea className="min-w-0 rounded-md border bg-background p-2 text-sm" rows={3} value={turn.draft} onChange={e=>updateThread({...thread,turns:thread.turns.map(t=>t.id===turn.id?{...t,draft:e.target.value.slice(0,2000)}:t)})}/></label><div className="flex flex-wrap gap-2"><Button disabled={!turn.draft?.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(turn.draft??"");setFeedback("Draft copied. Select the intended chat in WhatsApp and send it yourself.");}catch{setFeedback("Copy unavailable. Select the draft text manually.");}}}><Copy className="size-4" aria-hidden/>Copy draft</Button><Button variant="primary" disabled={!turn.draft?.trim()} onClick={async()=>{if(!navigator.share){setFeedback("Sharing is unavailable in this browser. Copy the draft and open WhatsApp.");return;}try{await navigator.share({text:turn.draft});setFeedback("Draft handed to the system share menu. Confirm the recipient and sending in WhatsApp; delivery is not verified.");}catch{setFeedback("Sharing cancelled or unavailable. Nothing has been confirmed as sent.");}}}><Share2 className="size-4" aria-hidden/>Share reviewed reply</Button></div></div>}</div>)}
 {thinking&&<p role="status" className="bubbli-thinking flex items-center gap-2 px-2 py-2 text-sm text-muted-foreground"><span className="bubbli-thinking-dot" aria-hidden/><span className="bubbli-thinking-dot" aria-hidden/><span className="bubbli-thinking-dot" aria-hidden/>Bubbli is thinking…</p>}
 <div ref={last}/>
 </div>{showJump&&<button type="button" aria-label="Jump to latest message" onClick={()=>{pinned.current=true;setShowJump(false);last.current?.scrollIntoView({block:"end"});}} className="bubbli-jump-latest absolute bottom-3 right-3 grid size-11 place-items-center rounded-full border bg-card text-violet-ink shadow-sm"><ArrowDown className="size-5" aria-hidden/></button>}</div>
 {aiDialog&&<div className="border-t bg-card p-3"><p className="text-sm font-semibold">Enable OpenAI assistant</p><p className="mt-1 text-xs text-muted-foreground">Relevant imported messages and your questions will be sent to OpenAI to generate answers. Bubbli does not store them on its server. Provider data policies apply. Only share conversations you have permission to process.</p>{!ai.authorized&&<Link href="/login" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-link">Sign in to use AI</Link>}<label className="mt-2 flex gap-2 text-xs"><input type="checkbox" checked={aiConsent} onChange={e=>setAIConsent(e.target.checked)}/>Allow AI analysis of relevant imported messages during this session.</label>{aiError&&<p role="alert" className="mt-1 text-xs text-muted-foreground">{aiError}</p>}<div className="mt-2 flex gap-2"><Button variant="primary" disabled={!aiConsent||!ai.authorized} onClick={enableAI}>Enable AI</Button><Button onClick={()=>{setAIDialog(false);setAIConsent(false);}}>Cancel</Button></div></div>}
 <form className="bubbli-assistant-composer grid shrink-0 gap-1 border-t px-2 py-1 sm:px-3" onSubmit={e=>{e.preventDefault();submit();}}>

 <div className="flex min-w-0 items-end gap-1.5"><div className="bubbli-composer-field flex min-w-0 flex-1 items-center gap-1 rounded-[24px] border bg-card px-2"><textarea ref={composer} aria-label="Message assistant" className="bubbli-message-input min-h-10 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-base leading-5 outline-none" rows={1} maxLength={2000} placeholder={"Message "+assistantName+"…"} value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}}/></div><Button type="submit" variant="primary" className="bubbli-send-button size-11 shrink-0 rounded-full p-0" aria-label="Send message" disabled={thinking||!query.trim()||!safeScope||thread.turns.length>=99}><Send className="size-5" aria-hidden/></Button></div>
 {feedback&&<p className="text-xs leading-snug text-muted-foreground" role="status">{feedback}</p>}
 </form></div></section>;
}
