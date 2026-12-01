"use client";
import {useState} from "react";
import type {Message} from "@/lib/types";
import {Button} from "@/components/ui/button";
import {useWorkspace} from "./provider";
export function Evidence({message}:{message:Message}){
 const {addTask}=useWorkspace();
 const [editing,setEditing]=useState(false),[title,setTitle]=useState(""),[due,setDue]=useState(""),[feedback,setFeedback]=useState("");
 return <article className="min-w-0 px-4 py-3"><div className="flex flex-wrap items-baseline justify-between gap-1"><span className="text-[13px] font-medium [overflow-wrap:anywhere]">{message.sender} <span className="font-normal text-muted-foreground">· {message.conversation}</span></span><span className="text-xs text-muted-foreground">{message.time}</span></div><p className="mt-1 [overflow-wrap:anywhere] whitespace-pre-wrap leading-relaxed">{message.body}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{message.source==="demo"?"Fictional example":message.imported?"Local WhatsApp export":"Local excerpt"}</p><Button onClick={()=>{setEditing(v=>!v);setTitle("");setDue("");setFeedback("");}} aria-expanded={editing}>{editing?"Cancel":"Create task"}</Button></div>
 {editing&&<form className="mt-3 grid gap-3 rounded-md border p-3" onSubmit={e=>{e.preventDefault();if(addTask(title,due,message.id)){setEditing(false);setTitle("");setDue("");setFeedback("Added to Tasks for review.");}else setFeedback("Enter a valid title and date.");}}><p className="text-xs text-muted-foreground">Choose the responsibility yourself. The message is linked as evidence, not automatically treated as an agreement.</p><label className="grid gap-2 text-sm">Task title<input className="min-h-11 min-w-0 rounded-md border bg-background px-3" value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} required/></label><label className="grid gap-2 text-sm">Due date (optional)<input type="date" className="min-h-11 min-w-0 rounded-md border bg-background px-3" value={due} onChange={e=>setDue(e.target.value)}/></label><Button variant="primary" type="submit" className="justify-self-start" disabled={!title.trim()}>Add for review</Button></form>}
 <p aria-live="polite" className="text-xs text-muted-foreground">{feedback}</p></article>;
}
