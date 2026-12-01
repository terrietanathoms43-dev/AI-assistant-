"use client";
import {useState} from "react";
import {Hash} from "lucide-react";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {EmptyState} from "@/components/empty-state";
import {searchMessages} from "@/lib/intelligence";
import {useWorkspace} from "./provider";
import {Evidence} from "./evidence";
export function Topics(){
 const {topics,messages,toggleTopic,addTopic,removeTopic}=useWorkspace();
 const [adding,setAdding]=useState(false);const [name,setName]=useState("");const [query,setQuery]=useState("");const [feedback,setFeedback]=useState("");
 return <div className="grid gap-6"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Organize sample evidence for this session.</p><Button variant="primary" aria-expanded={adding} onClick={()=>{setAdding(v=>!v);setFeedback("");}}>{adding?"Cancel":"Add topic"}</Button></div>
 {adding&&<Panel title="New topic"><form className="grid max-w-lg gap-3 p-4" onSubmit={e=>{e.preventDefault();if(addTopic(name,query)){setName("");setQuery("");setAdding(false);setFeedback("Topic created.");}else setFeedback("Enter a unique name and a search phrase.");}}><label className="grid gap-2 text-sm font-medium">Topic name<input required maxLength={60} value={name} onChange={e=>setName(e.target.value)} className="min-h-11 rounded-md border bg-background px-3" placeholder="Workshop planning"/></label><label className="grid gap-2 text-sm font-medium">Search phrase<input required maxLength={120} value={query} onChange={e=>setQuery(e.target.value)} className="min-h-11 rounded-md border bg-background px-3" placeholder="venue"/></label><Button type="submit" variant="primary" className="justify-self-start" disabled={!name.trim()||!query.trim()}>Create topic</Button></form></Panel>}
 <p aria-live="polite" className="text-xs text-muted-foreground">{feedback}</p>
 {topics.length===0&&<EmptyState message="Create a topic to organize sample conversations."/>}
 {topics.map(t=>{const matches=searchMessages(messages,t.query);return <Panel key={t.id} title={t.name} action={<Button aria-pressed={t.following} onClick={()=>toggleTopic(t.id)}>{t.following?"Unfollow":"Follow"}</Button>}><div className="flex items-center gap-2 border-b px-4 py-2 text-xs text-muted-foreground"><Hash className="size-4" aria-hidden/>{matches.length} matching messages · {t.following?"Following in this session":"Not following"}</div><div className="divide-y">{matches.map(m=><Evidence key={m.id} message={m}/>)}</div>{!matches.length&&<p className="p-4 text-muted-foreground">No matching messages yet.</p>}<div className="border-t p-3"><Button onClick={()=>{removeTopic(t.id);setFeedback("Topic removed. Messages are unchanged.");}}>Remove topic</Button></div></Panel>})}</div>;
}
