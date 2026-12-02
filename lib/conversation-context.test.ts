import {test} from "node:test";
import assert from "node:assert/strict";
import {deriveContext} from "./conversation-context.ts";
import type {Message} from "./types.ts";
const row=(body:string):Message=>({id:"test",conversation:"Test friend",sender:"Friend",time:"2026-12-02T09:00:00",body,source:"excerpt"});
test("ordinary greetings and unclassified text always produce grounded context",()=>{
 const greeting=deriveContext([row("Hey")]);assert.ok(greeting.tags.includes("Greetings"));assert.match(greeting.summary,/Hey/);assert.deepEqual(greeting.sourceIds,["test"]);
 const plain=deriveContext([row("I ate rice.")]);assert.ok(plain.tags.includes("Conversation exchange"));assert.match(plain.summary,/I ate rice/);
 assert.equal(deriveContext([]).count,0);
});
