"use client";
import {useTheme} from "next-themes";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {useWorkspace} from "./provider";
export function SettingsView(){
 const {setTheme}=useTheme();
 const {messages,selectedChats,clearExcerpts}=useWorkspace();
 return <div className="grid gap-6"><Panel title="Appearance"><div className="flex flex-wrap items-center justify-between gap-3 p-4"><p className="text-muted-foreground">Choose your preferred theme.</p><div className="flex flex-wrap gap-2">{["light","dark","system"].map(t=><Button key={t} onClick={()=>setTheme(t)} className="capitalize">{t}</Button>)}</div></div></Panel>
 <Panel title="Connections"><div className="divide-y">{[{name:"WhatsApp",detail:"Local text export import available; live account sync unavailable"},{name:"AI provider",detail:"Local keyword prototype only"},{name:"External agents",detail:"MCP integration planned"},{name:"Email",detail:"Future expansion"}].map(s=><div key={s.name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"><div><p className="font-medium">{s.name}</p><p className="mt-1 text-xs text-muted-foreground">{s.detail}</p></div><span className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">Not connected</span></div>)}</div></Panel>
 <Panel title="Privacy and data"><div className="grid gap-3 p-4"><p className="max-w-prose text-muted-foreground">Only fictional messages and explicitly entered redacted excerpts are present. There is no background collection or server storage. Excerpts disappear on refresh.</p><Button disabled={!selectedChats.length&&!messages.some(m=>m.source==="excerpt")} className="justify-self-start" onClick={clearExcerpts}>Clear selected chats and excerpts</Button></div></Panel></div>;
}
