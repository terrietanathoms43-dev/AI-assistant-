import {test} from "node:test";
import assert from "node:assert/strict";
import {replyToQuestion} from "./assistant-local.ts";
import type {Message,AssistantThread} from "./types.ts";
const m:Message={id:"1",conversation:"Study group",sender:"Sam",body:"Friday at 2 PM",time:"Monday",source:"demo"};
const other:Message={...m,id:"2",conversation:"Other",body:"Friday secret example"};
const t:AssistantThread={id:"test",title:"New",scope:"all",turns:[]};
test("named conversation narrows evidence",()=>{const r=replyToQuestion([m,other],t,"Show conversation Study group");assert.equal(r.scope,"local:Study group");assert.deepEqual(r.sourceIds,["1"]);});
test("followup uses selected scope and no automatic sending",()=>{const r=replyToQuestion([m,other],{...t,scope:"local:Study group",turns:[{id:"a",role:"assistant",text:"Found",sourceIds:["1"]}]},"Create a response to that person");assert.ok(r.draft);assert.deepEqual(r.sourceIds,["1"]);assert.match(replyToQuestion([m],t,"Send it off").text,/cannot send/);});

test("last discussion prioritizes recent substantive imported text",()=>{
 const older={...m,id:"old",body:"An older subject",time:"2026-12-01T09:00:00Z"};
 const recent={...m,id:"recent",body:"We need to submit the project tomorrow.",time:"2026-12-02T09:00:00Z"};
 const ack={...m,id:"ack",body:"Okay",time:"2026-12-02T09:01:00Z"};
 const r=replyToQuestion([ack,older,recent,other],t,"What was the last thing I discussed with Study group?");
 assert.equal(r.scope,"local:Study group");assert.match(r.text,/submit the project tomorrow/);assert.doesNotMatch(r.text,/older subject|secret example|matching messages/);assert.deepEqual(r.sourceIds,["recent","ack"]);
 assert.deepEqual(replyToQuestion([older,ack,recent],t,"What was the latest message?").sourceIds,["ack"]);
});
test("ambiguous latest question does not mix unrelated chats",()=>{assert.match(replyToQuestion([m,other],t,"What was my last conversation?").text,/Which conversation/);});


test("assistant uses the precomputed imported context without asking for manual topic entry",()=>{
 const rows=[{...m,id:"p",body:"The project deadline is Friday.",time:"2026-12-02T10:00:00Z"}];
 const r=replyToQuestion(rows,t,"Give me a recap");
 assert.match(r.text,/Projects and work/);
 assert.deepEqual(r.sourceIds,["p"]);
});
