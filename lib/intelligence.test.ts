import {test} from "node:test";
import assert from "node:assert/strict";
import { searchMessages,updateCommitment,validExcerpt } from "./intelligence.ts";
import type {Message,Commitment} from "./types.ts";
const m:Message={id:"1",conversation:"Workshop",sender:"Alex",body:"Thursday staging",time:"Mon",source:"demo"};
test("search matches all terms across authorized evidence",()=>{assert.equal(searchMessages([m],"workshop staging").length,1);assert.equal(searchMessages([m],"production").length,0);assert.equal(searchMessages([m],"").length,1);});
test("commitment transitions require review first",()=>{const c:Commitment={id:"1",title:"Outline",detail:"",sourceId:"1",due:"Thursday",status:"review"};assert.equal(updateCommitment(c,"complete").status,"review");assert.equal(updateCommitment(updateCommitment(c,"accept"),"complete").status,"done");});
test("excerpts require consent and bounded nonempty text",()=>{assert.equal(validExcerpt("sample",false),false);assert.equal(validExcerpt(" ",true),false);assert.equal(validExcerpt("sample",true),true);assert.equal(validExcerpt("a".repeat(2001),true),false);});
