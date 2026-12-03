"use client";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {useWorkspace} from "./provider";
import {MAX_HANDOFF_CHARS,parseAndroidHandoff,type ReviewedChat} from "@/lib/android-handoff";
export function AndroidHandoff({onImported,onClose}:{onImported:(id:string)=>void;onClose:()=>void}){
 const {importChat}=useWorkspace();
 const [raw,setRaw]=useState("");
 const [preview,setPreview]=useState<ReviewedChat|null>(null);
 const [kind,setKind]=useState<"individual"|"group">("individual");
 const [consent,setConsent]=useState(false);
 const [feedback,setFeedback]=useState("");
 const [label,setLabel]=useState("");
 const [nameError,setNameError]=useState(false);
 function review(value:string){
  const parsed=parseAndroidHandoff(value);
  setRaw("");setPreview(parsed);setConsent(false);setLabel(parsed?.label??"");setNameError(false);
  setFeedback(parsed?"Reviewed copy received. Confirm the chat name and permission before importing.":"No valid reviewed Bubbli chat found. Return to the Android companion, copy the reviewed chat, then paste it here.");
 }
 return <section aria-label="Reviewed Android chat transfer" className="grid min-w-0 gap-3 rounded-2xl border bg-card p-4">
 <div className="flex items-center justify-between gap-2"><h2 className="text-base font-semibold">Continue your Android import</h2><Button onClick={()=>{setRaw("");setPreview(null);onClose();}}>Close</Button></div>
 <p className="text-sm text-muted-foreground">Paste the reviewed chat copied from the companion. Only those messages are saved in this device’s Bubbli workspace. Nothing is uploaded. Your clipboard may be accessible to other apps.</p>
 {!preview&&<><Button variant="primary" className="justify-self-start rounded-full" onClick={async()=>{try{if(!navigator.clipboard?.readText)throw Error();review(await navigator.clipboard.readText());}catch{setFeedback("Clipboard reading is unavailable. Paste the copied chat into the field below.");}}}>Paste reviewed chat</Button>
 <label className="grid gap-2 text-sm">Paste copied chat manually<textarea className="min-w-0 rounded-xl border bg-background p-3" rows={3} maxLength={MAX_HANDOFF_CHARS} value={raw} onChange={e=>{setRaw(e.target.value.slice(0,MAX_HANDOFF_CHARS));setFeedback("");}}/></label>
 <Button className="justify-self-start" disabled={!raw.trim()} onClick={()=>review(raw)}>Review pasted chat</Button></>}
 {preview&&<><label className="grid gap-2 text-sm">Chat name<input aria-label="Chat name" className="min-h-11 rounded-xl border bg-background px-3" value={label} maxLength={80} required aria-invalid={nameError} aria-describedby={nameError?"android-chat-name-error":undefined} onChange={e=>{setLabel(e.target.value);if(e.target.value.trim()){setNameError(false);setFeedback("");}}}/>{nameError&&<span id="android-chat-name-error" className="text-sm text-red-600 dark:text-red-400">Chat name is required.</span>}</label>
 <label className="grid gap-2 text-sm">Chat type<select value={kind} className="min-h-11 rounded-xl border bg-background px-3" onChange={e=>setKind(e.target.value==="group"?"group":"individual")}><option value="individual">Individual</option><option value="group">Group</option></select></label>
 <p className="text-sm font-medium">{preview.messages.length} reviewed messages</p>
 <div className="max-h-72 overflow-y-auto divide-y rounded-xl border">{preview.messages.map((m,i)=><div key={i} className="min-w-0 p-3 text-sm"><p className="font-semibold [overflow-wrap:anywhere]">{m.sender}</p><p className="text-xs text-muted-foreground">{m.time}</p><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</p></div>)}</div>
 <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-primary" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I confirm this is a fictional or permission-based redacted chat and want to import these reviewed messages.</label>
 <Button variant="primary" disabled={!consent} onClick={()=>{if(!label.trim()){setNameError(true);setFeedback("Chat name is required. Enter a name before importing.");return;}try{const outcome=importChat(label.trim(),kind,preview.messages,consent);if(!outcome){setFeedback("Import rejected. Check the reviewed messages and permission.");return;}setPreview(null);setRaw("");setConsent(false);setFeedback("");onImported(outcome.id);}catch{setFeedback("Could not complete the local import. Your reviewed copy is still available; try again.");}}}>Import into Chats</Button>
 <Button onClick={()=>{setPreview(null);setRaw("");setConsent(false);setFeedback("Review cleared.");}}>Discard reviewed copy</Button></>}
 <p role="status" className="text-sm text-muted-foreground">{feedback}</p>
 </section>;
}
