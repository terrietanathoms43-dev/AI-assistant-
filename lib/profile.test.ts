import {test} from "node:test";
import assert from "node:assert/strict";
import {validProfile} from "./profile.ts";
test("profile validation allows only safe names and known avatar choices",()=>{
 const valid={username:"Bubbli_1",display_name:"My profile",avatar_style:"cat",avatar_color:"blue"};
 assert.equal(validProfile(valid),true);
 assert.equal(validProfile({...valid,username:"two words"}),false);
 assert.equal(validProfile({...valid,avatar_style:"<script>"}),false);
 assert.equal(validProfile({...valid,display_name:" "}),false);
});
