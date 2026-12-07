"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeft,Search,Plus,Ellipsis,SlidersHorizontal,Sparkles,MessageCircle,ChevronDown,X} from "lucide-react";
import {Button} from "@/components/ui/button";
import {ActionSheet} from "@/components/ui/action-sheet";
import {searchMessages,conversationKey} from "@/lib/intelligence";
import {useWorkspace} from "./provider";
import {WhatsAppImport} from "./whatsapp-import";
import type {SelectedChat,ChatCategory} from "@/lib/types";
import {ChatInbox,ChatAvatar,categories,chatDisplayName} from "./chat-inbox";
const inputClass="w-full min-w-0 min-h-11 rounded-xl border bg-background px-3 py-2 text-sm";
export function Conversations(){
 const {messages,conversationIndex,selectedChats,addChat,renameChat,setChatCategory,removeChat,addExcerpt}=useWorkspace();
 const [source,setSource]=useState("all");
 const [visibleCount,setVisibleCount]=useState(100);
 const [query,setQuery]=useState("");
 const [more,setMore]=useState(false);
 const [chatMenu,setChatMenu]=useState(false);
 const [showSummary,setShowSummary]=useState(false);
 const [searchOpen,setSearchOpen]=useState(false);
 const [form,setForm]=useState<"chat"|"messages"|"rename"|"remove"|null>(null);
 const [label,setLabel]=useState("");
 const [kind,setKind]=useState<SelectedChat["kind"]>("individual");
 const [text,setText]=useState("");
 const [consent,setConsent]=useState(false);
 const [feedback,setFeedback]=useState("");
 const selected=selectedChats.find(c=>"selected:"+c.id===source);
 const scoped=messages.filter(m=>conversationKey(m)===source);
 const detail=source!=="all"&&(!!selected||scoped.length>0);
 const name=chatDisplayName(selected?.label??scoped[0]?.conversation??"Saved messages");
 const context=conversationIndex.contexts.find(c=>c.key===source);
 const found=searchMessages(scoped,query);
 const rows=found.map((m,i)=>({m,i,t:Date.parse(m.time)})).sort((a,b)=>(Number.isFinite(a.t)?a.t:Number.MAX_SAFE_INTEGER)-(Number.isFinite(b.t)?b.t:Number.MAX_SAFE_INTEGER)||a.i-b.i).map(x=>x.m);
 function closeForm(){setForm(null);setLabel("");setText("");setConsent(false);setFeedback("");}
 function openForm(value:NonNullable<typeof form>){closeForm();setForm(value);if(value==="rename")setLabel(selected?.label??"");setMore(false);setChatMenu(false);}
 function openChat(key:string){setVisibleCount(100);closeForm();setSource(key);setQuery("");setSearchOpen(false);setChatMenu(false);setMore(false);setShowSummary(false);}
 function back(){openChat("all");}
 useEffect(()=>{window.scrollTo(0,0);},[source]);
 useEffect(()=>{
  function handleBack(e:Event){
   if(more){e.preventDefault();setMore(false);}
   else if(chatMenu){e.preventDefault();setChatMenu(false);}
   else if(form){e.preventDefault();setForm(null);setLabel("");setText("");setConsent(false);setFeedback("");}
   else if(searchOpen){e.preventDefault();setSearchOpen(false);setQuery("");}
   else if(showSummary){e.preventDefault();setShowSummary(false);}
   else if(detail){e.preventDefault();setSource("all");setVisibleCount(100);setQuery("");setFeedback("");}
  }
  window.addEventListener("bubbli:back",handleBack);return()=>window.removeEventListener("bubbli:back",handleBack);
 },[more,chatMenu,form,searchOpen,showSummary,detail]);
 const iconButton="bubbli-native-icon grid size-11 shrink-0 place-items-center rounded-full text-violet-ink hover:bg-accent";
 const formPanel=form&&<section aria-label={form==="chat"?"Create chat":form==="messages"?"Add messages":form==="rename"?"Rename chat":"Remove chat"} className="grid gap-3 rounded-2xl border bg-card p-4">
  {form==="chat"&&<form className="grid gap-3" onSubmit={async e=>{e.preventDefault();const id=await addChat(label,kind,consent);if(id)openChat("selected:"+id);else setFeedback("Enter a name and confirm permission.");}}><h2 className="font-semibold">Create a chat manually</h2><label className="grid gap-1 text-sm font-medium">Contact or group name<input className={inputClass} required maxLength={80} value={label} onChange={e=>setLabel(e.target.value)} placeholder="e.g. Study group"/></label><label className="grid gap-1 text-sm font-medium">Chat type<select className={inputClass} value={kind} onChange={e=>setKind(e.target.value==="group"?"group":"individual")}><option value="individual">Individual</option><option value="group">Group</option></select></label><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1 size-4 shrink-0 accent-primary"/>I have permission to add this chat.</label><div className="flex gap-2"><Button type="submit" variant="primary" disabled={!consent||!label.trim()}>Save chat</Button><Button onClick={closeForm}>Cancel</Button></div></form>}
  {form==="messages"&&<form className="grid gap-3" onSubmit={async e=>{e.preventDefault();if(await addExcerpt(text,consent,selected?.id)){openChat(selected?"selected:"+selected.id:"local:Local excerpts");setFeedback("Messages saved.");}else setFeedback("Enter messages and confirm permission.");}}><h2 className="font-semibold">Add messages manually</h2><p className="text-sm text-muted-foreground">Paste text you have permission to save. Remove sensitive details first.</p><label className="grid gap-1 text-sm font-medium">Messages<textarea className={inputClass} rows={4} maxLength={2000} required value={text} onChange={e=>setText(e.target.value)} placeholder="Paste messages here"/></label><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1 size-4 shrink-0 accent-primary"/>I have permission to save these messages.</label><div className="flex gap-2"><Button type="submit" variant="primary" disabled={!consent||!text.trim()}>Save messages</Button><Button onClick={closeForm}>Cancel</Button></div></form>}
  {form==="rename"&&selected&&<form className="grid gap-3" onSubmit={async e=>{e.preventDefault();if(await renameChat(selected.id,label)){closeForm();setFeedback("Chat name updated.");}else setFeedback("Enter a valid name.");}}><h2 className="font-semibold">Rename chat</h2><label className="grid gap-1 text-sm font-medium">New saved name<input className={inputClass} maxLength={80} required value={label} onChange={e=>setLabel(e.target.value)}/></label><div className="flex gap-2"><Button type="submit" variant="primary">Save name</Button><Button onClick={closeForm}>Cancel</Button></div></form>}
  {form==="remove"&&selected&&<><h2 className="font-semibold">Remove {name}?</h2><p className="text-sm text-muted-foreground">This removes saved messages and related assistant history from Bubbli, not WhatsApp.</p><div className="flex gap-2"><Button onClick={async()=>{if(await removeChat(selected.id))back();else setFeedback("Could not remove chat. Try again.");}}>Confirm remove</Button><Button onClick={closeForm}>Cancel</Button></div></>}
 </section>;
 if(!detail)return <div className="grid min-w-0 gap-3">
  <div className="flex min-w-0 items-center justify-between gap-2"><h1 className="text-xl font-bold text-violet-ink">Chats</h1><div className="flex items-center gap-1"><Link href="/topics" className="inline-flex min-h-11 items-center gap-1 px-2 text-sm font-medium text-link"><Sparkles className="size-4" aria-hidden/>Topics</Link><button type="button" className={iconButton} aria-label="Chat options" aria-expanded={more} onClick={()=>{setMore(v=>!v);closeForm();}}><Ellipsis className="size-5" aria-hidden/></button></div></div>
  <WhatsAppImport compact/>
  {more&&<ActionSheet title="Chat options" onClose={()=>setMore(false)}><WhatsAppImport settingsOnly/><button className="flex min-h-11 items-center gap-2 px-2 text-left text-sm font-medium text-link" onClick={()=>openForm("chat")}><Plus className="size-4" aria-hidden/>Create chat manually</button><button className="flex min-h-11 items-center gap-2 px-2 text-left text-sm font-medium text-link" onClick={()=>openForm("messages")}><MessageCircle className="size-4" aria-hidden/>Add messages manually</button><Link href="/settings" className="flex min-h-11 items-center gap-2 px-2 text-sm font-medium text-link"><SlidersHorizontal className="size-4" aria-hidden/>Manage saved data</Link></ActionSheet>}
  {formPanel}
  {feedback&&<p role="status" className="text-xs text-muted-foreground">{feedback}</p>}
  <ChatInbox messages={messages} selectedChats={selectedChats} source="all" onSelect={openChat} onManage={key=>{openChat(key);setChatMenu(true);}}/>
  {!messages.length&&!selectedChats.length&&<Link href="/tutorial" className="justify-self-center text-xs text-link underline">try the separate tutorial</Link>}
 </div>;
 return <section aria-label="Open chat" className="bubbli-chat-detail grid min-w-0 gap-2">
  <header className="bubbli-chat-detail-header flex min-w-0 items-center gap-2 rounded-2xl border bg-card p-1.5"><button type="button" aria-label="Back to chats" className={iconButton} onClick={back}><ArrowLeft className="size-5" aria-hidden/></button><ChatAvatar category={selected?.category??"Uncategorized"} group={selected?.kind==="group"}/><div className="min-w-0 flex-1"><h1 className="truncate text-base font-bold">{name}</h1><p className="text-xs text-muted-foreground">{scoped.length} saved {scoped.length===1?"message":"messages"}</p></div><button type="button" aria-label="Search messages" className={iconButton} aria-expanded={searchOpen} onClick={()=>{setSearchOpen(v=>!v);setQuery("");}}><Search className="size-5" aria-hidden/></button><button type="button" aria-label="Manage chat" className={iconButton} aria-expanded={chatMenu} onClick={()=>{setChatMenu(v=>!v);closeForm();}}><Ellipsis className="size-5" aria-hidden/></button></header>
  {chatMenu&&<ActionSheet title="Manage chat" onClose={()=>setChatMenu(false)}>{selected&&<><label className="grid gap-1 text-sm font-medium">Category for {name}<select className={inputClass} value={selected.category??"Uncategorized"} onChange={e=>setChatCategory(selected.id,e.target.value as ChatCategory)}>{categories.map(category=><option key={category}>{category}</option>)}</select></label><div className="flex flex-wrap gap-2"><Button onClick={()=>openForm("rename")}>Rename</Button><Button onClick={()=>openForm("remove")}>Remove</Button></div></>}<Button className="justify-self-start" onClick={()=>openForm("messages")}>Add messages manually</Button></ActionSheet>}
  {formPanel}
  {feedback&&<p role="status" className="text-xs text-muted-foreground">{feedback}</p>}
  <div className="flex flex-wrap items-center gap-2"><Link href={"/assistant?chat="+encodeURIComponent(source)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-violet-soft px-3 text-sm font-semibold text-violet-ink"><Sparkles className="size-4" aria-hidden/>Ask Bubbli</Link>{context&&<button className="inline-flex min-h-11 items-center gap-1 rounded-full border bg-card px-3 text-sm font-medium" aria-expanded={showSummary} onClick={()=>setShowSummary(v=>!v)}>Chat summary<ChevronDown className="size-4" aria-hidden/></button>}</div>
  {showSummary&&context&&<section aria-label="Chat summary" className="grid gap-2 rounded-2xl border bg-card p-3"><h2 className="text-sm font-semibold">Chat summary</h2><p className="text-sm leading-relaxed">{context.summary}</p><div className="flex flex-wrap gap-1.5">{context.tags.map(tag=><span key={tag} className="rounded-full bg-violet-soft px-2 py-1 text-xs text-violet-ink">{tag}</span>)}</div><p className="text-xs text-muted-foreground">Automatically generated from saved messages. Ask Bubbli for deeper analysis.</p></section>}
  {searchOpen&&<div className="grid gap-1"><div className="bubbli-inbox-search flex min-h-11 items-center gap-2 rounded-full border bg-card px-3"><Search className="size-4 text-violet-ink" aria-hidden/><input aria-label="Search messages" className="min-w-0 flex-1 bg-transparent text-sm outline-none" value={query} onChange={e=>{setQuery(e.target.value);setVisibleCount(100);}} placeholder="Search a topic or word"/>{query&&<button type="button" aria-label="Clear message search" className={iconButton} onClick={()=>{setQuery("");setVisibleCount(100);}}><X className="size-4" aria-hidden/></button>}</div><p className="px-2 text-xs text-muted-foreground">{found.length} matching messages</p></div>}
  <div role="region" aria-label="Chat messages" className="bubbli-assistant-paper grid min-h-[280px] content-start gap-2 rounded-2xl border p-3 sm:p-4">{rows.length? <>{rows.length>visibleCount&&<Button onClick={()=>setVisibleCount(n=>n+100)} className="justify-self-center">Load 100 older messages ({rows.length-visibleCount} remaining)</Button>}{rows.slice(-visibleCount).map(m=><article key={m.id} className={"max-w-[90%] min-w-0 rounded-2xl px-3 py-2 text-sm "+(m.sender==="You"||m.sender==="Shared by you"?"justify-self-end rounded-br-sm bubbli-chat-bubble-out":"justify-self-start rounded-bl-sm border bubbli-chat-bubble-in")}><p className="mb-1 text-xs font-semibold">{m.sender==="Shared by you"?"Saved by you":m.sender}</p><p className="whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed">{m.body}</p><p className="mt-1 text-right text-[11px] text-muted-foreground">{m.time}</p></article>)}</>:<div className="grid justify-items-center gap-2 px-3 py-8 text-center"><MessageCircle className="size-8 text-violet-ink" aria-hidden/><p className="text-sm font-medium">{query?"No messages match your search.":"No saved messages yet."}</p>{!query&&<p className="text-xs text-muted-foreground">Add messages or refresh from WhatsApp using Chat options.</p>}</div>}</div>
 </section>;
}
