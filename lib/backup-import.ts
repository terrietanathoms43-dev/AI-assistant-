import type {Message,SelectedChat} from "./types";
import {backupSender,resolveBackupSenders} from "./intelligence.ts";
import {MAX_STORAGE_CHARS,readWorkspace,type SavedWorkspace} from "./workspace-storage.ts";

// Prepared on the native side from explicitly approved conversations only.
// The source scope is a stable, locally assigned account-specific identity.
export type BackupRow={id:string;sender:string;timestamp:number;body:string};
export type BackupChat={id:string;label:string;kind:SelectedChat["kind"];rows:BackupRow[]};
export type BackupBatch={version:1;chats:BackupChat[]};
const HASH=/^[a-f0-9]{64}$/;
const PREFIX="backup:";
const goodText=(v:unknown,max:number):v is string=>typeof v==="string"&&v.length<=max&&!!v.trim();
const isRecord=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const validTime=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0&&v<=8640000000000000;

/** No write, no transfer, no implicit approval. A caller commits the entire returned state once. */
export function planBackupImport(current:SavedWorkspace,batch:unknown,consent:boolean,refreshOnly=false):{state:SavedWorkspace;added:number;skipped:number}|null{
 if(!consent||!isRecord(batch)||batch.version!==1||!Array.isArray(batch.chats)||!batch.chats.length||batch.chats.length>50)return null;
 const selectedChats=[...current.selectedChats],messages=resolveBackupSenders(current.messages,current.selectedChats);
 const existingChats=new Map(selectedChats.map(c=>[c.id,c]));
 const existingMessages=new Map(messages.map(m=>[m.id,m]));
 let added=0,skipped=0,total=0,last=current.lastImportedId;
 const seenChats=new Set<string>();
 for(const c of batch.chats){
  if(!isRecord(c)||typeof c.id!=="string"||!HASH.test(c.id)||seenChats.has(c.id)||!goodText(c.label,80)||(c.kind!=="individual"&&c.kind!=="group")||!Array.isArray(c.rows)||!c.rows.length||c.rows.length>500)return null;
  seenChats.add(c.id);total+=c.rows.length;if(total>3000)return null;
  const id=PREFIX+c.id;
  const previous=existingChats.get(id);
  if(refreshOnly&&!previous)return null; // Removed or unapproved chats must never be recreated by refresh.
  if(previous&&previous.kind!==c.kind)return null;
  const chat:SelectedChat=previous??{id,label:c.label.trim(),kind:c.kind};
  if(!previous){selectedChats.push(chat);existingChats.set(id,chat);}
  const fresh:Message[]=[];
  for(const row of c.rows){
   if(!isRecord(row)||typeof row.id!=="string"||!HASH.test(row.id)||!goodText(row.sender,80)||!goodText(row.body,2000)||!validTime(row.timestamp))return null;
   const messageId=PREFIX+row.id,time=new Date(row.timestamp).toISOString();
   const before=existingMessages.get(messageId),sender=backupSender(chat,row.sender);
   // An ID collision with a different conversation is invalid; never merge by display label.
   if(before){if(before.chatId!==id||before.body!==row.body||before.time!==time||before.sender!==sender)return null;skipped++;continue;}
   const next:Message={id:messageId,chatId:id,conversation:chat.label,sender,body:row.body,time,source:"excerpt",imported:true};
   fresh.push(next);existingMessages.set(messageId,next);added++;
  }
  fresh.sort((a,b)=>a.time.localeCompare(b.time));messages.push(...fresh);last=id;
 }
 // Keep dated backup messages chronological even when older pages are imported later.
 // Preserve the positions and relative order of pre-existing legacy/manual rows.
 const chronological=messages.filter(m=>m.id.startsWith(PREFIX)).sort((a,b)=>a.time.localeCompare(b.time)||a.id.localeCompare(b.id));
 let index=0;
 const ordered=messages.map(m=>m.id.startsWith(PREFIX)?chronological[index++]:m);
 const state:SavedWorkspace={...current,selectedChats,messages:ordered,lastImportedId:last};
 try{const raw=JSON.stringify(state);if(raw.length>MAX_STORAGE_CHARS)return null;readWorkspace(raw);}catch{return null;}
 return {state,added,skipped};
}
