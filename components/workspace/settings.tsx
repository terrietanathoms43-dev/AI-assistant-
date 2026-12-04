"use client";
import Link from "next/link";
import {useState,useSyncExternalStore,type ReactNode} from "react";
import {useTheme} from "next-themes";
import {Sun,Moon,Monitor,Check,Smartphone,ShieldCheck,Sparkles,Trash2,ArrowRight,HelpCircle,Download,Pencil} from "lucide-react";
import {Button} from "@/components/ui/button";
import {useWorkspace} from "./provider";
import {AccountBackup} from "./account-backup";
import {BubbleMascot} from "@/components/shell/brand-mark";
import {CloudArt} from "./welcome-art";
const themes=[{id:"light",label:"Light",Icon:Sun},{id:"dark",label:"Dark",Icon:Moon},{id:"system",label:"System",Icon:Monitor}] as const;
function subscribe(){return ()=>{};}
function mountedClient(){return true;}
function mountedServer(){return false;}
function SettingCard({title,icon,children,tone="violet"}:{title:string;icon:ReactNode;children:ReactNode;tone?:"violet"|"mint"|"peach"}){
 return <section className="bubbli-settings-card min-w-0 overflow-hidden rounded-[22px] border" data-tone={tone}><header className="bubbli-settings-heading flex items-center gap-3 px-4 py-3"><span className="bubbli-setting-icon grid size-10 shrink-0 place-items-center rounded-2xl" aria-hidden="true">{icon}</span><h2 className="text-base font-semibold">{title}</h2></header><div className="grid min-w-0 gap-3 px-4 pb-4 pt-1">{children}</div></section>;
}
export function SettingsView(){
 const {theme,setTheme}=useTheme();
 const mounted=useSyncExternalStore(subscribe,mountedClient,mountedServer);
 const companionTheme=mounted&&(theme==="light"||theme==="dark")?theme:"system";
 const companionLink="intent://backup-import/?theme="+companionTheme+"#Intent;scheme=contextbridge;package=com.contextbridge.companion;S.browser_fallback_url=https%3A%2F%2Fai-assistant-mu-lyart.vercel.app%2Fdownload;end";
 const {messages,selectedChats,topics,threads,clearExcerpts,assistantName,setAssistantName}=useWorkspace();
 const [editing,setEditing]=useState(false);
 const [name,setName]=useState("");
 const [nameFeedback,setNameFeedback]=useState("");
 const [confirmClear,setConfirmClear]=useState(false);
 const [clearFeedback,setClearFeedback]=useState("");
 const localCount=messages.filter(m=>m.source==="excerpt").length;
 const hasLocalData=selectedChats.length>0||localCount>0||topics.length>0||threads.some(t=>t.turns.length>0);
 return <div className="grid min-w-0 gap-4">
 <SettingCard title="Appearance" icon={<Sun className="size-5"/>}>
 <p className="text-sm leading-relaxed text-muted-foreground">Make Bubbli feel like you. Choose the look you enjoy most.</p>
 <div role="group" aria-label="Choose appearance" className="grid grid-cols-3 gap-2">{themes.map(({id,label,Icon})=><button type="button" key={id} disabled={!mounted} aria-pressed={mounted&&companionTheme===id} onClick={()=>setTheme(id)} className="bubbli-theme-option relative flex min-w-0 flex-col items-center gap-2 rounded-2xl border p-2 text-sm font-medium"><div className={"bubbli-theme-preview preview-"+id+" w-full overflow-hidden rounded-xl p-2"} aria-hidden="true"><div className="bubbli-mini-top flex items-center gap-1 rounded-md p-1"><span className="size-2 rounded-full bg-[#A989DD]"/><span className="h-1 w-6 max-w-full rounded bg-current opacity-30"/></div><div className="mt-2 flex flex-col gap-1.5"><span className="bubbli-mini-message h-3 w-3/4 self-end rounded-lg"/><span className="bubbli-mini-reply h-4 w-4/5 rounded-lg"/><span className="bubbli-mini-reply h-2.5 w-3/5 rounded-lg"/></div></div><span className="flex items-center justify-center gap-1.5"><Icon className="size-4 shrink-0" aria-hidden/>{label}</span>{mounted&&companionTheme===id&&<span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-3.5" aria-hidden/></span>}</button>)}</div>
 <div className="rounded-xl bg-violet-soft p-3 text-sm leading-relaxed text-violet-ink">Your Android companion adopts this theme when you open it from Bubbli.</div>
 <a className="bubbli-connect-action inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold" href={companionLink}><Smartphone className="size-4" aria-hidden/>Open Android companion<ArrowRight className="size-4" aria-hidden/></a>
 </SettingCard>
 <SettingCard title="Your assistant" icon={<Sparkles className="size-5"/>} tone="peach">
 <div className="flex min-w-0 items-center gap-3"><span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-violet-soft"><BubbleMascot className="size-12"/></span><div className="min-w-0 flex-1"><p className="text-base font-semibold [overflow-wrap:anywhere]">{assistantName}</p><p className="text-sm text-muted-foreground">Give your conversation companion a name.</p></div><button type="button" className="bubbli-connect-action grid size-11 shrink-0 place-items-center rounded-full" aria-label="Edit assistant name" aria-expanded={editing} onClick={()=>{setName(assistantName);setNameFeedback("");setEditing(v=>!v);}}><Pencil className="size-4" aria-hidden/></button></div>
 {editing&&<form className="grid gap-3 rounded-2xl border bg-card p-3" onSubmit={async e=>{e.preventDefault();if(await setAssistantName(name)){setEditing(false);setNameFeedback("Assistant name saved on this device.");}else setNameFeedback("Enter a name between 1 and 40 characters.");}}><label className="grid gap-2 text-sm font-medium">Assistant name<input required maxLength={40} value={name} onChange={e=>setName(e.target.value)} className="min-h-11 min-w-0 rounded-xl border bg-background px-3"/></label><div className="flex flex-wrap gap-2"><Button type="submit" variant="primary" className="min-h-11 rounded-full" disabled={!name.trim()}>Save name</Button><Button className="min-h-11 rounded-full" onClick={()=>{setEditing(false);setNameFeedback("");}}>Cancel</Button></div></form>}
 {nameFeedback&&<p role="status" className="text-sm text-muted-foreground">{nameFeedback}</p>}
 <Link className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-link" href="/assistant">Open assistant<ArrowRight className="size-4" aria-hidden/></Link>
 </SettingCard>
 <SettingCard title="WhatsApp smart replies" icon={<Sparkles className="size-5"/>} tone="mint"><p className="text-sm text-muted-foreground">Get AI-generated reply suggestions for approved chats. Approved text and recent notification context are sent to OpenAI with your permission. Suggestions and automatic replies are off until you enable them on Android. Automatic replies are temporary and optional.</p><a className="bubbli-connect-action inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 text-sm font-semibold" href="intent://smart-replies/#Intent;scheme=contextbridge;package=com.contextbridge.companion;S.browser_fallback_url=https%3A%2F%2Fai-assistant-mu-lyart.vercel.app%2Fdownload;end">Manage smart replies on Android</a><p className="text-xs text-muted-foreground">Requires companion 0.1.31 for improved direct-reply compatibility. Background AI is optional and off by default; tap an alert to generate replies manually. Sign in to Bubbli, then connect here. No separate access code is needed. Link each approved WhatsApp chat to its imported conversation. Bubbli considers the entire saved history and uses the full text when it fits, otherwise selects relevant and recent evidence. Imported history requires the signed-in workspace to remain available.</p></SettingCard>
 <AccountBackup/>
 <SettingCard title="Privacy and data" icon={<ShieldCheck className="size-5"/>} tone="mint">
 <p className="text-sm leading-relaxed text-muted-foreground">Your approved conversations, topics and assistant history are saved locally on this device and restored when you reopen Bubbli. Local copies are stored in IndexedDB and are not encrypted by Bubbli. Signed-in users can enable automatic encrypted cloud sync in Supabase, with local IndexedDB and incremental encrypted message archives in Supabase. Unlock once per device; clean local copies receive changes automatically. Clear them before sharing this device. Optional periodic checks inspect authorized backup metadata only. No plaintext server conversation storage.</p>
 <div className="grid grid-cols-2 gap-2"><div className="rounded-2xl bg-mint-soft p-3"><p className="text-xl font-semibold tabular-nums text-mint-ink">{selectedChats.length}</p><p className="text-xs text-mint-ink">Selected chats</p></div><div className="rounded-2xl bg-violet-soft p-3"><p className="text-xl font-semibold tabular-nums text-violet-ink">{localCount}</p><p className="text-xs text-violet-ink">Shared messages</p></div></div>
 <p className="text-sm leading-relaxed text-muted-foreground">Clearing local data also resets assistant threads. If automatic backups are on, the cleared workspace will be backed up too. This does not delete messages from WhatsApp or the Android companion.</p>
 {!confirmClear?<Button disabled={!hasLocalData} className="bubbli-clear-button min-h-11 justify-self-start rounded-full" onClick={()=>{setConfirmClear(true);setClearFeedback("");}}><Trash2 className="size-4" aria-hidden/>Clear saved chats and messages</Button>:<div className="grid gap-3 rounded-xl border bg-card p-3"><p className="text-sm font-medium">Remove all saved conversations, topics and assistant history from this device?</p><div className="flex flex-wrap gap-2"><Button className="bubbli-clear-button min-h-11 rounded-full" onClick={async()=>{if(await clearExcerpts()){setConfirmClear(false);setClearFeedback("Local chats, messages, topics and assistant threads cleared.");}else setClearFeedback("Could not clear saved data. Try again.");}}>Confirm clear</Button><Button className="min-h-11 rounded-full" onClick={()=>setConfirmClear(false)}>Cancel</Button></div></div>}
 {clearFeedback&&<p role="status" className="text-sm text-muted-foreground">{clearFeedback}</p>}
 </SettingCard>
 <section className="bubbli-settings-help flex flex-wrap items-center gap-3 rounded-[22px] border p-4"><div className="min-w-0 flex-1"><h2 className="flex items-center gap-2 text-base font-semibold text-violet-ink"><HelpCircle className="size-5 shrink-0" aria-hidden/>A little help</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Manage your connections, learn with an isolated tutorial, or get the Android companion.</p><div className="mt-2 flex flex-wrap gap-x-4"><Link href="/download" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-link"><Download className="size-4" aria-hidden/>Download Bubbli</Link><Link href="/tutorial" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-link">Tutorial<ArrowRight className="size-4" aria-hidden/></Link><Link href="/connections" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-link">Connection help<ArrowRight className="size-4" aria-hidden/></Link></div></div><CloudArt className="w-20 sm:w-24"/></section>
 </div>;
}
