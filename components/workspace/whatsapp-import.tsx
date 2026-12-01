"use client";
import {useState,useRef} from "react";
import {Button} from "@/components/ui/button";
import {Panel} from "@/components/panel";
import {parseWhatsAppExport,suggestedChatLabel,MAX_EXPORT_BYTES,type ExportPreview} from "@/lib/whatsapp-export";
import type {SelectedChat} from "@/lib/types";
import {useWorkspace} from "./provider";
export function WhatsAppImport({onImported}:{onImported:(id:string)=>void}){
 const {importChat}=useWorkspace();
 const [open,setOpen]=useState(false);const [allowed,setAllowed]=useState(false);
 const [preview,setPreview]=useState<ExportPreview|null>(null);const [picked,setPicked]=useState<number[]>([]);
 const [label,setLabel]=useState("");const [kind,setKind]=useState<SelectedChat["kind"]>("individual");
 const [feedback,setFeedback]=useState("");const seq=useRef(0);
 function reset(){seq.current++;setPreview(null);setPicked([]);setAllowed(false);setLabel("");setFeedback("");}
 return <Panel title="Import WhatsApp chat"><div className="grid gap-3 p-4">
 <p className="text-sm text-muted-foreground">Use WhatsApp's Export chat option with a fictional or consented, redacted test conversation. This is a one-time local import, not a live connection.</p>
 <Button className="justify-self-start" variant="primary" aria-expanded={open} onClick={()=>{reset();setOpen(v=>!v);}}>{open?"Cancel import":"Import chat file"}</Button>
 {open&&<div className="grid gap-3 border-t pt-3">
 <p className="text-sm">In WhatsApp, open a test chat, choose More options → More → Export chat → Without media. Save the text file to your device.</p>
 <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={allowed} className="mt-1 size-4 shrink-0 accent-primary" onChange={e=>{reset();setAllowed(e.target.checked);}}/>I am using a fictional or permission-based test file with sensitive information removed.</label>
 <label className="grid gap-2 text-sm font-medium">Chat text file<input type="file" accept=".txt,text/plain" disabled={!allowed} className="min-w-0 text-sm" onChange={async e=>{const file=e.target.files?.[0];e.target.value="";const token=++seq.current;setPreview(null);setPicked([]);setFeedback("");if(!file)return;if(!file.name.toLowerCase().endsWith(".txt")||file.size>MAX_EXPORT_BYTES){setFeedback("Choose a text file under 128 KB.");return;}try{const result=parseWhatsAppExport(await file.text());if(token!==seq.current)return;setPreview(result);setLabel(suggestedChatLabel(file.name));if(!result.messages.length)setFeedback("No supported text messages found.");}catch{if(token===seq.current)setFeedback("Unable to read this file.");}}}/></label>
 {preview&&preview.messages.length>0&&<><label className="grid gap-2 text-sm font-medium">Saved contact or group name<input className="min-h-11 min-w-0 rounded-md border bg-background px-3" value={label} onChange={e=>setLabel(e.target.value)} maxLength={80}/></label><label className="grid gap-2 text-sm font-medium">Chat type<select className="min-h-11 rounded-md border bg-background px-3" value={kind} onChange={e=>setKind(e.target.value==="group"?"group":"individual")}><option value="individual">Individual</option><option value="group">Group</option></select></label>
 <p className="text-xs text-muted-foreground">Review and select the messages to import. {preview.messages.length} parsed; {preview.skipped} skipped or outside the limit. {preview.limited?"Only the first 100 supported messages are shown.":""} Nothing is uploaded.</p>
 <div className="max-h-80 overflow-y-auto divide-y rounded-md border">{preview.messages.map((m,i)=><label key={i} className="flex items-start gap-3 p-3 text-sm"><input type="checkbox" checked={picked.includes(i)} onChange={e=>setPicked(old=>e.target.checked?[...old,i]:old.filter(n=>n!==i))} className="mt-1 size-4 shrink-0 accent-primary"/><span className="min-w-0"><span className="block font-medium [overflow-wrap:anywhere]">{m.sender}</span><span className="block text-xs text-muted-foreground">{m.time}</span><span className="block whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</span></span></label>)}</div>
 <Button variant="primary" disabled={!allowed||!picked.length||!label.trim()} className="justify-self-start" onClick={()=>{const id=importChat(label,kind,preview.messages.filter((_,i)=>picked.includes(i)),allowed);if(!id){setFeedback("Check the chat name and selected messages.");return;}reset();setOpen(false);onImported(id);}}>Import {picked.length} selected messages</Button></>}
 </div>}
 <p className="text-xs text-muted-foreground" aria-live="polite">{feedback}</p>
 </div></Panel>;
}
