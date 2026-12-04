import {test} from "node:test";
import assert from "node:assert/strict";
import {planBackupImport,type BackupBatch} from "./backup-import.ts";
import {emptyWorkspace} from "./workspace-storage.ts";
const hash=(c:string)=>c.repeat(64);
const batch:BackupBatch={version:1,chats:[{id:hash("a"),label:"Study",kind:"group",rows:[{id:hash("b"),sender:"You",timestamp:1700000000000,body:"Hello"}]},{id:hash("c"),label:"Study",kind:"individual",rows:[{id:hash("d"),sender:"Sender",timestamp:1700000001000,body:"Hello"}]}]};
test("bulk import is atomic, explicitly approved and idempotent by opaque IDs",()=>{
 const empty=emptyWorkspace();assert.equal(planBackupImport(empty,batch,false),null);
 const first=planBackupImport(empty,batch,true)!;assert.equal(first.added,2);assert.equal(first.state.selectedChats.length,2);assert.equal(empty.messages.length,0);
 const second=planBackupImport(first.state,batch,true)!;assert.equal(second.added,0);assert.equal(second.skipped,2);assert.equal(second.state.messages.length,2);
 assert.equal(first.state.messages[0].time,"2023-11-14T22:13:20.000Z");
});
test("same display names remain separate and renamed labels are preserved",()=>{
 const first=planBackupImport(emptyWorkspace(),batch,true)!;
 first.state.selectedChats[0].label="Renamed";
 const later:BackupBatch={version:1,chats:[{...batch.chats[0],rows:[{...batch.chats[0].rows[0],id:hash("e")}]}]};
 const next=planBackupImport(first.state,later,true)!;
 assert.equal(next.state.selectedChats.length,2);assert.equal(next.state.messages.find(m=>m.id==="backup:"+hash("e"))?.conversation,"Renamed");
});
test("invalid rows and cross-chat identifier collisions fail without changing state",()=>{
 const empty=emptyWorkspace();
 const wrong={...batch,chats:[batch.chats[0],{...batch.chats[1],rows:[batch.chats[0].rows[0]]}]};
 assert.equal(planBackupImport(empty,wrong,true),null);assert.equal(empty.messages.length,0);
 assert.equal(planBackupImport(empty,{version:1,chats:[{...batch.chats[0],rows:[{...batch.chats[0].rows[0],timestamp:NaN}]}]},true),null);
 assert.equal(planBackupImport(empty,{version:1,chats:[{...batch.chats[0],rows:[{...batch.chats[0].rows[0],body:"x".repeat(2001)}]}]},true),null);
});

test("same identifier with different content is rejected rather than silently overwritten",()=>{
 const first=planBackupImport(emptyWorkspace(),batch,true)!;
 const conflicting={version:1,chats:[{...batch.chats[0],rows:[{...batch.chats[0].rows[0],body:"Changed body"}]}]};
 assert.equal(planBackupImport(first.state,conflicting,true),null);
 assert.equal(first.state.messages[0].body,"Hello");
});

test("refresh adds only new messages to previously imported chats, and never recreates deleted chats",()=>{
 const old=planBackupImport(emptyWorkspace(),batch,true)!;
 const refresh:BackupBatch={version:1,chats:[{...batch.chats[0],rows:[...batch.chats[0].rows,{...batch.chats[0].rows[0],id:hash("e"),timestamp:1700000002000,body:"New fictional message"}]}]};
 assert.equal(planBackupImport(emptyWorkspace(),refresh,true,true),null);
 const next=planBackupImport(old.state,refresh,true,true)!;
 assert.equal(next.added,1);assert.equal(next.skipped,1);assert.equal(next.state.selectedChats.length,2);
 const removed={...next.state,selectedChats:next.state.selectedChats.filter(c=>c.id!=="backup:"+hash("a")),messages:next.state.messages.filter(m=>m.chatId!=="backup:"+hash("a"))};
 assert.equal(planBackupImport(removed,refresh,true,true),null);
 assert.equal(planBackupImport(old.state,{version:1,chats:[...refresh.chats,{...batch.chats[1],id:hash("f")}]},true,true),null);
});

test("older history pages do not replace the latest message or reorder legacy rows",()=>{
 const initial=planBackupImport(emptyWorkspace(),batch,true)!;
 const older:BackupBatch={version:1,chats:[{...batch.chats[0],rows:[{id:hash("f"),sender:"You",timestamp:1600000000000,body:"Older page"}]}]};
 const next=planBackupImport(initial.state,older,true)!;
 assert.deepEqual(next.state.messages.map(m=>m.body),["Older page","Hello","Hello"]);
 assert.equal(next.state.messages.at(-1)?.id,"backup:"+hash("d"));
});


test("individual backup names resolve, group attribution stays separate, repeated imports remain idempotent",()=>{
 const individual={...batch.chats[1],label:"Saved contact",rows:[{...batch.chats[1].rows[0],sender:"Unknown sender"},{...batch.chats[1].rows[0],id:hash("f"),sender:"You"}]};
 const group={...batch.chats[0],rows:[{...batch.chats[0].rows[0],sender:"Unknown sender"}]};
 const incoming={version:1 as const,chats:[group,individual]};
 const first=planBackupImport(emptyWorkspace(),incoming,true)!;
 assert.equal(first.state.messages.find(m=>m.id==="backup:"+hash("d"))?.sender,"Saved contact");
 assert.equal(first.state.messages.find(m=>m.id==="backup:"+hash("f"))?.sender,"You");
 assert.equal(first.state.messages.find(m=>m.id==="backup:"+hash("b"))?.sender,"Unknown sender");
 assert.equal(planBackupImport(first.state,incoming,true)?.skipped,3);
});
