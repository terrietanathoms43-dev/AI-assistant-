"use client";
import {useState} from "react";
import {Search,Plus,ChevronDown} from "lucide-react";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {EmptyState} from "@/components/empty-state";
import {searchMessages} from "@/lib/intelligence";
import {useWorkspace} from "./provider";
import {Evidence} from "./evidence";
const inputClass="w-full min-w-0 min-h-11 rounded-md border bg-background px-3 py-2 text-sm sm:min-h-9";
export function Conversations(){
 const {messages,addExcerpt,clearExcerpts}=useWorkspace();
 const [query,setQuery]=useState("");
 const [source,setSource]=useState("all");
 const [text,setText]=useState("");
 const [consent,setConsent]=useState(false);
 const [feedback,setFeedback]=useState("");
 const [adding,setAdding]=useState(false);
 const found=searchMessages(messages.filter(m=>source==="all"||m.conversation===source),query);
 return <div className="grid gap-4">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <p className="text-xs text-muted-foreground">Shared and sample conversations only</p>
   <Button variant="primary" aria-expanded={adding} aria-controls={adding?"add-excerpt":undefined} onClick={()=>{if(adding){setText("");setConsent(false);setFeedback("");}setAdding(v=>!v);}} className="min-h-11 sm:min-h-9">{adding?<ChevronDown className="size-4" aria-hidden/>:<Plus className="size-4" aria-hidden/>}{adding?"Close form":"Add excerpt"}</Button>
  </div>
  {adding&&<section id="add-excerpt" className="rounded-lg border bg-card"><form className="grid max-w-xl gap-4 p-4 sm:p-5" onSubmit={e=>{e.preventDefault();if(addExcerpt(text,consent)){setText("");setConsent(false);setSource("all");setQuery("");setFeedback("Excerpt added for this session.");setAdding(false);}else setFeedback("Enter a redacted excerpt and confirm permission.");}}>
   <h2 className="font-semibold">Share a short excerpt</h2><p className="text-sm leading-relaxed text-muted-foreground">Use fictional examples or redacted text you have permission from the participants to share. Nothing is sent to a server or saved on refresh.</p>
   <label className="grid gap-2 text-sm font-medium">Excerpt<textarea className={inputClass} rows={4} value={text} onChange={e=>setText(e.target.value)} maxLength={2000} required placeholder="Paste a short, redacted excerpt"/></label>
   <label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1 size-4 shrink-0 accent-primary"/>I have permission to share this text and removed sensitive details.</label>
   <Button variant="primary" type="submit" className="justify-self-start" disabled={!consent||!text.trim()}>Save excerpt</Button>
  </form></section>}
  <p aria-live="polite" className="text-xs text-muted-foreground">{feedback}</p>
  <Panel title="Conversation evidence"><div className="grid gap-3 border-b p-4 sm:grid-cols-2"><label className="grid min-w-0 gap-2 text-xs font-medium"><span className="flex items-center gap-2"><Search className="size-4" aria-hidden/>Search messages</span><input className={inputClass} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search a topic or word"/></label><label className="grid min-w-0 gap-2 text-xs font-medium">Conversation<select className={inputClass} value={source} onChange={e=>setSource(e.target.value)}><option value="all">All shared conversations</option>{[...new Set(messages.map(m=>m.conversation))].map(name=><option key={name}>{name}</option>)}</select></label></div><p className="px-4 py-2 text-xs text-muted-foreground">{found.length} matching messages</p>{found.length?<div className="divide-y">{found.map(m=><Evidence key={m.id} message={m}/>)}</div>:<EmptyState message="No evidence matches your search."/>}</Panel>
  {messages.some(m=>m.source==="excerpt")&&<Button type="button" className="justify-self-start" onClick={()=>{clearExcerpts();setSource("all");setQuery("");setText("");setConsent(false);setAdding(false);setFeedback("Local excerpts removed.");}}>Remove local excerpts</Button>}
 </div>;
}
