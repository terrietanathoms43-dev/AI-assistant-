import {test,expect,type Page} from "@playwright/test";
import {emptyWorkspace} from "../../lib/workspace-storage";
import {messages as examples} from "../../lib/demo";
async function deliverBackup(page:Page,raw:string){
 return page.evaluate(async raw=>{
  const w=window as unknown as {__bubbliDirectImport?:(raw:string)=>string};
  for(let i=0;i<100;i++){const status=w.__bubbliDirectImport?.(raw);if(status&&status!=="pending")return status;await new Promise(resolve=>setTimeout(resolve,50));}
  throw Error("Reviewed import did not acknowledge");
 },raw);
}
async function readStored(page:Page){
 return page.evaluate(async()=>{const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open("bubbli.workspaces.v2",2);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise<unknown>((resolve,reject)=>{const tx=db.transaction(["workspaces","pages"],"readonly"),r=tx.objectStore("workspaces").get("bubbli.workspace.v1.device"),pages=tx.objectStore("pages").getAll();tx.oncomplete=()=>resolve({head:r.result??null,pages:pages.result});tx.onerror=()=>reject(tx.error);});}finally{db.close();}});
}
// Only tests that exercise evidence opt into a synthetic fixture. Real workspaces are empty.
async function seedEvidence(page:Page){
 const state=emptyWorkspace();state.messages=examples.map(m=>({...m,source:"excerpt"}));
 state.selectedChats=[{id:"work",label:"Product workshop",kind:"group",category:"Work"},{id:"study",label:"Study group",kind:"group",category:"Study"},{id:"volunteer",label:"Volunteer planning",kind:"group",category:"Community"}];
 state.messages=state.messages.map(m=>({...m,chatId:state.selectedChats.find(c=>c.label===m.conversation)!.id}));
 await page.addInitScript(raw=>{if(localStorage.getItem("bubbli.workspace.v1.device")===null)localStorage.setItem("bubbli.workspace.v1.device",raw);},JSON.stringify(state));
}

test("workspace navigation, viewport and layout",async({page},info)=>{
 const errors:string[]=[];
 page.on("pageerror",error=>errors.push(error.message));
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Stay in the loop",exact:true})).toBeVisible();
 const nav=page.getByRole("navigation",{name:info.project.name.startsWith("phone")?"Mobile navigation":"Main navigation"});
 await expect(nav.getByRole("link")).toHaveCount(4);
 await page.screenshot({path:info.outputPath("today.png"),fullPage:true});
 for(const destination of ["Chats","Assistant","Connections","Overview"]){
  await nav.getByRole("link",{name:destination,exact:true}).click();
  if(destination==="Assistant")await expect(page.getByRole("textbox",{name:"Message assistant"})).toBeVisible();
  else await expect(page.getByRole("heading",{name:destination==="Overview"?"Stay in the loop":destination,exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  if(destination==="Chats"){
   await page.getByRole("link",{name:"Topics",exact:true}).click();
   await expect(page.getByText("Create a topic to organize your conversations.",{exact:true})).toBeVisible();
   await page.screenshot({path:info.outputPath("topics.png"),fullPage:true});
  }
  await page.screenshot({path:info.outputPath(destination.toLowerCase()+".png"),fullPage:true});
  if(destination==="Assistant"&&info.project.name.startsWith("phone"))await page.getByRole("link",{name:"Exit assistant"}).click();
 }
 await page.getByRole("link",{name:"Settings",exact:true}).filter({visible:true}).click();
 await expect(page.getByRole("heading",{name:"Settings",exact:true})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Privacy and data"})).toBeVisible();
 await page.screenshot({path:info.outputPath("settings.png"),fullPage:true});
 expect(errors).toEqual([]);
});

test("consent, removal and persistence",async({page})=>{
 await page.goto("/conversations");
 async function add(){await page.getByRole("button",{name:"Chat options",exact:true}).click();await page.getByRole("button",{name:"Add messages manually",exact:true}).click();}
 await add();
 const save=page.getByRole("button",{name:"Save messages",exact:true});
 await expect(save).toBeDisabled();
 await page.getByPlaceholder("Paste messages here").fill("synthetic lavender test message");
 await expect(save).toBeDisabled();
 await page.getByRole("checkbox").check();await save.click();
 await expect(page.getByRole("region",{name:"Chat messages"}).getByText("synthetic lavender test message",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Search messages",exact:true}).click();
 await page.getByPlaceholder("Search a topic or word").fill("lavender");
 await expect(page.getByText("1 matching messages")).toBeVisible();
 await page.goto("/settings");
 await page.getByRole("button",{name:"Clear saved chats and messages"}).click();
 await page.getByRole("button",{name:"Confirm clear"}).click();
 await expect(page.getByText("Local chats, messages, topics and assistant threads cleared.")).toBeVisible();
 await page.goto("/conversations");await expect(page.getByText("No conversations yet",{exact:true})).toBeVisible();
 await add();await page.getByPlaceholder("Paste messages here").fill("temporary synthetic test");
 await page.getByRole("checkbox").check();await page.getByRole("button",{name:"Cancel",exact:true}).click();
 await add();await expect(page.getByPlaceholder("Paste messages here")).toHaveValue("");await expect(page.getByRole("checkbox")).not.toBeChecked();
 await page.getByPlaceholder("Paste messages here").fill("temporary synthetic test");await page.getByRole("checkbox").check();await save.click();
 await expect(page.getByRole("region",{name:"Chat messages"}).getByText("temporary synthetic test",{exact:true})).toBeVisible();
 await page.reload();await page.getByRole("button",{name:"Open conversation Saved messages"}).click();
 await expect(page.getByRole("region",{name:"Chat messages"}).getByText("temporary synthetic test",{exact:true})).toBeVisible();
});

test("universal agent setup retrieves samples without manual transfer",async({page})=>{
 await page.goto("/connections");
 await page.getByRole("button",{name:"Connect ChatGPT"}).click();
 await expect(page.getByLabel("MCP server URL")).toHaveValue(/\/api\/mcp-demo$/);
 await expect(page.getByRole("link",{name:"Open ChatGPT"})).toBeVisible();
 await page.getByRole("button",{name:"Test automatic retrieval"}).click();
 await expect(page.getByText(/Server check passed/)).toBeVisible({timeout:20000});
 await page.getByRole("button",{name:"Close setup"}).click();
 await page.getByRole("button",{name:"Set up Claude",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Set up Claude"})).toBeVisible();
 await expect(page.getByRole("link",{name:"Open Claude"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Copy context package"})).toHaveCount(0);
});

test("assistant chat threads, names and local evidence",async({page})=>{
 await seedEvidence(page);
 await page.goto("/assistant");
 await page.getByRole("button",{name:"Name assistant"}).click();
 await page.getByLabel("Assistant name").fill("Nova");
 await page.getByRole("button",{name:"Save name"}).click();
 await page.getByRole("textbox",{name:"Message assistant"}).fill("Show conversation Study group");
 await page.getByRole("button",{name:"Send message",exact:true}).click();
 await page.getByText("Sources (2)",{exact:true}).click();
 await expect(page.getByText("Could you review the probability worksheet before Friday?",{exact:true})).toBeVisible();
 await page.getByRole("textbox",{name:"Message assistant"}).fill("Create a response");
 await page.getByRole("button",{name:"Send message",exact:true}).click();
 await expect(page.getByLabel("Review response")).toBeVisible();
 await page.getByRole("button",{name:"New chat",exact:true}).filter({visible:true}).click();
 await expect(page.getByText("What would you like to know?",{exact:true})).toBeVisible();
});

test("backup is the only WhatsApp import method",async({page})=>{
 await page.goto("/conversations");
 await expect(page.getByRole("link",{name:"Add chats",exact:true})).toHaveAttribute("href",/^intent:\/\/backup-import\//);
 await expect(page.locator('input[type="file"]')).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Other import options"})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Import reviewed Android chat"})).toHaveCount(0);
});
test("legacy companion is directed to update rather than export",async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,"userAgent",{configurable:true,get:()=> "BubbliCompanion/0.1.14"}));
 await page.goto("/conversations");
 await expect(page.getByRole("link",{name:"Add chats",exact:true})).toHaveAttribute("href","/download");
});

test("assistant history opens and closes without losing the conversation",async({page},info)=>{
 await page.goto("/assistant");
 const toggle=page.locator('button[aria-label="Chat history"]');
 const composer=page.getByRole("textbox",{name:"Message assistant"});
 await composer.fill("Unsent local draft");
 await expect(toggle).toHaveAttribute("aria-expanded","false");
 await toggle.click();
 await expect(toggle).toHaveAttribute("aria-expanded","true");
 await expect(page.getByRole("heading",{name:"Your chats",exact:true})).toBeVisible();
 if(info.project.name.startsWith("phone")){
  await expect(page.getByRole("dialog",{name:"Your chats"})).toBeVisible();
  await page.keyboard.press("Escape");
 }else await page.getByRole("button",{name:"Close chat history"}).click();
 await expect(toggle).toHaveAttribute("aria-expanded","false");
 await expect(composer).toHaveValue("Unsent local draft");
 await toggle.click();
 await page.getByRole("button",{name:"New chat",exact:true}).click();
 await expect(composer).toHaveValue("");
 if(info.project.name.startsWith("phone"))await expect(toggle).toHaveAttribute("aria-expanded","false");
 else await expect(page.getByRole("heading",{name:"Your chats",exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test("approved Overview hero and functional quick actions",async({page})=>{
 await seedEvidence(page);
 await page.goto("/");
 const art=page.locator('[data-bubbli-art="approved-laptop-girl"]');
 await expect(art).toBeVisible();
 await expect(art).toHaveAttribute("src","/bubbli-hero-girl-vector.svg");
 const vector=await page.request.get("/bubbli-hero-girl-vector.svg");
 expect(vector.ok()).toBe(true);
 const svg=await vector.text();
 expect(svg).toContain("<path");
 expect(svg).not.toContain("data:image/");
 await expect.poll(()=>art.evaluate((node)=>(node as HTMLImageElement).complete&&(node as HTMLImageElement).naturalWidth>0)).toBe(true);
 const quick=page.getByRole("navigation",{name:"Quick actions"});
 await expect(quick.getByRole("link")).toHaveCount(3);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await quick.getByRole("link",{name:"Get summaries"}).click();
 await expect(page.getByRole("textbox",{name:"Message assistant"})).toHaveValue("Give me a recap of my shared conversations.");
 await page.getByRole("button",{name:"Send message",exact:true}).click();
 await expect(page.getByText(/Here are the latest messages in your imported conversations/)).toBeVisible();
});

test("Chats inbox categories and conversation selection",async({page},info)=>{
 await seedEvidence(page);await page.goto("/conversations");
 const inbox=page.getByRole("region",{name:"Chat inbox"});
 await expect(inbox.getByRole("button",{name:"Open conversation Product workshop"})).toBeVisible();
 await expect(page.getByRole("region",{name:"Chat summary"})).toHaveCount(0);
 await expect(page.getByRole("region",{name:"Manage chat"})).toHaveCount(0);
 await expect(page.getByText("Backup requirements",{exact:true})).toHaveCount(0);
 await page.screenshot({path:info.outputPath("simplified-inbox.png"),fullPage:true});
 await inbox.getByRole("button",{name:"Filter chats"}).click();await inbox.getByLabel("Filter by category").selectOption("Work");
 await expect(inbox.getByRole("button",{name:"Open conversation Study group"})).toHaveCount(0);
 await inbox.getByRole("button",{name:"Open conversation Product workshop"}).click();
 await expect(page.getByRole("heading",{name:"Product workshop",exact:true})).toBeVisible();
 await expect(inbox).toHaveCount(0);
 await expect(page.getByRole("region",{name:"Chat messages"})).toBeVisible();
 await expect(page.getByRole("region",{name:"Chat summary"})).toHaveCount(0);
 await page.getByRole("button",{name:"Chat summary",exact:true}).click();
 await expect(page.getByRole("region",{name:"Chat summary"})).toBeVisible();
 await page.getByRole("button",{name:"Chat summary",exact:true}).click();
 await page.getByRole("button",{name:"Manage chat"}).click();
 await expect(page.getByRole("button",{name:"Rename",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Close manage chat"}).click();
 await page.screenshot({path:info.outputPath("simplified-conversation.png"),fullPage:true});
 await page.getByRole("button",{name:"Back to chats"}).click();
 await inbox.getByRole("button",{name:"Filter chats"}).click();await inbox.getByLabel("Filter by category").selectOption("Study");
 await expect(inbox.getByRole("button",{name:"Open conversation Study group"})).toBeVisible();
 await inbox.getByRole("textbox",{name:"Search conversations"}).fill("missing synthetic word");
 await expect(inbox.getByText("No conversations match")).toBeVisible();
 await inbox.getByRole("button",{name:"Show all conversations"}).click();
 await expect(inbox.getByRole("button",{name:"Open conversation Product workshop"})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test("Assistant reference layout, searchable history and source cards",async({page})=>{
 await seedEvidence(page);
 await page.goto("/assistant");
 await page.getByRole("button",{name:"Get a recap",exact:true}).click();
 await expect(page.getByRole("textbox",{name:"Message assistant"})).toHaveValue("Give me a recap of my shared conversations.");
 await page.getByRole("button",{name:"Send message",exact:true}).click();
 await expect(page.getByText(/Here are the latest messages in your imported conversations/)).toBeVisible();
 await page.getByText(/Sources \(/).click();
 await expect(page.locator(".bubbli-source-card").first()).toBeVisible();
 await page.getByRole("button",{name:"Chat history",exact:true}).click();
 await page.getByRole("textbox",{name:"Search chat history"}).fill("not-a-real-chat");
 await expect(page.getByText("No matching chats.",{exact:true})).toBeVisible();
 await page.getByRole("textbox",{name:"Search chat history"}).fill("recap");
 await expect(page.getByRole("button",{name:/Give me a recap/}).first()).toBeVisible();
 await page.getByRole("button",{name:"Close chat history",exact:true}).click();
 await expect(page.getByRole("textbox",{name:"Message assistant"})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test("Connections reference layout and honest provider state",async({page})=>{
 await page.goto("/connections");
 const providers=page.getByRole("region",{name:"AI providers"});
 await expect(providers.getByRole("article")).toHaveCount(4);
 await expect(providers.getByText("Not connected",{exact:true})).toHaveCount(4);
 await page.getByRole("button",{name:/Need help choosing/}).click();
 await expect(page.getByRole("heading",{name:"Choose an agent you already use"})).toBeVisible();
 await page.getByRole("button",{name:/Need help choosing/}).click();
 await page.getByRole("button",{name:"Set up Other Agents",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Set up Other Agents"})).toBeVisible();
 await expect(page.getByLabel("MCP server URL")).toHaveValue(/\/api\/mcp-demo$/);
 await expect(page.getByText("Sample access only.",{exact:false})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test("Settings appearance and assistant personalization",async({page})=>{
 await page.goto("/settings");
 const theme=page.getByRole("group",{name:"Choose appearance"});
 await theme.getByRole("button",{name:"Dark",exact:true}).click();
 await expect(page.locator("html")).toHaveClass(/dark/);
 await expect(page.getByRole("link",{name:"Open Android companion"})).toHaveAttribute("href",/theme=dark/);
 await theme.getByRole("button",{name:"Light",exact:true}).click();
 await expect(page.locator("html")).toHaveClass(/light/);
 await expect(page.getByRole("link",{name:"Open Android companion"})).toHaveAttribute("href",/theme=light/);
 await page.getByRole("button",{name:"Edit assistant name"}).click();
 await page.getByLabel("Assistant name",{exact:true}).fill("Nova");
 await page.getByRole("button",{name:"Save name",exact:true}).click();
 await expect(page.getByText("Assistant name saved on this device.")).toBeVisible();
 await expect(page.getByRole("button",{name:"Clear saved chats and messages"})).toBeDisabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test("Download information has honest release state and responsive design",async({page})=>{
 await page.goto("/download");
 await expect(page.getByRole("heading",{name:"Download Bubbli",exact:true})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Bubbli for Android",exact:true})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Getting started",exact:false})).toBeVisible();
 await expect(page.getByRole("heading",{name:"A little note on safety",exact:true})).toBeVisible();
 const card=page.getByRole("region",{name:"Android developer preview"});
 await expect(card.getByText("Developer preview",{exact:true})).toBeVisible();
 await expect(card.getByRole("link",{name:"Download Bubbli APK",exact:true})).toHaveAttribute("href","/api/android-device-test");
 await expect(card.getByRole("link",{name:/Download.*APK/i})).toHaveCount(1);
 await expect(card.getByText(/export-only|Download not available yet/i)).toHaveCount(0);
 await expect(page.getByRole("link",{name:"Back to Chats",exact:true})).toHaveAttribute("href","/conversations");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test("mobile Assistant occupies the viewport and has a clear exit",async({page},info)=>{
 test.skip(!info.project.name.startsWith("phone"));
 await seedEvidence(page);
 await page.goto("/assistant");
 await expect(page.getByRole("navigation",{name:"Mobile navigation"})).toBeHidden();
 await expect(page.getByRole("link",{name:"Exit assistant"})).toBeVisible();
 const shell=page.locator(".bubbli-assistant-shell");
 const size=await shell.boundingBox();
 const viewport=page.viewportSize()!;
 expect(size).not.toBeNull();
 expect(size!.width).toBeGreaterThanOrEqual(viewport.width-2);
 expect(size!.height).toBeGreaterThanOrEqual(viewport.height-2);
 await expect(page.getByRole("textbox",{name:"Message assistant"})).toBeVisible();
 await expect(page.getByLabel("Conversation context",{exact:true})).toBeVisible();
 await expect(page.locator(".bubbli-assistant-header").getByLabel("Conversation context",{exact:true})).toBeVisible();
 const headerBox=await page.locator(".bubbli-assistant-header").boundingBox();
 const composerBox=await page.locator(".bubbli-assistant-composer").boundingBox();
 expect(headerBox!.height).toBeLessThanOrEqual(58);
 expect(composerBox!.height).toBeLessThanOrEqual(64);
 await expect(page.getByRole("button",{name:"Name assistant"})).toBeVisible();
 await expect(page.getByRole("textbox",{name:"Message assistant"})).toHaveAttribute("rows","1");
 await page.getByRole("textbox",{name:"Message assistant"}).fill("Show conversation Study group");
 await page.getByRole("button",{name:"Send message",exact:true}).click();
 await expect(page.locator('[data-role="assistant"]')).toBeVisible();
 await page.getByRole("link",{name:"Exit assistant"}).click();
 await expect(page.getByRole("heading",{name:"Stay in the loop",exact:true})).toBeVisible();
 await expect(page.getByRole("navigation",{name:"Mobile navigation"})).toBeVisible();
 expect((await page.locator(".bubbli-mobile-header").boundingBox())!.height).toBeLessThanOrEqual(50);
 expect((await page.locator(".bubbli-mobile-nav").boundingBox())!.height).toBeLessThanOrEqual(54);
});

test("legacy export payload is rejected",async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,"userAgent",{configurable:true,get:()=> "BubbliCompanion/0.1.16"}));
 await page.goto("/conversations");
 await page.waitForFunction(()=>typeof (window as unknown as {__bubbliDirectImport?:unknown}).__bubbliDirectImport==="function");
 const result=await page.evaluate(()=>(window as unknown as {__bubbliDirectImport:(raw:string)=>string}).__bubbliDirectImport(JSON.stringify({type:"bubbli-reviewed-chat",version:2,consent:true,transferId:"12345678-1234-4123-8123-123456789abc",kind:"group",label:"Legacy rejected",messages:[{sender:"Test",time:"2026-12-02T09:00:00",body:"Old export"}]})));
 expect(result).toBe("rejected");
 await expect(page.getByRole("button",{name:"Open conversation Legacy rejected"})).toHaveCount(0);
});
test("ordinary browser does not expose native import receiver",async({page})=>{
 await page.goto("/conversations");
 await expect(page.getByRole("heading",{name:"Chats",exact:true})).toBeVisible();
 expect(await page.evaluate(()=>typeof (window as unknown as {__bubbliDirectImport?:unknown}).__bubbliDirectImport)).toBe("undefined");
});

test("empty workspace, isolated tutorial and immediate persistent greeting context",async({page})=>{
 await page.goto("/conversations");
 await expect(page.getByRole("region",{name:"Chat inbox"}).getByText("No conversations yet",{exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Open conversation Volunteer planning"})).toHaveCount(0);
 await page.getByRole("link",{name:"try the separate tutorial"}).click();
 await expect(page.getByRole("heading",{name:"Learn Bubbli"})).toBeVisible();
 await page.getByLabel("Example conversation").selectOption("Volunteer planning");
 await expect(page.getByText("Saturday morning works for the cleanup. We still need to agree on the meeting place.",{exact:true})).toBeVisible();
 await page.getByRole("link",{name:"Back to your chats"}).click();
 await expect(page.getByRole("region",{name:"Chat inbox"}).getByText("No conversations yet",{exact:true})).toBeVisible();
 await page.addInitScript(()=>Object.defineProperty(navigator,"userAgent",{configurable:true,get:()=> "BubbliCompanion/0.1.16"}));
 await page.goto("/conversations");
 await page.waitForFunction(()=>typeof (window as unknown as {__bubbliDirectImport?:unknown}).__bubbliDirectImport==="function");
 expect(await deliverBackup(page,JSON.stringify({type:"bubbli-reviewed-backup",consent:true,batch:{version:1,chats:[{id:"a".repeat(64),label:"Test friend",kind:"individual",rows:[{id:"b".repeat(64),sender:"Friend",timestamp:1700000000000,body:"Hey"}]}]}}))).toBe("imported");
 await page.getByRole("button",{name:"Open conversation Test friend"}).click();
 await page.getByRole("button",{name:"Chat summary",exact:true}).click();
 await expect(page.getByText("Greetings",{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByRole("button",{name:"Open conversation Volunteer planning"})).toHaveCount(0);
 await page.getByRole("button",{name:"Open conversation Test friend"}).click();
 await page.getByRole("button",{name:"Chat summary",exact:true}).click();
 await expect(page.getByText("Greetings",{exact:true})).toBeVisible();
});

test("approved backup batches persist once, reject missing consent and preserve other chats",async({page})=>{
 await seedEvidence(page);
 await page.addInitScript(()=>Object.defineProperty(navigator,"userAgent",{configurable:true,get:()=> "BubbliCompanion/0.1.16"}));
 await page.goto("/conversations");
 await page.waitForFunction(()=>typeof (window as unknown as {__bubbliDirectImport?:unknown}).__bubbliDirectImport==="function");
 const batch={version:1,chats:[{id:"a".repeat(64),kind:"group",label:"Backup study group",rows:[{id:"b".repeat(64),sender:"You",timestamp:1700000000000,body:"Fictional backup message"}]},{id:"c".repeat(64),kind:"individual",label:"Backup friend",rows:[{id:"d".repeat(64),sender:"Sender",timestamp:1700000001000,body:"Fictional second chat"}]}]};
 const deliver=(consent:boolean)=>deliverBackup(page,JSON.stringify({type:"bubbli-reviewed-backup",consent,batch}));
 expect(await deliver(false)).toBe("rejected");
 await expect(page.getByRole("button",{name:"Open conversation Backup study group"})).toHaveCount(0);
 expect(await deliver(true)).toBe("imported");
 await expect(page.getByRole("button",{name:"Open conversation Backup study group"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Open conversation Backup friend"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Open conversation Product workshop"})).toBeVisible();
 expect(await deliver(true)).toBe("imported");
 await page.reload();
 await expect(page.getByRole("button",{name:"Open conversation Backup study group"})).toHaveCount(1);
 await page.waitForFunction(()=>typeof (window as unknown as {__bubbliDirectImport?:unknown}).__bubbliDirectImport==="function");
 expect(await deliver(true)).toBe("imported");
 await page.getByRole("button",{name:"Open conversation Backup study group"}).click();
 await page.getByRole("button",{name:"Search messages",exact:true}).click();
 await expect(page.getByText("1 matching messages",{exact:true})).toBeVisible();
 await expect(page.getByText("Fictional backup message",{exact:true}).first()).toBeVisible();
});

test("failed backup workspace write leaves prior saved conversations intact",async({page})=>{
 await seedEvidence(page);
 await page.addInitScript(()=>Object.defineProperty(navigator,"userAgent",{configurable:true,get:()=> "BubbliCompanion/0.1.16"}));
 await page.goto("/conversations");
 await page.waitForFunction(()=>typeof (window as unknown as {__bubbliDirectImport?:unknown}).__bubbliDirectImport==="function");
 const before=await readStored(page);
 await page.evaluate(()=>{const original=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args:Parameters<IDBObjectStore["put"]>){if(this.name==="workspaces") {this.transaction.abort();return original.apply(this,args);}return original.apply(this,args);};});
 const status=await deliverBackup(page,JSON.stringify({type:"bubbli-reviewed-backup",consent:true,batch:{version:1,chats:[{id:"a".repeat(64),label:"Rejected batch",kind:"group",rows:[{id:"b".repeat(64),sender:"You",timestamp:1700000000000,body:"Not stored"}]}]}}));
 expect(status).toBe("rejected");
 expect(await readStored(page)).toEqual(before);
 await expect(page.getByRole("button",{name:"Open conversation Product workshop"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Open conversation Rejected batch"})).toHaveCount(0);
});


test("backup refresh rejects unapproved chats and is idempotent",async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,"userAgent",{configurable:true,get:()=> "BubbliCompanion/0.1.16"}));
 await page.goto("/conversations");
 await page.waitForFunction(()=>typeof (window as unknown as {__bubbliDirectImport?:unknown}).__bubbliDirectImport==="function");
 const chat={id:"a".repeat(64),kind:"group",label:"Refresh study group",rows:[{id:"b".repeat(64),sender:"You",timestamp:1700000000000,body:"Initial fictional message"}]};
 const send=(chats:unknown[],refreshOnly:boolean)=>deliverBackup(page,JSON.stringify({type:"bubbli-reviewed-backup",consent:true,refreshOnly,batch:{version:1,chats}}));
 expect(await send([chat],true)).toBe("rejected");
 expect(await send([chat],false)).toBe("imported");
 const updated={...chat,rows:[...chat.rows,{...chat.rows[0],id:"c".repeat(64),timestamp:1700000001000,body:"New fictional message"}]};
 expect(await send([updated],true)).toBe("imported");
 expect(await send([updated],true)).toBe("imported");
 expect(await send([updated,{...chat,id:"d".repeat(64),label:"Not approved"}],true)).toBe("rejected");
 await expect(page.getByRole("button",{name:"Open conversation Not approved"})).toHaveCount(0);
 await page.getByRole("button",{name:"Open conversation Refresh study group"}).click();
 await page.getByRole("button",{name:"Search messages",exact:true}).click();
 await expect(page.getByText("2 matching messages",{exact:true})).toBeVisible();
 await expect(page.getByText("New fictional message",{exact:true}).first()).toBeVisible();
});


test("native refresh scope exposes only currently imported opaque backup IDs",async({page})=>{
 await seedEvidence(page);
 await page.addInitScript(()=>Object.defineProperty(navigator,"userAgent",{configurable:true,get:()=> "BubbliCompanion/0.1.16"}));
 await page.goto("/conversations");
 await page.waitForFunction(()=>typeof (window as unknown as {__bubbliBackupRefreshScope?:unknown}).__bubbliBackupRefreshScope==="function");
 const scope=()=>page.evaluate(()=>(window as unknown as {__bubbliBackupRefreshScope:()=>string[]}).__bubbliBackupRefreshScope());
 expect(await scope()).toEqual([]);
 const id="a".repeat(64),batch={version:1,chats:[{id,kind:"group",label:"Scoped refresh test",rows:[{id:"b".repeat(64),sender:"You",timestamp:1700000000000,body:"Fictional scope test"}]}]};
 const status=await deliverBackup(page,JSON.stringify({type:"bubbli-reviewed-backup",consent:true,batch}));
 expect(status).toBe("imported");
 await expect.poll(scope).toEqual([id]);
 await page.reload();
 await page.waitForFunction(()=>typeof (window as unknown as {__bubbliBackupRefreshScope?:unknown}).__bubbliBackupRefreshScope==="function");
 expect(await scope()).toEqual([id]);
});

test("approved backup text powers local search, topics and assistant; deletion removes scope",async({page})=>{
 const requests:string[]=[];
 page.on("request",r=>{if(/\/api\/(agent-demo|mcp-demo)/.test(r.url()))requests.push(r.url());});
 await page.addInitScript(()=>Object.defineProperty(navigator,"userAgent",{configurable:true,get:()=> "BubbliCompanion/0.1.16"}));
 await page.goto("/conversations");
 await page.waitForFunction(()=>typeof (window as unknown as {__bubbliDirectImport?:unknown}).__bubbliDirectImport==="function");
 const id="a".repeat(64),body="We agreed on a fictional lavender venue.";
 const batch={version:1,chats:[{id,kind:"group",label:"Backup planning",rows:[{id:"b".repeat(64),sender:"You",timestamp:1700000000000,body}]}]};
 const status=await deliverBackup(page,JSON.stringify({type:"bubbli-reviewed-backup",consent:true,batch}));
 expect(status).toBe("imported");
 await page.getByRole("button",{name:"Open conversation Backup planning"}).click();
 await page.getByRole("button",{name:"Search messages",exact:true}).click();
 await page.getByPlaceholder("Search a topic or word").fill("lavender");
 await expect(page.getByText("1 matching messages",{exact:true})).toBeVisible();
 await page.goto("/topics");
 await page.getByRole("button",{name:"Add topic"}).click();
 await page.getByPlaceholder("Workshop planning").fill("Lavender plans");
 await page.getByPlaceholder("venue").fill("lavender");
 await page.getByRole("button",{name:"Create topic"}).click();
 await expect(page.getByRole("region",{name:"Lavender plans"}).getByText(body,{exact:true})).toBeVisible();
 await page.goto("/assistant");
 await page.getByRole("textbox",{name:"Message assistant"}).fill("Show conversation Backup planning");
 await page.getByRole("button",{name:"Send message",exact:true}).click();
 await page.getByText("Sources (1)",{exact:true}).click();
 await expect(page.getByText(body,{exact:true}).first()).toBeVisible();
 await page.goto("/conversations");
 await page.getByRole("button",{name:"Open conversation Backup planning"}).click();
 await page.getByRole("button",{name:"Manage chat"}).click();
 await page.getByRole("button",{name:"Remove",exact:true}).click();
 await page.getByRole("button",{name:"Confirm remove"}).click();
 await expect(page.getByRole("button",{name:"Open conversation Backup planning"})).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>(window as unknown as {__bubbliBackupRefreshScope:()=>string[]}).__bubbliBackupRefreshScope())).toEqual([]);
 await page.goto("/topics");
 await expect(page.getByText("No matching messages yet.",{exact:true})).toBeVisible();
 expect(requests).toEqual([]);
});


test("native companion preserves compact approved chrome and does not double-pad safe areas",async({page},info)=>{
 test.skip(!info.project.name.startsWith("phone"));
 await page.addInitScript(()=>Object.defineProperty(navigator,"userAgent",{configurable:true,get:()=> "BubbliCompanion/0.1.23"}));
 await page.goto("/conversations");
 const canvas=page.locator(".bubbli-canvas");
 await expect(canvas).toHaveAttribute("data-native-companion","true");
 const nav=page.locator(".bubbli-mobile-nav");
 await expect(nav).toBeVisible();
 expect((await nav.boundingBox())!.height).toBeLessThanOrEqual(46);
 expect((await page.locator(".bubbli-mobile-header").boundingBox())!.height).toBeLessThanOrEqual(50);
 expect(await nav.evaluate(n=>getComputedStyle(n).paddingBottom)).toBe("0px");
 await nav.getByRole("link",{name:"Assistant",exact:true}).click();
 await expect(nav).toBeHidden();
 await expect(page.getByRole("textbox",{name:"Message assistant"})).toBeVisible();
 const header=page.locator(".bubbli-assistant-header"),composer=page.locator(".bubbli-assistant-composer");
 expect((await header.boundingBox())!.height).toBeLessThanOrEqual(50);
 expect((await composer.boundingBox())!.height).toBeLessThanOrEqual(54);
 expect(await composer.evaluate(n=>getComputedStyle(n).paddingBottom)).toBe("3px");
 await page.screenshot({path:info.outputPath("native-compact-assistant.png"),fullPage:true});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});


test("mobile-style inbox search and dark chat surfaces",async({page},info)=>{
 await seedEvidence(page);await page.goto("/conversations");
 const inbox=page.getByRole("region",{name:"Chat inbox"});
 const input=inbox.getByRole("textbox",{name:"Search conversations"});
 await input.fill("Product workshop");
 await expect(inbox.getByRole("button",{name:"Open conversation Study group"})).toHaveCount(0);
 await inbox.getByRole("button",{name:"Clear chat search"}).click();
 await expect(input).toHaveValue("");
 await expect(inbox.getByRole("button",{name:"Open conversation Study group"})).toBeVisible();
 await page.goto("/settings");
 await page.getByRole("button",{name:"Dark",exact:true}).click();
 await page.goto("/conversations");
 await expect(page.locator("html")).toHaveClass(/dark/);
 await expect(inbox.getByRole("button",{name:"Open conversation Product workshop"}).locator("time")).toBeVisible();
 await inbox.getByRole("button",{name:"Open conversation Product workshop"}).click();
 await expect(page.locator(".bubbli-chat-detail-header")).toBeVisible();
 if((page.viewportSize()?.width??1280)<768)await expect(page.locator(".bubbli-mobile-header")).toBeHidden();
 await page.getByRole("button",{name:"Search messages"}).click();
 await page.getByRole("textbox",{name:"Search messages"}).fill("missing fictional text");
 await page.getByRole("button",{name:"Clear message search"}).click();
 await expect(page.getByRole("textbox",{name:"Search messages"})).toHaveValue("");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath("dark-conversation-refinement.png"),fullPage:true});
 await page.getByRole("button",{name:"Back to chats"}).click();
 await expect(inbox).toBeVisible();
});

test("chat action sheet supports contextual opening and platform back",async({page},info)=>{
 await seedEvidence(page);await page.goto("/conversations");
 const row=page.getByRole("button",{name:"Open conversation Product workshop"});
 await row.dispatchEvent("contextmenu");
 const sheet=page.getByRole("dialog",{name:"Manage chat"});
 await expect(sheet).toBeVisible();
 await expect(sheet.getByRole("button",{name:"Rename",exact:true})).toBeVisible();
 const handled=()=>page.evaluate(()=>!window.dispatchEvent(new Event("bubbli:back",{cancelable:true})));
 expect(await handled()).toBe(true);
 await expect(sheet).toHaveCount(0);
 await page.getByRole("button",{name:"Search messages"}).click();
 expect(await handled()).toBe(true);
 await expect(page.getByRole("textbox",{name:"Search messages"})).toHaveCount(0);
 expect(await handled()).toBe(true);
 await expect(row).toBeVisible();
 await page.getByRole("button",{name:"Chat options",exact:true}).click();
 await expect(page.getByRole("dialog",{name:"Chat options"})).toBeVisible();
 await page.screenshot({path:info.outputPath("chat-action-sheet.png")});
 await page.keyboard.press("Escape");
 await expect(page.getByRole("dialog",{name:"Chat options"})).toHaveCount(0);
});

test("assistant platform back closes history before leaving conversation",async({page},info)=>{
 test.skip(!info.project.name.startsWith("phone"));
 await page.goto("/assistant");
 await page.getByRole("button",{name:"Chat history"}).click();
 await expect(page.getByRole("dialog",{name:"Your chats"})).toBeVisible();
 const back=()=>page.evaluate(()=>!window.dispatchEvent(new Event("bubbli:back",{cancelable:true})));
 expect(await back()).toBe(true);
 await expect(page.getByRole("dialog",{name:"Your chats"})).toBeHidden();
 await expect(page.getByRole("textbox",{name:"Message assistant"})).toBeVisible();
 expect(await back()).toBe(true);
 await expect(page).toHaveURL(/\/$/);
});
