"use client";
import {useState} from "react";
import {BriefcaseBusiness,BookOpen,Heart,House,Palmtree,ShoppingBag,Users,MessageCircle,ChevronRight,ChevronDown,Search} from "lucide-react";
import {conversationKey,searchMessages} from "@/lib/intelligence";
import type {ChatCategory,Message,SelectedChat} from "@/lib/types";
export const categories:ChatCategory[]=["Work","Friends","Family","Travel","Study","Community","Personal","Uncategorized"];
const mainCategories=["All","Work","Friends","Family","Travel"] as const;
type Filter="All"|ChatCategory;
const demoCategories:Record<string,ChatCategory>={"Product workshop":"Work","Study group":"Study","Volunteer planning":"Community"};
const visuals={Work:BriefcaseBusiness,Friends:Users,Family:House,Travel:Palmtree,Study:BookOpen,Community:Heart,Personal:ShoppingBag,Uncategorized:MessageCircle};
export function ChatAvatar({category,group}:{category:ChatCategory;group:boolean}){
 const Icon=visuals[category];
 return <span className="bubbli-inbox-avatar relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full" data-category={category} aria-hidden="true">
 <svg className="pointer-events-none absolute inset-0 size-full opacity-65" viewBox="0 0 48 48"><circle cx="39" cy="7" r="7" fill="currentColor" opacity=".12"/><path d="M0 36Q14 24 26 40Q39 27 48 36V48H0Z" fill="currentColor" opacity=".12"/><path d="M8 8v6M5 11h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
 {group&&["Work","Friends","Study","Community"].includes(category)?<svg viewBox="0 0 48 48" className="relative size-10" fill="none"><path d="M2 41V35Q3 27 14 27Q24 27 25 35V41Z" fill="#AA84D1"/><path d="M23 41V35Q24 27 34 27Q44 27 46 35V41Z" fill="#78B8AE"/><circle cx="13" cy="19" r="8" fill="#76514A"/><circle cx="35" cy="19" r="8" fill="#493347"/><circle cx="13" cy="21" r="6" fill="#DDAA84"/><circle cx="35" cy="21" r="6" fill="#E9BFA3"/><path d="M12 44V37Q13 29 24 29Q35 29 36 37V44Z" fill="#EDB88B"/><circle cx="24" cy="22" r="9" fill="#5D3E44"/><circle cx="24" cy="24" r="7" fill="#F1CBAC"/><path d="M21 24h.1m6 0h.1m-14-3h.1m22 0h.1" stroke="#573D49" strokeWidth="1.7" strokeLinecap="round"/><path d="M22 27q2 2 4 0" stroke="#A26366" strokeLinecap="round"/></svg>:<Icon className="relative size-6" strokeWidth={1.8}/>}
 </span>;
}
export function ChatInbox({messages,selectedChats,source,onSelect}:{messages:Message[];selectedChats:SelectedChat[];source:string;onSelect:(key:string)=>void}){
 const [filter,setFilter]=useState<Filter>("All");
 const [query,setQuery]=useState("");
 const [extra,setExtra]=useState(false);
 const map=new Map<string,{key:string;label:string;category:ChatCategory;group:boolean;sample:boolean;rows:Message[]}>();
 for(const m of messages){const key=conversationKey(m);let row=map.get(key);if(!row){row={key,label:m.conversation,category:m.source==="demo"?demoCategories[m.conversation]??"Uncategorized":"Uncategorized",group:m.source==="demo",sample:m.source==="demo",rows:[]};map.set(key,row);}row.rows.push(m);}
 for(const c of selectedChats){const key="selected:"+c.id;const row=map.get(key);map.set(key,{key,label:c.label,category:c.category??"Uncategorized",group:c.kind==="group",sample:false,rows:row?.rows??[]});}
 const visible=[...map.values()].reverse().filter(c=>(filter==="All"||c.category===filter)&&(!query.trim()||c.label.toLowerCase().includes(query.trim().toLowerCase())||searchMessages(c.rows,query).length>0));
 return <section aria-label="Chat inbox" className="grid min-w-0 gap-3">
 <div className="flex min-w-0 items-center gap-2"><div role="group" aria-label="Conversation categories" className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 sm:gap-2">{mainCategories.map(name=><button type="button" key={name} onClick={()=>setFilter(name)} aria-pressed={filter===name} className="bubbli-filter-chip min-h-11 shrink-0 rounded-full px-3 text-sm font-medium">{name}</button>)}</div><button type="button" onClick={()=>setExtra(v=>!v)} aria-label="More categories" aria-expanded={extra} className="bubbli-filter-chip grid size-11 shrink-0 place-items-center rounded-full"><ChevronDown className="size-4" aria-hidden/></button></div>
 {extra&&<div role="group" aria-label="Additional categories" className="flex flex-wrap gap-2">{categories.filter(c=>!mainCategories.some(m=>m===c)).map(name=><button type="button" key={name} onClick={()=>setFilter(name)} aria-pressed={filter===name} className="bubbli-filter-chip min-h-11 rounded-full px-3 text-sm font-medium">{name}</button>)}</div>}
 {!mainCategories.some(c=>c===filter)&&!extra&&<p className="text-sm text-violet-ink">Showing {filter} chats</p>}
 <label className="bubbli-inbox-search flex min-h-11 min-w-0 items-center gap-2 rounded-full border bg-card px-4"><Search className="size-4 shrink-0 text-violet-ink" aria-hidden/><input aria-label="Search conversations" placeholder="Search conversations" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 <div className="bubbli-inbox-list grid gap-2 rounded-[24px] p-2">{visible.length?visible.map(c=>{const m=c.rows.at(-1);return <button type="button" key={c.key} aria-label={"Open conversation "+c.label} aria-pressed={source===c.key} onClick={()=>onSelect(c.key)} className="bubbli-inbox-row flex w-full min-w-0 items-center gap-3 rounded-[18px] px-3 py-3 text-left">
 <ChatAvatar category={c.category} group={c.group}/><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="text-sm font-semibold [overflow-wrap:anywhere]">{c.label}</span><span className="bubbli-category-tag rounded-full px-2 py-0.5 text-xs font-medium" data-category={c.category}>{c.category}</span></span><span className="mt-1 block line-clamp-2 text-sm leading-snug text-muted-foreground">{m?m.sender+": "+m.body:"No shared messages yet"}</span><span className="mt-1 block text-xs text-muted-foreground">{c.sample?"Sample conversation":c.rows.length+" shared "+(c.rows.length===1?"message":"messages")}</span></span><span className="flex max-w-[88px] shrink-0 flex-col items-end gap-1"><span className="break-words text-right text-xs text-muted-foreground">{m?.time??""}</span><ChevronRight className="size-4 text-violet-ink" aria-hidden/></span></button>;}):<div className="rounded-2xl bg-card p-5 text-center"><MessageCircle className="mx-auto mb-2 size-7 text-violet-ink" aria-hidden/><p className="text-sm font-medium">No conversations match</p><p className="mt-1 text-sm text-muted-foreground">Try another category or change your search.</p><button type="button" className="mt-2 min-h-11 text-sm font-medium text-link" onClick={()=>{setFilter("All");setQuery("");}}>Show all conversations</button></div>}</div>
 <p className="px-1 text-xs text-muted-foreground">Sample and shared local chats. Counts are shared messages, not WhatsApp unread counts.</p>
 </section>;
}
