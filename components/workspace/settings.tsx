"use client";
import {useTheme} from "next-themes";
import {Panel} from "@/components/panel";
import {Button,secondaryClass} from "@/components/ui/button";
import {useWorkspace} from "./provider";
export function SettingsView(){
 const {theme,setTheme}=useTheme();
 const companionTheme=theme==="light"||theme==="dark"?theme:"system";
 const companionLink="intent://import/?theme="+companionTheme+"#Intent;scheme=contextbridge;package=com.contextbridge.companion;S.browser_fallback_url=https%3A%2F%2Fai-assistant-mu-lyart.vercel.app%2Fdownload;end";
 const {messages,selectedChats,clearExcerpts}=useWorkspace();
 return <div className="grid gap-6"><Panel title="Appearance"><div className="flex flex-wrap items-center justify-between gap-3 p-4"><p className="text-muted-foreground">Choose your preferred theme.</p><div className="flex flex-wrap gap-2">{["light","dark","system"].map(t=><Button key={t} onClick={()=>setTheme(t)} aria-pressed={theme===t} variant={theme===t?"primary":"secondary"} className="capitalize">{t}</Button>)}</div><div className="w-full border-t pt-3"><p className="mb-3 text-sm text-muted-foreground">The Android companion adopts this preference when opened from Bubbli. Open it here to apply your current appearance.</p><a className={secondaryClass} href={companionLink}>Open Android companion</a></div></div></Panel>
 <Panel title="Privacy and data"><div className="grid gap-3 p-4"><p className="max-w-prose text-muted-foreground">Only fictional messages and explicitly entered redacted excerpts are present. There is no background collection or server storage. Excerpts disappear on refresh.</p><Button disabled={!selectedChats.length&&!messages.some(m=>m.source==="excerpt")} className="justify-self-start" onClick={clearExcerpts}>Clear selected chats and excerpts</Button></div></Panel></div>;
}
