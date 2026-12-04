"use client";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {useWorkspace} from "./provider";
import {useAutoBackup} from "./auto-backup-provider";
export function AccountBackup(){
 const {accountScope}=useWorkspace(),backup=useAutoBackup();
 const [password,setPassword]=useState(""),[repeat,setRepeat]=useState(""),[copy,setCopy]=useState(false),[replace,setReplace]=useState(false),[remove,setRemove]=useState(false);
 if(!accountScope||!backup)return null;
 const active=backup.phase==="enabled"||backup.phase==="saving";
 const waiting=backup.busy||backup.phase==="saving"||backup.phase==="loading";
 return <section className="bubbli-settings-card min-w-0 rounded-[22px] border p-4 grid gap-3" aria-label="Account backups">
  <div className="flex items-center justify-between gap-2"><h2 className="text-base font-semibold">Automatic cloud sync</h2><span className="text-xs font-medium text-muted-foreground">{active?"On":backup.phase==="conflict"?"Needs attention":backup.phase==="error"?"Retrying / unavailable":backup.phase==="loading"?"Checking…":"Off"}</span></div>
  <p className="text-sm text-muted-foreground">Your approved chats, topics and assistant history are saved locally and synchronized to encrypted Supabase storage automatically while Bubbli is open. Clean local copies receive cloud changes automatically. Conflicting edits are never silently replaced. Set your recovery passphrase once per device; it is not uploaded.</p>
  {backup.lastSaved&&<p className="text-xs text-muted-foreground">Last confirmed sync: {new Date(backup.lastSaved).toLocaleString()}</p>}
  {!active&&backup.phase!=="loading"&&<form className="grid gap-2" onSubmit={async e=>{e.preventDefault();if(password!==repeat)return;await backup.enable(password,copy,replace);setPassword("");setRepeat("");}}>
   <label className="grid gap-1 text-sm">Recovery passphrase<input type="password" autoComplete="new-password" minLength={12} maxLength={256} required value={password} disabled={waiting} onChange={e=>setPassword(e.target.value)} className="min-h-11 rounded-xl border bg-background px-3"/></label>
   <label className="grid gap-1 text-sm">Confirm recovery passphrase<input type="password" autoComplete="new-password" minLength={12} maxLength={256} required value={repeat} disabled={waiting} onChange={e=>setRepeat(e.target.value)} className="min-h-11 rounded-xl border bg-background px-3"/></label><p className="text-xs text-muted-foreground">Use at least 12 characters. On a new device, use the same passphrase to restore your existing backup. Keep it somewhere safe.</p>
   <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={copy} onChange={e=>setCopy(e.target.checked)}/>Include my previously saved device workspace (only when no cloud backup exists).</label>
   <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={replace} onChange={e=>setReplace(e.target.checked)}/>If restoring an existing backup or device copy, allow it to replace the current local account workspace.</label>
   <Button type="submit" variant="primary" disabled={waiting||password.length<12||password!==repeat}>Enable automatic sync / restore</Button>
  </form>}
  {active&&<Button disabled={waiting} onClick={()=>void backup.pause()}>Pause cloud sync</Button>}
  {!remove?<Button disabled={waiting} onClick={()=>setRemove(true)}>Delete cloud backup</Button>:<div className="grid gap-2"><p className="text-sm">Delete the saved cloud copy and stop automatic backups on this device? Local data will remain.</p><div className="flex flex-wrap gap-2"><Button disabled={waiting} onClick={async()=>{await backup.deleteCloud();setRemove(false);}}>Confirm delete</Button><Button disabled={waiting} onClick={()=>setRemove(false)}>Cancel</Button></div></div>}
  {backup.message&&<p role="status" className="text-sm">{backup.message}</p>}
 </section>;
}
