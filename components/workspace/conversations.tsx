"use client";
import {useState} from "react";
import {deriveContext} from "@/lib/conversation-context";
import Link from "next/link";
import {Search,Plus,ChevronDown} from "lucide-react";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {EmptyState} from "@/components/empty-state";
import {searchMessages,conversationKey} from "@/lib/intelligence";
import {useWorkspace} from "./provider";
import {Evidence} from "./evidence";
import {WhatsAppImport} from "./whatsapp-import";
import type {SelectedChat,ChatCategory} from "@/lib/types";
import {ChatInbox,categories} from "./chat-inbox";
const inputClass="w-full min-w-0 min-h-11 rounded-md border bg-background px-3 py-2 text-sm sm:min-h-9";
export function Conversations({androidHandoff=false}:{androidHandoff?:boolean}){
 const {messages,selectedChats,lastImportedId,addChat,renameChat,setChatCategory,removeChat,addExcerpt,clearExcerpts}=useWorkspace();
 const [query,setQuery]=useState("");
 const [source,setSource]=useState(lastImportedId?"selected:"+lastImportedId:"all");
 const [previousImportId,setPreviousImportId]=useState(lastImportedId);
 if(previousImportId!==lastImportedId){setPreviousImportId(lastImportedId);if(lastImportedId){setSource("selected:"+lastImportedId);setQuery("");}}
 const [text,setText]=useState("");
 const [consent,setConsent]=useState(false);
 const [feedback,setFeedback]=useState("");
 const [adding,setAdding]=useState(false);
 const [chatForm,setChatForm]=useState(false);
 const [label,setLabel]=useState("");
 const [kind,setKind]=useState<SelectedChat["kind"]>("individual");
 const [chatConsent,setChatConsent]=useState(false);
 const [chatId,setChatId]=useState("");
 const [editing,setEditing]=useState<string|null>(null);
 const [newLabel,setNewLabel]=useState("");
 const options=new Map(messages.map(m=>[conversationKey(m),m.conversation]));
 for(const c of selectedChats)options.set("selected:"+c.id,c.label);
 const safeSource=source==="all"||options.has(source)?source:"all";
 const safeChatId=selectedChats.some(c=>c.id===chatId)?chatId:"";
 const scoped=messages.filter(m=>safeSource==="all"||conversationKey(m)===safeSource);
 const found=searchMessages(scoped,query);
 const contexts=[...new Set(scoped.map(conversationKey))].map(key=>deriveContext(scoped.filter(m=>conversationKey(m)===key)));
 return <div className="grid gap-4">
 <WhatsAppImport androidHandoff={androidHandoff} onImported={id=>{setSource("selected:"+id);setChatId(id);setQuery("");setFeedback("Conversation imported successfully. Messages saved on this device.");requestAnimationFrame(()=>document.getElementById("conversation-evidence")?.scrollIntoView({block:"start"}));}}>
 <ChatInbox messages={messages} selectedChats={selectedChats} source={safeSource} onSelect={key=>{setSource(key);setQuery("");requestAnimationFrame(()=>document.getElementById("conversation-evidence")?.scrollIntoView({block:"start"}));}}/>
 </WhatsAppImport>
 {contexts.length>0&&<Panel title="Conversation context"><div className="divide-y">{contexts.map((context,i)=><article key={i} className="grid gap-2 p-4"><h3 className="font-semibold">{context.label}</h3><p className="text-sm leading-relaxed">{context.summary}</p><div className="flex flex-wrap gap-2">{context.tags.map(tag=><span key={tag} className="rounded-full bg-violet-soft px-2 py-1 text-xs text-violet-ink">{tag}</span>)}</div><p className="text-xs text-muted-foreground">Based on {context.count} saved {context.count===1?"message":"messages"} · Local context extraction</p><Link href={"/assistant?chat="+encodeURIComponent(context.key)} className="text-sm font-medium text-link">Ask Bubbli about this chat</Link></article>)}</div></Panel>}
 {!messages.length&&<p className="text-sm text-muted-foreground">No conversations yet. Import your first chat, or <Link href="/tutorial" className="text-link underline">try the separate tutorial</Link>.</p>}
 <Panel title="Selected chats"><div className="grid gap-3 p-4"><p className="text-sm text-muted-foreground">Choose only chats you have permission to share. Enter the name as saved on your phone, using a fictional alias for this test. WhatsApp is not connected; this does not grant access to your phone.</p><Button variant="primary" className="justify-self-start" aria-expanded={chatForm} onClick={()=>{setChatForm(v=>!v);setLabel("");setChatConsent(false);setFeedback("");}}>{chatForm?"Cancel":"Add chat"}</Button>
 {chatForm&&<form className="grid max-w-lg gap-3 border-t pt-4" onSubmit={e=>{e.preventDefault();const id=addChat(label,kind,chatConsent);if(id){setChatId(id);setSource("selected:"+id);setQuery("");setChatForm(false);setLabel("");setChatConsent(false);setFeedback("Chat saved on this device. Add an excerpt when ready.");}else setFeedback("Enter a chat name and confirm permission.");}}><label className="grid gap-2 text-sm font-medium">Saved contact or group name<input className={inputClass} maxLength={80} required value={label} onChange={e=>setLabel(e.target.value)} placeholder="e.g. Study group"/></label><label className="grid gap-2 text-sm font-medium">Chat type<select className={inputClass} value={kind} onChange={e=>setKind(e.target.value==="group"?"group":"individual")}><option value="individual">Individual</option><option value="group">Group</option></select></label><label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={chatConsent} onChange={e=>setChatConsent(e.target.checked)} className="mt-1 size-4 shrink-0 accent-primary"/>This is a fictional or permission-based, redacted test chat.</label><Button type="submit" variant="primary" disabled={!chatConsent||!label.trim()} className="justify-self-start">Save chat</Button></form>}
 {selectedChats.length===0?<p className="text-xs text-muted-foreground">No selected chats yet.</p>:<div className="divide-y rounded-md border">{selectedChats.map(c=><div key={c.id} className="grid gap-2 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="min-w-0"><p className="font-medium [overflow-wrap:anywhere]">{c.label}</p><p className="text-xs text-muted-foreground">{c.kind==="group"?"Group":"Individual"}; {messages.filter(m=>m.chatId===c.id).length} saved messages.</p></div><div className="flex flex-wrap gap-2"><Button onClick={()=>{setSource("selected:"+c.id);setQuery("");setChatId(c.id);setText("");setConsent(false);setAdding(true);}}>Add excerpt</Button><Button onClick={()=>{setEditing(c.id);setNewLabel(c.label);}}>Rename</Button><Button onClick={()=>{if(!removeChat(c.id)){setFeedback("Could not remove saved chat. Try again.");return;}setSource("all");setQuery("");setChatId("");setText("");setConsent(false);setAdding(false);setEditing(null);setFeedback("Chat and its local evidence removed.");}}>Remove</Button></div></div><label className="grid gap-1 text-sm font-medium">Category for {c.label}<select className={inputClass} value={c.category??"Uncategorized"} onChange={e=>setChatCategory(c.id,e.target.value as ChatCategory)}>{categories.map(category=><option key={category}>{category}</option>)}</select></label>{editing===c.id&&<form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();if(renameChat(c.id,newLabel)){setEditing(null);setFeedback("Chat name updated.");}}}><label className="min-w-0 flex-1 text-sm">New saved name<input className={inputClass} value={newLabel} onChange={e=>setNewLabel(e.target.value)} maxLength={80} required/></label><Button type="submit">Save name</Button><Button onClick={()=>setEditing(null)}>Cancel</Button></form>}</div>)}</div>}
 </div></Panel>
 <div className="flex flex-wrap items-center justify-between gap-3">
 <p className="text-xs text-muted-foreground">Your saved conversations only</p>
 <Button variant="primary" aria-expanded={adding} aria-controls={adding?"add-excerpt":undefined} onClick={()=>{if(adding){setText("");setConsent(false);setFeedback("");}setAdding(v=>!v);}}>{adding?<ChevronDown className="size-4" aria-hidden/>:<Plus className="size-4" aria-hidden/>}{adding?"Close form":"Add excerpt"}</Button></div>
 {adding&&<section id="add-excerpt" className="rounded-lg border bg-card"><form className="grid max-w-xl gap-4 p-4 sm:p-5" onSubmit={e=>{e.preventDefault();if(addExcerpt(text,consent,safeChatId||undefined)){setText("");setConsent(false);setSource(safeChatId?"selected:"+safeChatId:"all");setQuery("");setFeedback("Excerpt saved on this device.");setAdding(false);}else setFeedback("Enter a redacted excerpt and confirm permission.");}}><h2 className="font-semibold">Share a short excerpt</h2><p className="text-sm leading-relaxed text-muted-foreground">Use fictional examples or redacted text you have permission from the participants to share. Your approved excerpts are saved on this device, not sent to a server.</p><label className="grid gap-2 text-sm font-medium">Selected chat<select className={inputClass} value={safeChatId} onChange={e=>setChatId(e.target.value)}><option value="">Unassigned local excerpt</option>{selectedChats.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label><label className="grid gap-2 text-sm font-medium">Excerpt<textarea className={inputClass} rows={4} value={text} onChange={e=>setText(e.target.value)} maxLength={2000} required placeholder="Paste a short, redacted excerpt"/></label><label className="flex items-start gap-3 text-sm leading-relaxed"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1 size-4 shrink-0 accent-primary"/>I have permission to share this text and removed sensitive details.</label><Button variant="primary" type="submit" className="justify-self-start" disabled={!consent||!text.trim()}>Save excerpt</Button></form></section>}
 <p aria-live="polite" className="text-xs text-muted-foreground">{feedback}</p>
 <section id="conversation-evidence" className="scroll-mt-20"><Panel title="Conversation evidence"><div className="grid gap-3 border-b p-4 sm:grid-cols-2"><label className="grid min-w-0 gap-2 text-xs font-medium"><span className="flex items-center gap-2"><Search className="size-4" aria-hidden/>Search messages</span><input className={inputClass} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search a topic or word"/></label><label className="grid min-w-0 gap-2 text-xs font-medium">Conversation<select aria-label="Conversation" className={inputClass} value={safeSource} onChange={e=>setSource(e.target.value)}><option value="all">All shared conversations</option>{[...options].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label></div><p className="px-4 py-2 text-xs text-muted-foreground">{found.length} matching messages</p>{found.length?<div className="divide-y">{found.map(m=><Evidence key={m.id} message={m}/>)}</div>:<EmptyState message="No evidence matches your search."/>}</Panel></section>
 {(selectedChats.length>0||messages.some(m=>m.source==="excerpt"))&&<Button type="button" className="justify-self-start" onClick={()=>{if(!clearExcerpts()){setFeedback("Could not clear saved data. Try again.");return;}setSource("all");setQuery("");setText("");setConsent(false);setChatId("");setAdding(false);setFeedback("Local chats and excerpts removed.");}}>Remove local excerpts</Button>}
 </div>;
}
