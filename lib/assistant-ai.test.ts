import {test} from "node:test";
import assert from "node:assert/strict";
import {prepareAIContext,readAIReply} from "./assistant-ai.ts";
import type {Message,AssistantThread} from "./types.ts";
const row:Message={id:"a",conversation:"Study group",sender:"Sam",body:"Deadline Friday.",time:"2026-12-01T12:00:00Z",source:"excerpt"};
const thread:AssistantThread={id:"t",scope:"all",title:"New chat",turns:[]};
test("named scope automatically includes only the intended conversation",()=>{const other={...row,id:"b",conversation:"Other",body:"Unrelated private content"};const c=prepareAIContext([row,other],thread,"What did Study group discuss?");assert.equal(c.scope,"local:Study group");assert.deepEqual(c.evidence.map(m=>m.id),["a"]);assert.equal(c.total,1);});
test("model reply cannot reference unprovided evidence",()=>{assert.deepEqual(readAIReply({text:"Friday.",sourceIds:["a","other"],draft:null},["a"])?.sourceIds,["a"]);assert.equal(readAIReply({text:"",sourceIds:[]},["a"]),null);});
