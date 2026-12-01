import {test} from "node:test";
import assert from "node:assert/strict";
import { searchMessages,recentConversations,updateCommitment,validExcerpt } from "./intelligence.ts";
import type {Message,Commitment} from "./types.ts";
const m:Message={id:"1",conversation:"Workshop",sender:"Alex",body:"Thursday staging",time:"Mon",source:"demo"};
const c:Commitment={id:"1",title:"Outline",detail:"",sourceId:"1",due:"Thursday",status:"review"};
test("search matches all terms across authorized evidence",()=>{assert.equal(searchMessages([m],"WORKSHOP staging").length,1);assert.equal(searchMessages([m],"production").length,0);assert.equal(searchMessages([m],"").length,1);});
test("search handles empty data and whitespace",()=>{assert.deepEqual(searchMessages([],"x"),[]);assert.deepEqual(searchMessages([m]," \n "),[m]);});
test("recents select newest distinct conversations without mutating input",()=>{const items=[m,{...m,id:"2",conversation:"Study"},{...m,id:"3"},{...m,id:"4",conversation:"Local excerpts",source:"excerpt" as const}];assert.deepEqual(recentConversations(items).map(x=>x.id),["4","3","2"]);assert.deepEqual(items.map(x=>x.id),["1","2","3","4"]);assert.deepEqual(recentConversations(items,0),[]);assert.deepEqual(recentConversations([],3),[]);assert.deepEqual(recentConversations(items,1).map(x=>x.id),["4"]);});
test("commitment transitions require review first",()=>{assert.equal(updateCommitment(c,"complete").status,"review");assert.equal(updateCommitment(updateCommitment(c,"accept"),"complete").status,"done");});
test("completed and dismissed tasks can be restored to the appropriate status",()=>{assert.equal(updateCommitment(updateCommitment(c,"dismiss"),"undo").status,"review");assert.equal(updateCommitment({...c,status:"done"},"undo").status,"open");});
test("invalid transitions do not mutate the task",()=>{assert.equal(updateCommitment(c,"undo"),c);assert.equal(updateCommitment({...c,status:"open"},"dismiss").status,"open");assert.equal(c.status,"review");});
test("excerpts require consent and bounded nonempty text",()=>{assert.equal(validExcerpt("sample",false),false);assert.equal(validExcerpt(" ",true),false);assert.equal(validExcerpt("sample",true),true);assert.equal(validExcerpt("a".repeat(2000),true),true);assert.equal(validExcerpt("a".repeat(2001),true),false);});

import {validTaskTitle,validTopic} from "./intelligence.ts";
test("local planning inputs require bounded nonblank text",()=>{assert.equal(validTaskTitle(" "),false);assert.equal(validTaskTitle("a".repeat(121)),false);assert.equal(validTaskTitle("Plan a workshop"),true);assert.equal(validTopic("Study",""),false);assert.equal(validTopic("Study","probability"),true);assert.equal(validTopic("a".repeat(61),"x"),false);});

import {conversationKey,validChatLabel,renameSelectedChat,removeSelectedEvidence} from "./intelligence.ts";
test("selected chat identity is distinct from a display label",()=>{
 const first={...m,chatId:"first",conversation:"Study",source:"excerpt" as const};
 const second={...first,id:"2",chatId:"second"};
 assert.notEqual(conversationKey(first),conversationKey(second));
 assert.equal(recentConversations([first,second]).length,2);
 assert.deepEqual(removeSelectedEvidence([first,second],"first"),[second]);
 assert.equal(renameSelectedChat([first,second],{id:"first",label:"Study",kind:"group"},"New name")[0].conversation,"New name");
 assert.equal(renameSelectedChat([first,second],{id:"first",label:"Study",kind:"group"},"New name")[1].conversation,"Study");
 assert.equal(validChatLabel(" "),false);assert.equal(validChatLabel("a".repeat(81)),false);assert.equal(validChatLabel("Study"),true);
});

import {validDueDate,removeEvidenceTasks,prioritizeTasks,planningEvidence} from "./intelligence.ts";
test("date validation and task ordering",()=>{
 assert.equal(validDueDate("2026-02-30"),false);
 assert.equal(validDueDate("2026-12-01"),true);
 assert.equal(validDueDate(""),true);
 assert.deepEqual(prioritizeTasks([{...c,id:"later",status:"open",due:"2026-12-04"},{...c,id:"sooner",status:"open",due:"2026-12-02"},{...c,id:"review",status:"review"}]).map(t=>t.id),["sooner","later"]);
});
test("removing selected evidence removes only dependent tasks",()=>{
 assert.deepEqual(removeEvidenceTasks([c,{...c,id:"manual",sourceId:""},{...c,id:"other",sourceId:"other"}],["1"]).map(t=>t.id),["manual","other"]);
});
test("planning evidence does not invent a deadline or commitment",()=>{
 const row={...m,body:"Could you prepare the notes? Thursday works."};
 const matches=planningEvidence([row]);
 assert.equal(matches[0].messages[0],row);
 assert.equal(matches[1].messages[0],row);
 assert.equal(matches[2].messages[0],row);
 assert.equal(planningEvidence([{...m,body:"Hello"}]).every(x=>x.messages.length===0),true);
});

import {newImportRows,findContext} from "./intelligence.ts";
test("repeat import compares occurrence counts in only the selected chat",()=>{
 const row={sender:"Alex",time:"01/12/2026, 9:00",body:"Agreed"};
 const existing=[{...m,...row,chatId:"a",imported:true},{...m,...row,chatId:"b",imported:true}];
 assert.equal(newImportRows(existing,"a",[row]).length,0);
 assert.equal(newImportRows(existing,"a",[row,row]).length,1);
 assert.equal(newImportRows(existing,"c",[row]).length,1);
});
test("question retrieval handles filler words without inventing answers",()=>{
 const matching={...m,body:"Workshop Thursday at 2 PM"};
 const unrelated={...m,id:"2",conversation:"Study",body:"Probability notes"};
 assert.deepEqual(findContext([unrelated,matching],"When is the workshop?").map(x=>x.id),["1"]);
 assert.equal(findContext([matching],"what did we do?").length,0);
});
