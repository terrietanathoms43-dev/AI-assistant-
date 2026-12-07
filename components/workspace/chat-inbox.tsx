"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {BriefcaseBusiness,BookOpen,Heart,House,Palmtree,ShoppingBag,Users,MessageCircle,SlidersHorizontal,Search,X} from "lucide-react";
import {conversationKey,searchMessages} from "@/lib/intelligence";
import type {ChatCategory,Message,SelectedChat} from "@/lib/types";
export const categories:ChatCategory[]=["Work","Friends","Family","Travel","Study","Community","Personal","Uncategorized"];
export function chatDisplayName(label:string){return label==="Local excerpts"?"Saved messages":label;}
type Filter="All"|ChatCategory;
// Show only timestamps present in the saved source, never simulated unread activity.
function latestMessage(rows:Message[]){
 let latest:Message|undefined;
 for(const row of rows){const t=Date.parse(row.time),last=latest?Date.parse(latest.time):NaN;
  if(!latest||(Number.isFinite(t)&&(!Number.isFinite(last)||t>=last))||(!Number.isFinite(t)&&!Number.isFinite(last)))latest=row;
 }
 return latest;
}
function shortTime(value:string){
 const date=new Date(value);if(!Number.isFinite(date.getTime()))return value;
 const now=new Date();
 return date.toDateString()===now.toDateString()?new Intl.DateTimeFormat(undefined,{hour:"numeric",minute:"2-digit"}).format(date):new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",...(date.getFullYear()!==now.getFullYear()?{year:"2-digit" as const}:{})}).format(date);
}
const demoCategories:Record<string,ChatCategory>={"Product workshop":"Work","Study group":"Study","Volunteer planning":"Community"};
const visuals={Work:BriefcaseBusiness,Friends:Users,Family:House,Travel:Palmtree,Study:BookOpen,Community:Heart,Personal:ShoppingBag,Uncategorized:MessageCircle};
export function ChatAvatar({category,group}:{category:ChatCategory;group:boolean}){
 const Icon=visuals[category];
 return <span className="bubbli-inbox-avatar relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full" data-category={category} aria-hidden="true">
 <svg className="pointer-events-none absolute inset-0 size-full opacity-65" viewBox="0 0 48 48"><circle cx="39" cy="7" r="7" fill="currentColor" opacity=".12"/><path d="M0 36Q14 24 26 40Q39 27 48 36V48H0Z" fill="currentColor" opacity=".12"/><path d="M8 8v6M5 11h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
 {group&&["Work","Friends","Study","Community"].includes(category)?<svg viewBox="0 0 48 48" className="relative size-10" fill="none"><path d="M2 41V35Q3 27 14 27Q24 27 25 35V41Z" fill="#AA84D1"/><path d="M23 41V35Q24 27 34 27Q44 27 46 35V41Z" fill="#78B8AE"/><circle cx="13" cy="19" r="8" fill="#76514A"/><circle cx="35" cy="19" r="8" fill="#493347"/><circle cx="13" cy="21" r="6" fill="#DDAA84"/><circle cx="35" cy="21" r="6" fill="#E9BFA3"/><path d="M12 44V37Q13 29 24 29Q35 29 36 37V44Z" fill="#EDB88B"/><circle cx="24" cy="22" r="9" fill="#5D3E44"/><circle cx="24" cy="24" r="7" fill="#F1CBAC"/><path d="M21 24h.1m6 0h.1m-14-3h.1m22 0h.1" stroke="#573D49" strokeWidth="1.7" strokeLinecap="round"/><path d="M22 27q2 2 4 0" stroke="#A26366" strokeLinecap="round"/></svg>:<Icon className="relative size-6" strokeWidth={1.8}/>}
 </span>;
}
function ChatRow({label,active,onOpen,onManage,children}:{label:string;active:boolean;onOpen:()=>void;onManage:()=>void;children:ReactNode}){
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const start=useRef<{x:number;y:number}|null>(null);
 const longPressed=useRef(false);
 function cancel(){if(timer.current!==null)clearTimeout(timer.current);timer.current=null;start.current=null;}
 useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current);},[]);
 return <button type="button" aria-label={"Open conversation "+label} aria-pressed={active} onClick={()=>{if(longPressed.current){longPressed.current=false;return;}onOpen();}} onPointerDown={e=>{cancel();longPressed.current=false;if(e.pointerType!=="touch"&&e.pointerType!=="pen")return;start.current={x:e.clientX,y:e.clientY};timer.current=setTimeout(()=>{longPressed.current=true;cancel();onManage();},550);}} onPointerMove={e=>{const p=start.current;if(p&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>10)cancel();}} onPointerUp={cancel} onPointerCancel={cancel} onPointerLeave={cancel} onContextMenu={e=>{e.preventDefault();cancel();if(!longPressed.current){longPressed.current=true;onManage();}}} className="bubbli-chat-row flex w-full min-w-0 items-center gap-3 px-3 py-3 text-left hover:bg-accent">{children}</button>;
}
export function ChatInbox({messages,selectedChats,source,onSelect,onManage}:{messages:Message[];selectedChats:SelectedChat[];source:string;onSelect:(key:string)=>void;onManage:(key:string)=>void}){
 const [filter,setFilter]=useState<Filter>("All");
 const [query,setQuery]=useState("");
 const [extra,setExtra]=useState(false);
 const map=new Map<string,{key:string;label:string;category:ChatCategory;group:boolean;sample:boolean;rows:Message[]}>();
 for(const m of messages){const key=conversationKey(m);let row=map.get(key);if(!row){row={key,label:m.conversation,category:m.source==="demo"?demoCategories[m.conversation]??"Uncategorized":"Uncategorized",group:m.source==="demo",sample:m.source==="demo",rows:[]};map.set(key,row);}row.rows.push(m);}
 for(const c of selectedChats){const key="selected:"+c.id;const row=map.get(key);map.set(key,{key,label:c.label,category:c.category??"Uncategorized",group:c.kind==="group",sample:false,rows:row?.rows??[]});}
 const visible=[...map.values()].reverse().map(c=>({...c,last:latestMessage(c.rows)})).sort((a,b)=>(Date.parse(b.last?.time??"")||0)-(Date.parse(a.last?.time??"")||0)).filter(c=>(filter==="All"||c.category===filter)&&(!query.trim()||chatDisplayName(c.label).toLowerCase().includes(query.trim().toLowerCase())||searchMessages(c.rows,query).length>0));
 return <section aria-label="Chat inbox" className="grid min-w-0 gap-2">
 <div className="flex min-w-0 items-center gap-2"><div className="bubbli-inbox-search flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full border bg-card px-3"><Search className="size-4 shrink-0 text-violet-ink" aria-hidden/><input aria-label="Search conversations" placeholder="Search chats" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" aria-label="Clear chat search" onClick={()=>setQuery("")} className="bubbli-native-icon -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground"><X className="size-4" aria-hidden/></button>}</div><button type="button" onClick={()=>setExtra(v=>!v)} aria-label="Filter chats" aria-expanded={extra} className="bubbli-filter-chip grid size-11 shrink-0 place-items-center rounded-full"><SlidersHorizontal className="size-4" aria-hidden/></button></div>
 {extra&&<label className="flex items-center gap-2 rounded-xl border bg-card p-2 text-sm">Category<select aria-label="Filter by category" className="min-h-11 min-w-0 flex-1 rounded-lg border bg-background px-2" value={filter} onChange={e=>{setFilter(e.target.value as Filter);setExtra(false);}}>{["All",...categories].map(name=><option key={name}>{name}</option>)}</select></label>}
 {filter!=="All"&&<button className="justify-self-start rounded-full bg-violet-soft px-3 py-2 text-xs font-medium text-violet-ink" onClick={()=>setFilter("All")}>{filter} · Clear filter</button>}
 <div className="bubbli-inbox-list grid overflow-hidden rounded-2xl border bg-card divide-y">{visible.length?visible.map(c=>{const m=c.last;return <ChatRow key={c.key} label={chatDisplayName(c.label)} active={source===c.key} onOpen={()=>onSelect(c.key)} onManage={()=>onManage(c.key)}>
 <ChatAvatar category={c.category} group={c.group}/><span className="min-w-0 flex-1"><span className="flex min-w-0 items-baseline justify-between gap-2"><span className="min-w-0 truncate text-sm font-semibold">{chatDisplayName(c.label)}</span>{m&&shortTime(m.time)&&<time className="bubbli-chat-time shrink-0 text-[11px] text-muted-foreground" dateTime={Number.isFinite(Date.parse(m.time))?new Date(m.time).toISOString():undefined} title={m.time}>{shortTime(m.time)}</time>}</span><span className="mt-1 block truncate text-sm text-muted-foreground">{m?(m.sender==="Shared by you"?"":m.sender+": ")+m.body:"No saved messages yet"}</span></span></ChatRow>;}):<div className="rounded-2xl bg-card p-5 text-center"><MessageCircle className="mx-auto mb-2 size-7 text-violet-ink" aria-hidden/><p className="text-sm font-medium">{map.size?"No conversations match":"No conversations yet"}</p><p className="mt-1 text-sm text-muted-foreground">{map.size?"Try another category or change your search.":"Import a conversation from WhatsApp to get started."}</p>{map.size>0&&<button type="button" className="mt-2 min-h-11 text-sm font-medium text-link" onClick={()=>{setFilter("All");setQuery("");}}>Show all conversations</button>}</div>}</div>

 </section>;
}
