import {test} from "node:test";
import assert from "node:assert/strict";
import {parseAndroidHandoff,parseDirectAndroidImport,MAX_HANDOFF_CHARS} from "./android-handoff.ts";
const payload={type:"bubbli-reviewed-chat",version:1,label:"Sample",messages:[{sender:"Test",time:"2026-12-01T09:05:59",body:"Hello\nSecond line"}]};
test("reviewed chat payload round-trips",()=>assert.deepEqual(parseAndroidHandoff(JSON.stringify(payload)),{label:payload.label,messages:payload.messages}));
test("reject malformed, invalid or oversized payloads",()=>{
 for(const input of ["", "not JSON","x".repeat(MAX_HANDOFF_CHARS+1),JSON.stringify({...payload,version:2}),JSON.stringify({...payload,messages:[]}),JSON.stringify({...payload,messages:Array(101).fill(payload.messages[0])}),JSON.stringify({...payload,messages:[{...payload.messages[0],time:"2026-02-31T09:00:00"}]}),JSON.stringify({...payload,messages:[{...payload.messages[0],body:"x".repeat(2001)}]})])assert.equal(parseAndroidHandoff(input),null);
});

test("direct handoff requires approved version, valid transfer id and chat kind",()=>{
 const direct={...payload,version:2,consent:true,transferId:"12345678-1234-4123-8123-123456789abc",kind:"group"};
 assert.deepEqual(parseDirectAndroidImport(JSON.stringify(direct)),{label:payload.label,messages:payload.messages,transferId:direct.transferId,kind:"group"});
 for(const invalid of [{...direct,consent:false},{...direct,transferId:"bad"},{...direct,kind:"unknown"},{...direct,label:" "},{...direct,version:1}])assert.equal(parseDirectAndroidImport(JSON.stringify(invalid)),null);
});
