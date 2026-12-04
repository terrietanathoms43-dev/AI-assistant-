"use client";
import {useState} from "react";
import Link from "next/link";
import {messages as examples} from "@/lib/demo";
import {deriveContext} from "@/lib/conversation-context";
import {Evidence} from "./evidence";
export function Tutorial(){
 const names=[...new Set(examples.map(m=>m.conversation))];
 const [name,setName]=useState(names[0]);
 const rows=examples.filter(m=>m.conversation===name),context=deriveContext(rows);
 return <div className="grid gap-4"><h1 className="text-2xl font-bold text-violet-ink">Learn Bubbli</h1><p className="text-sm">This tutorial contains fictional examples only. They never enter your own conversations or assistant history.</p><section className="grid gap-3 rounded-2xl border bg-card p-4"><h2 className="font-semibold">1. Import a conversation</h2><p className="text-sm">In Bubbli for Android, select your accessible encrypted WhatsApp backup and enter its matching key. Choose the permitted conversations, review the text and approve the import.</p><h2 className="font-semibold">2. Explore a sample</h2><label className="grid gap-2 text-sm">Example conversation<select value={name} onChange={e=>setName(e.target.value)} className="min-h-11 rounded-xl border bg-background px-3">{names.map(n=><option key={n}>{n}</option>)}</select></label><div className="divide-y rounded-xl border">{rows.map(m=><Evidence key={m.id} message={m}/>)}</div><h2 className="font-semibold">3. See the context</h2><p className="text-sm">{context.summary}</p><p className="text-sm text-violet-ink">{context.tags.join(" · ")}</p><h2 className="font-semibold">4. Use your own assistant</h2><p className="text-sm">After importing your own messages, open a chat to see its context, search saved messages, or ask Bubbli for a recap or a draft. Review before sharing any reply.</p></section><Link href="/conversations" className="bubbli-import-pill inline-flex min-h-12 items-center justify-center rounded-full px-4 py-3 font-semibold">Back to your chats</Link></div>;
}
