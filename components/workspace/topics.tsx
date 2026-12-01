"use client";
import {Hash} from "lucide-react";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {searchMessages} from "@/lib/intelligence";
import {useWorkspace} from "./provider";
import {Evidence} from "./evidence";
export function Topics(){
 const {topics,messages,toggleTopic}=useWorkspace();
 return <div className="grid gap-6">{topics.map(t=>{const matches=searchMessages(messages,t.query);return <Panel key={t.id} title={t.name} action={<Button aria-pressed={t.following} onClick={()=>toggleTopic(t.id)}>{t.following?"Unfollow":"Follow"}</Button>}><div className="flex items-center gap-2 border-b px-4 py-2 text-xs text-muted-foreground"><Hash className="size-4" aria-hidden/>{matches.length} matching messages · {t.following?"Following in this session":"Not following"}</div><div className="divide-y">{matches.map(m=><Evidence key={m.id} message={m}/>)}</div>{!matches.length&&<p className="p-4 text-muted-foreground">No matching messages yet.</p>}</Panel>})}</div>;
}
