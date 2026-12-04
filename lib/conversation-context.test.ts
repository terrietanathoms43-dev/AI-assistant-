import {test} from "node:test";
import assert from "node:assert/strict";
import {deriveContext,buildConversationIndex} from "./conversation-context.ts";
import type {Message} from "./types.ts";
const row=(body:string):Message=>({id:"test",conversation:"Test friend",sender:"Friend",time:"2026-12-02T09:00:00",body,source:"excerpt"});
test("ordinary greetings and unclassified text always produce grounded context",()=>{
 const greeting=deriveContext([row("Hey")]);assert.ok(greeting.tags.includes("Greetings"));assert.match(greeting.summary,/Hey/);assert.deepEqual(greeting.sourceIds,["test"]);
 const plain=deriveContext([row("I ate rice.")]);assert.ok(plain.tags.includes("Conversation exchange"));assert.match(plain.summary,/I ate rice/);
 assert.equal(deriveContext([]).count,0);
});


test("automatic context indexes all saved chats and updates when messages change",()=>{
 const a={...row("We agreed to meet Friday."),id:"a"};
 const b={...row("The project deadline is tomorrow."),id:"b",conversation:"Work"};
 const index=buildConversationIndex([a,b]);
 assert.equal(index.contexts.length,2);
 assert.ok(index.topics.some(t=>t.name==="Meetings and plans"&&t.count===2));
 assert.ok(index.topics.some(t=>t.name==="Decisions mentioned"&&t.sourceIds.includes("a")));
 assert.equal(buildConversationIndex([b]).topics.some(t=>t.name==="Decisions mentioned"),false);
});
