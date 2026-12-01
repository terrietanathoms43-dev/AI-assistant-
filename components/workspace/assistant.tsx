"use client";
import {useState} from "react";
import {Search} from "lucide-react";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {EmptyState} from "@/components/empty-state";
import {searchMessages} from "@/lib/intelligence";
import {useWorkspace} from "./provider";
import {Evidence} from "./evidence";
export function Assistant(){
 const {messages}=useWorkspace();
 const [query,setQuery]=useState("");
 const [submitted,setSubmitted]=useState("");
 const [draft,setDraft]=useState("");
 const [copied,setCopied]=useState("");
 const results=submitted?searchMessages(messages,submitted):[];
 return <div className="grid gap-6"><Panel title="Find context"><form className="grid gap-3 p-4" onSubmit={e=>{e.preventDefault();setSubmitted(query.trim());}}><p className="max-w-prose text-sm text-muted-foreground">The local prototype searches shared evidence by keyword. An AI model is not connected yet.</p><label htmlFor="assistant-query" className="text-xs font-medium">What are you looking for?</label><div className="flex flex-col gap-2 sm:flex-row"><input id="assistant-query" className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2" placeholder="Try workshop or probability" value={query} onChange={e=>setQuery(e.target.value)} required/><Button variant="primary" disabled={!query.trim()}><Search className="size-4" aria-hidden/>Find evidence</Button></div></form>{submitted&&(results.length?<div className="divide-y border-t">{results.map(m=><Evidence key={m.id} message={m}/>)}</div>:<EmptyState message="No matching evidence. Try a shorter keyword."/>)}</Panel>
 <Panel title="Response draft"><div className="grid gap-3 p-4"><p className="text-xs text-muted-foreground">Write or edit a response yourself. Copying does not send a message.</p><label htmlFor="draft" className="text-xs font-medium">Draft</label><textarea id="draft" value={draft} onChange={e=>{setDraft(e.target.value);setCopied("");}} rows={5} className="rounded-md border bg-background px-3 py-2" placeholder="Write your response…"/><div className="flex flex-wrap gap-2"><Button onClick={()=>setDraft("Thanks for the update. I'll review the details and confirm my next steps.")}>Use neutral template</Button><Button disabled={!draft.trim()} onClick={async()=>{try{await navigator.clipboard.writeText(draft);setCopied("Copied.");}catch{setCopied("Copy unavailable; select the text manually.");}}}>Copy draft</Button></div><p aria-live="polite" className="text-xs text-muted-foreground">{copied}</p></div></Panel></div>;
}
