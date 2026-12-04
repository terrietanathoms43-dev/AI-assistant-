import type {Message,SelectedChat,Topic,AssistantThread} from "./types";
import {resolveBackupSenders} from "./intelligence.ts";
export type SavedWorkspace={version:1;messages:Message[];selectedChats:SelectedChat[];topics:Topic[];assistantName:string;threads:AssistantThread[];activeThread:string;lastImportedId:string};
export const MAX_STORAGE_CHARS=50_000_000;
export function emptyWorkspace():SavedWorkspace{return {version:1,messages:[],selectedChats:[],topics:[],assistantName:"Bubbli",threads:[{id:"initial",title:"New chat",turns:[],scope:"all"}],activeThread:"initial",lastImportedId:""};}
function str(value:unknown,max:number):value is string{return typeof value==="string"&&value.length<=max;}
function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==="object"&&!Array.isArray(value);}
export function readWorkspace(raw:string|null):SavedWorkspace{
 if(raw===null)return emptyWorkspace();
 if(raw.length>MAX_STORAGE_CHARS)throw Error("Workspace too large");
 const s:unknown=JSON.parse(raw);
 if(!record(s)||s.version!==1||!str(s.assistantName,40)||!s.assistantName.trim()||!str(s.activeThread,80)||!str(s.lastImportedId,80)||!Array.isArray(s.messages)||!Array.isArray(s.selectedChats)||!Array.isArray(s.topics)||!Array.isArray(s.threads)||!s.threads.length)throw Error("Invalid workspace");
 const chats=s.selectedChats.filter(c=>record(c)&&str(c.id,80)&&str(c.label,80)&&!!c.label.trim()&&(c.kind==="individual"||c.kind==="group")&&(c.category===undefined||["Work","Friends","Family","Travel","Study","Community","Personal","Uncategorized"].includes(String(c.category)))&&(c.transferId===undefined||str(c.transferId,80)));
 const ids=new Set(chats.map(c=>c.id));
 if(chats.length!==s.selectedChats.length||ids.size!==chats.length)throw Error("Invalid chats");
 const messages=s.messages.filter(m=>record(m)&&m.source==="excerpt"&&str(m.id,80)&&str(m.conversation,80)&&str(m.sender,80)&&str(m.time,80)&&str(m.body,2000)&&!!m.body.trim()&&(m.chatId===undefined||ids.has(m.chatId))&&(m.imported===undefined||typeof m.imported==="boolean"));
 if(messages.length!==s.messages.length||new Set(messages.map(m=>m.id)).size!==messages.length)throw Error("Invalid messages");
 const topics=s.topics.filter(t=>record(t)&&str(t.id,80)&&str(t.name,60)&&str(t.query,120)&&typeof t.following==="boolean");
 const threads=s.threads.filter(t=>record(t)&&str(t.id,80)&&str(t.title,100)&&str(t.scope,100)&&Array.isArray(t.turns)&&t.turns.length<=100&&t.turns.every(v=>record(v)&&str(v.id,80)&&(v.role==="user"||v.role==="assistant")&&str(v.text,30000)&&(v.draft===undefined||str(v.draft,2000))&&(v.sourceIds===undefined||(Array.isArray(v.sourceIds)&&v.sourceIds.every(id=>str(id,80))))));
 if(topics.length!==s.topics.length||threads.length!==s.threads.length||!threads.some(t=>t.id===s.activeThread))throw Error("Invalid local preferences");
 return {version:1,messages:resolveBackupSenders(messages as Message[],chats as SelectedChat[]),selectedChats:chats as SelectedChat[],topics:topics as Topic[],threads:threads as AssistantThread[],assistantName:s.assistantName,activeThread:s.activeThread,lastImportedId:ids.has(s.lastImportedId)?s.lastImportedId:""};
}
export function writeWorkspace(storage:Pick<Storage,"setItem">,key:string,state:SavedWorkspace){const raw=JSON.stringify(state);if(raw.length>MAX_STORAGE_CHARS)throw Error("Workspace full");readWorkspace(raw);storage.setItem(key,raw);}
