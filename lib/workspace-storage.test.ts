import {test} from "node:test";
import assert from "node:assert/strict";
import {emptyWorkspace,readWorkspace,writeWorkspace} from "./workspace-storage.ts";
test("new workspace is empty and named import survives serialization",()=>{
 const state=emptyWorkspace();assert.equal(state.messages.length,0);assert.equal(state.topics.length,0);
 state.selectedChats=[{id:"chat",label:"Test friend",kind:"individual",transferId:"transfer"}];
 state.messages=[{id:"message",chatId:"chat",conversation:"Test friend",sender:"Friend",time:"2026-12-02T09:00:00",body:"Hey",source:"excerpt",imported:true}];
 state.lastImportedId="chat";let raw="";
 writeWorkspace({setItem:(_key,value)=>{raw=value;}},"test",state);
 assert.deepEqual(readWorkspace(raw),state);
 assert.throws(()=>readWorkspace("{broken"));
 assert.throws(()=>writeWorkspace({setItem:()=>{throw Error("quota");}},"test",state));
 assert.equal(readWorkspace(null).messages.length,0);
});
