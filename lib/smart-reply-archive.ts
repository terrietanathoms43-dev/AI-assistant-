import type {Message,SelectedChat} from "./types";
export type ArchiveRow={role:"unknown";text:string;sender:string;time:string};
export function archiveForChat(chats:readonly SelectedChat[],messages:readonly Message[],chatId:string){
 const chat=chats.find(c=>c.id===chatId&&c.kind==="individual");if(!chat)return null;
 const rows:ArchiveRow[]=messages.filter(m=>m.chatId===chat.id&&m.source==="excerpt"&&m.imported===true&&m.body.trim()).map(m=>({role:"unknown",text:m.body,sender:m.sender,time:m.time}));
 return {id:chat.id,label:chat.label,rows};
}
export function archiveCatalog(chats:readonly SelectedChat[],messages:readonly Message[]){
 const counts=new Map<string,number>();for(const m of messages)if(m.chatId&&m.source==="excerpt"&&m.imported===true&&m.body.trim())counts.set(m.chatId,(counts.get(m.chatId)??0)+1);
 return chats.filter(c=>c.kind==="individual"&&(counts.get(c.id)??0)>0).map(c=>({id:c.id,label:c.label,count:counts.get(c.id)!}));
}
