import {test} from "node:test";
import assert from "node:assert/strict";
import {validProfile,avatarOptions,styles,collections,skinTones,validVariant,validPhoto} from "./profile.ts";
test("profile validation allows only safe names and known avatar choices",()=>{
 const valid={username:"Bubbli_1",display_name:"My profile",avatar_style:"cat",avatar_color:"blue"};
 assert.equal(validProfile(valid),true);
 assert.equal(validProfile({...valid,username:"two words"}),false);
 assert.equal(validProfile({...valid,avatar_style:"<script>"}),false);
 assert.equal(validProfile({...valid,display_name:" "}),false);
});

test("human avatar picker preserves every stored avatar identifier",()=>{
 assert.deepEqual(avatarOptions.map(a=>a.id),[...styles]);
 assert.equal(new Set(avatarOptions.map(a=>a.label)).size,styles.length);
 for(const avatar of avatarOptions)assert.equal(validProfile({username:"sample",display_name:"Sample",avatar_style:avatar.id,avatar_color:"lavender"}),true);
});

test("all 96 character choices validate and unsafe photo formats are rejected",()=>{let n=0;for(const group of ["female","male"] as const)for(const style of collections[group])for(const tone of skinTones){assert.equal(validVariant(group+":"+style.id+":"+tone.id),true);n++;}assert.equal(n,96);assert.equal(validVariant("female:fade:deep"),false);assert.equal(validVariant("male:fade:unknown"),false);assert.equal(validPhoto("data:image/svg+xml;base64,AAAA"),false);assert.equal(validPhoto("https://example.com/photo.jpg"),false);assert.equal(validPhoto(null),true);});

import {characters,characterGroups,getCharacter} from "./avatar-catalog.ts";
test("unique character library includes two individually named people per gender and heritage group",()=>{assert.equal(characters.length,24);assert.equal(new Set(characters.map(c=>c.id)).size,24);assert.equal(new Set(characters.map(c=>c.hairstyle)).size,24);for(const g of characterGroups)for(const gender of ["female","male"])assert.equal(characters.filter(c=>c.group===g.id&&c.gender===gender).length,2);for(const c of characters){assert.equal(validVariant("character:"+c.id),true);assert.equal(getCharacter("character:"+c.id)?.name,c.name);}assert.equal(validVariant("character:unknown"),false);});
