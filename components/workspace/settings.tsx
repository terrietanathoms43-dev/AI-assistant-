"use client";
import {useTheme} from "next-themes";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {useWorkspace} from "./provider";
export function SettingsView(){
 const {setTheme}=useTheme();
 const {messages,selectedChats,clearExcerpts}=useWorkspace();
 return <div className="grid gap-6"><Panel title="Appearance"><div className="flex flex-wrap items-center justify-between gap-3 p-4"><p className="text-muted-foreground">Choose your preferred theme.</p><div className="flex flex-wrap gap-2">{["light","dark","system"].map(t=><Button key={t} onClick={()=>setTheme(t)} className="capitalize">{t}</Button>)}</div></div></Panel>
 <Panel title="Privacy and data"><div className="grid gap-3 p-4"><p className="max-w-prose text-muted-foreground">Only fictional messages and explicitly entered redacted excerpts are present. There is no background collection or server storage. Excerpts disappear on refresh.</p><Button disabled={!selectedChats.length&&!messages.some(m=>m.source==="excerpt")} className="justify-self-start" onClick={clearExcerpts}>Clear selected chats and excerpts</Button></div></Panel></div>;
}
