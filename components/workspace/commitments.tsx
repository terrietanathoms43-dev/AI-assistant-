"use client";
import {CheckCircle2,Clock,Circle} from "lucide-react";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {EmptyState} from "@/components/empty-state";
import {useWorkspace} from "./provider";
export function Commitments(){
 const {commitments,messages,changeCommitment}=useWorkspace();
 const groups=[{status:"review",label:"Needs review"},{status:"open",label:"Open"},{status:"done",label:"Completed"},{status:"dismissed",label:"Dismissed"}] as const;
 return <div className="grid gap-6">{groups.map(g=>{const items=commitments.filter(c=>c.status===g.status);return <Panel key={g.status} title={g.label}>{items.length?<div className="divide-y">{items.map(c=>{const m=messages.find(x=>x.id===c.sourceId);const Icon=c.status==="done"?CheckCircle2:c.status==="review"?Clock:Circle;return <article key={c.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"><div className="flex min-w-0 gap-3"><Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden/><div className="min-w-0"><h3 className="font-medium">{c.title}</h3><p className="mt-1 text-xs text-muted-foreground">Due {c.due} · {c.detail}</p>{m&&<p className="mt-2 border-l-2 pl-3 text-xs leading-relaxed text-muted-foreground">Source: {m.sender}, {m.conversation} — {m.body}</p>}</div></div><div className="flex shrink-0 flex-wrap gap-2">{c.status==="review"&&<><Button onClick={()=>changeCommitment(c.id,"accept")}>Accept</Button><Button onClick={()=>changeCommitment(c.id,"dismiss")}>Dismiss</Button></>}{c.status==="open"&&<Button onClick={()=>changeCommitment(c.id,"complete")}>Complete</Button>}{c.status==="done"&&<Button onClick={()=>changeCommitment(c.id,"undo")}>Undo</Button>}</div></article>})}</div>:<EmptyState message="Nothing here yet."/>}</Panel>})}</div>;
}
