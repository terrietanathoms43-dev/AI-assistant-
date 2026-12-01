import {test} from "node:test";
import assert from "node:assert/strict";
import {replyToQuestion} from "./assistant-local.ts";
import type {Message,AssistantThread} from "./types.ts";
const m:Message={id:"1",conversation:"Study group",sender:"Sam",body:"Friday at 2 PM",time:"Monday",source:"demo"};
const other:Message={...m,id:"2",conversation:"Other",body:"Friday secret example"};
const t:AssistantThread={id:"test",title:"New",scope:"all",turns:[]};
test("named conversation narrows evidence",()=>{const r=replyToQuestion([m,other],t,"Show conversation Study group");assert.equal(r.scope,"local:Study group");assert.deepEqual(r.sourceIds,["1"]);});
test("followup uses selected scope and no automatic sending",()=>{const r=replyToQuestion([m,other],{...t,scope:"local:Study group",turns:[{id:"a",role:"assistant",text:"Found",sourceIds:["1"]}]},"Create a response to that person");assert.ok(r.draft);assert.deepEqual(r.sourceIds,["1"]);assert.match(replyToQuestion([m],t,"Send it off").text,/cannot send/);});
