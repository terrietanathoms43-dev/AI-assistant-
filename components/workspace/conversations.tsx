"use client";
import {useState} from "react";
import {Search} from "lucide-react";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {EmptyState} from "@/components/empty-state";
import {searchMessages} from "@/lib/intelligence";
import {useWorkspace} from "./provider";
import {Evidence} from "./evidence";
const inputClass="w-full rounded-md border bg-background px-3 py-2 text-sm";
export function Conversations(){
 const {messages,addExcerpt,clearExcerpts}=useWorkspace();
 const [query,setQuery]=useState("");
 const [source,setSource]=useState("all");
 const [text,setText]=useState("");
 const [consent,setConsent]=useState(false);
 const [feedback,setFeedback]=useState("");
 const found=searchMessages(messages.filter(m=>source==="all"||m.conversation===source),query);
 return <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"><Panel title="Conversation evidence"><div className="grid gap-3 border-b p-4 sm:grid-cols-2"><label className="grid gap-1.5 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><Search className="size-3.5" aria-hidden/>Search messages</span><input className={inputClass} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search a topic or word"/></label><label className="grid gap-1.5 text-xs text-muted-foreground">Conversation<select className={inputClass} value={source} onChange={e=>setSource(e.target.value)}><option value="all">All shared conversations</option>{[...new Set(messages.map(m=>m.conversation))].map(name=><option key={name}>{name}</option>)}</select></label></div><p className="px-4 py-2 text-xs text-muted-foreground">{found.length} matching messages</p>{found.length?<div className="divide-y">{found.map(m=><Evidence key={m.id} message={m}/>)}</div>:<EmptyState message="No evidence matches your search."/>}</Panel>
 <Panel title="Add an excerpt"><form className="grid gap-4 p-4" onSubmit={e=>{e.preventDefault();if(addExcerpt(text,consent)){setText("");setConsent(false);setSource("all");setQuery("");setFeedback("Excerpt added for this session.");}else setFeedback("Enter a redacted excerpt and confirm permission.");}}><p className="text-xs leading-relaxed text-muted-foreground">Use fictional examples or redacted text you have permission from the participants to share. Nothing is sent to a server or saved on refresh.</p><label className="grid gap-2 text-xs font-medium">Excerpt<textarea className={inputClass} rows={5} value={text} onChange={e=>setText(e.target.value)} maxLength={2000} required placeholder="Paste a short, redacted excerpt"/></label><label className="flex items-start gap-2 text-xs leading-relaxed"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-0.5 accent-primary"/>I have permission to share this text and removed sensitive details.</label><Button variant="primary" type="submit" disabled={!consent||!text.trim()}>Add excerpt</Button>{messages.some(m=>m.source==="excerpt")&&<Button type="button" onClick={()=>{clearExcerpts();setSource("all");setFeedback("Local excerpts removed.");}}>Remove local excerpts</Button>}<p aria-live="polite" className="text-xs text-muted-foreground">{feedback}</p></form></Panel></div>;
}
