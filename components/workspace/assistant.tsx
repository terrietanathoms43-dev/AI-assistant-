"use client";
import {useState} from "react";
import {Search} from "lucide-react";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {EmptyState} from "@/components/empty-state";
import {findContext,conversationKey,planningEvidence} from "@/lib/intelligence";
import {useWorkspace} from "./provider";
import {Evidence} from "./evidence";
export function Assistant(){
 const {messages,selectedChats}=useWorkspace();
 const [scope,setScope]=useState("all");
 const [submittedScope,setSubmittedScope]=useState("all");
 const options=new Map(messages.map(m=>[conversationKey(m),m.conversation]));for(const c of selectedChats)options.set("selected:"+c.id,c.label);
 const [showPlan,setShowPlan]=useState(false);
 const [query,setQuery]=useState("");
 const [submitted,setSubmitted]=useState("");
 const [draft,setDraft]=useState("");
 const [copied,setCopied]=useState<{draft:string;message:string}|null>(null);
 const safeScope=scope==="all"||options.has(scope)?scope:"all";
 const scoped=messages.filter(m=>safeScope==="all"||conversationKey(m)===safeScope);
 const plan=planningEvidence(scoped);
 const results=submitted?findContext(messages.filter(m=>submittedScope==="all"||conversationKey(m)===submittedScope),submitted):[];
 return <div className="grid gap-6"><Panel title="Find context"><form className="grid gap-3 p-4" onSubmit={e=>{e.preventDefault();setSubmitted(query.trim());setSubmittedScope(safeScope);}}><p className="max-w-prose text-sm text-muted-foreground">Ask a question or enter keywords. ContextBridge ranks matching local evidence; it does not generate an AI answer yet.</p><label className="grid gap-2 text-xs font-medium">Search in<select className="min-h-11 rounded-md border bg-background px-3 text-sm" value={safeScope} onChange={e=>{setScope(e.target.value);setSubmitted("");}}><option value="all">All shared evidence</option>{[...options].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label htmlFor="assistant-query" className="text-xs font-medium">What are you looking for?</label><div className="flex flex-col gap-2 sm:flex-row"><input id="assistant-query" className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2" placeholder="When is the workshop?" value={query} onChange={e=>setQuery(e.target.value)} required/><Button type="submit" variant="primary" disabled={!query.trim()}><Search className="size-4" aria-hidden/>Find evidence</Button></div></form>{submitted&&(results.length?<div className="divide-y border-t">{results.map(m=><Evidence key={m.id} message={m}/>)}</div>:<EmptyState message="No matching evidence. Try a specific topic, name or date."/>)}</Panel>
 <Panel title="Conversation recap" action={<Button aria-expanded={showPlan} onClick={()=>setShowPlan(v=>!v)}>{showPlan?"Close recap":"View recap"}</Button>}><div className="p-4 text-sm text-muted-foreground">Find possible decisions, dates, and unresolved questions in the selected conversation. Keyword matches are not verified decisions or AI-generated summaries.</div>{showPlan&&<div className="divide-y border-t">{plan.map(group=><details key={group.label} className="p-3"><summary className="cursor-pointer font-medium">{group.label} ({group.messages.length})</summary>{group.messages.length?<div className="divide-y">{group.messages.map(m=><Evidence key={m.id} message={m}/>)}</div>:<p className="p-3 text-sm text-muted-foreground">No matching evidence.</p>}</details>)}</div>}</Panel>
 <Panel title="Response draft"><div className="grid gap-3 p-4"><p className="text-xs text-muted-foreground">Write or edit a response yourself. Copying does not send a message.</p><label htmlFor="draft" className="text-xs font-medium">Draft</label><textarea id="draft" value={draft} onChange={e=>{setDraft(e.target.value);setCopied(null);}} rows={5} className="rounded-md border bg-background px-3 py-2" placeholder="Write your response…"/><div className="flex flex-wrap gap-2"><Button onClick={()=>{setDraft("Thanks for the update. I'll review the details and confirm my next steps.");setCopied(null);}}>Use neutral template</Button><Button disabled={!draft.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(draft);setCopied({draft,message:"Copied."});}catch{setCopied({draft,message:"Copy unavailable; select the text manually."});}}}>Copy draft</Button></div><p aria-live="polite" className="text-xs text-muted-foreground">{copied?.draft===draft?copied.message:""}</p></div></Panel></div>;
}
