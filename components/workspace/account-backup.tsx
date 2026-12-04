"use client";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {useWorkspace} from "./provider";
import {encryptBackup,decryptBackup} from "@/lib/account-backup";
import {readWorkspace} from "@/lib/workspace-storage";
type Backup={revision:string;updated_at:string;envelope?:string};
export function AccountBackup(){
 const {accountScope,readBackupSource,restoreBackup}=useWorkspace();
 const [password,setPassword]=useState(""),[repeat,setRepeat]=useState(""),[source,setSource]=useState("account");
 const [backup,setBackup]=useState<Backup|null>(null),[checked,setChecked]=useState(false),[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 if(!accountScope)return null;
 const owner=accountScope;
 async function request(method:string,body?:unknown,revision?:string){
  const response=await fetch("/api/account-backup",{method,cache:"no-store",credentials:"same-origin",headers:{"x-bubbli-owner":owner,"Content-Type":"application/json",...(revision?{"x-bubbli-revision":revision}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const value=await response.json();if(!response.ok)throw Error(value.error||"Cloud backup unavailable.");return value.backup as Backup|null;
 }
 async function run(action:"check"|"save"|"restore"|"delete"){
  setBusy(true);setMessage("");
  try{
   if(action==="check"){const remote=await request("GET");setBackup(remote?{revision:remote.revision,updated_at:remote.updated_at}:null);setChecked(true);setMessage(remote?"Cloud backup found.":"No cloud backup yet.");}
   if(action==="save"){
    if(!checked||password!==repeat||password.length<12)throw Error("Check cloud backup first and enter a matching passphrase of at least 12 characters.");
    if(backup&&!confirm)throw Error("Confirm replacement first.");
    const state=readBackupSource(source==="device");if(!state)throw Error("No saved device workspace found.");
    const envelope=await encryptBackup(state,password,owner);
    const result=await request("POST",{envelope,expectedRevision:backup?.revision??null});
    setBackup(result);setMessage("Encrypted backup saved to your account. Keep your passphrase safe.");
   }
   if(action==="restore"){
    if(!backup||!confirm)throw Error("Confirm replacement of the local account workspace first.");
    const remote=await request("GET");if(!remote?.envelope||remote.revision!==backup.revision)throw Error("Backup changed. Check again.");
    const state=await decryptBackup(remote.envelope,password,owner).catch(()=>{throw Error("Could not unlock this backup. Check the passphrase.");});
    if(!restoreBackup(readWorkspace(JSON.stringify(state))))throw Error("Local storage could not be updated. Your existing data is unchanged.");
    setMessage("Cloud backup restored to this signed-in workspace.");
   }
   if(action==="delete"){
    if(!backup||!confirm)throw Error("Confirm cloud backup deletion first.");
    await request("DELETE",undefined,backup.revision);setBackup(null);setMessage("Cloud backup deleted. Local data is unchanged.");
   }
   setPassword("");setRepeat("");
  }catch(error){setMessage(error instanceof Error?error.message:"Backup action failed.");}
  finally{setBusy(false);setConfirm(false);}
 }
 return <section className="bubbli-settings-card min-w-0 rounded-[22px] border p-4 grid gap-3" aria-label="Account backups">
  <h2 className="text-base font-semibold">Account backups</h2>
  <p className="text-sm text-muted-foreground">Save a private, encrypted copy of your chats, topics and assistant history to your account. Restore it after reinstalling or switching devices. Backups are manual and require a separate passphrase; Bubbli cannot recover it. WhatsApp keys and Android folder permissions are never uploaded.</p>
  <Button disabled={busy} onClick={()=>void run("check")}>Check cloud backup</Button>
  {checked&&<><p className="text-sm">{backup?"Last saved: "+new Date(backup.updated_at).toLocaleString():"No backup saved."}</p>
  <label className="grid gap-1 text-sm">Backup source<select className="min-h-11 rounded-xl border bg-background px-3" value={source} disabled={busy} onChange={e=>setSource(e.target.value)}><option value="account">Current signed-in workspace</option><option value="device">Previously saved device workspace</option></select></label>
  {source==="device"&&<p className="text-xs text-muted-foreground">Only choose this if the existing device chats belong to you. The device copy is not removed.</p>}
  <label className="grid gap-1 text-sm">Backup passphrase<input type="password" autoComplete="new-password" maxLength={256} value={password} disabled={busy} onChange={e=>setPassword(e.target.value)} className="min-h-11 rounded-xl border bg-background px-3"/></label>
  <label className="grid gap-1 text-sm">Repeat passphrase (for saving)<input type="password" autoComplete="new-password" maxLength={256} value={repeat} disabled={busy} onChange={e=>setRepeat(e.target.value)} className="min-h-11 rounded-xl border bg-background px-3"/></label>
  {backup&&<label className="flex gap-2 text-sm items-start"><input type="checkbox" checked={confirm} disabled={busy} onChange={e=>setConfirm(e.target.checked)}/>I understand saving replaces the cloud copy, restoring replaces the local workspace for this account, and deleting removes the cloud copy.</label>}
  <div className="flex flex-wrap gap-2"><Button variant="primary" disabled={busy||password.length<12||password!==repeat||!!backup&&!confirm} onClick={()=>void run("save")}>Back up now</Button><Button disabled={busy||!backup||!confirm||password.length<12} onClick={()=>void run("restore")}>Restore backup</Button><Button disabled={busy||!backup||!confirm} onClick={()=>void run("delete")}>Delete cloud backup</Button></div></>}
  {message&&<p role="status" className="text-sm">{message}</p>}
 </section>;
}
