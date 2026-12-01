import {test,expect} from "@playwright/test";

test("workspace navigation, viewport and layout",async({page},info)=>{
 const errors:string[]=[];
 page.on("pageerror",error=>errors.push(error.message));
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Today",exact:true})).toBeVisible();
 const nav=page.getByRole("navigation",{name:info.project.name.startsWith("phone")?"Mobile navigation":"Main navigation"});
 await expect(nav.getByRole("link")).toHaveCount(4);
 await page.screenshot({path:info.outputPath("today.png"),fullPage:true});
 for(const destination of ["Chats","Tasks","Assistant","Today"]){
  await nav.getByRole("link",{name:destination,exact:true}).click();
  await expect(page.getByRole("heading",{name:destination,exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  if(destination==="Chats"){
   await page.getByRole("link",{name:"Topics",exact:true}).click();
   await expect(page.getByRole("heading",{name:"Workshop planning"})).toBeVisible();
   await page.screenshot({path:info.outputPath("topics.png"),fullPage:true});
  }
  await page.screenshot({path:info.outputPath(destination.toLowerCase()+".png"),fullPage:true});
 }
 await page.getByRole("link",{name:"Settings",exact:true}).filter({visible:true}).click();
 await expect(page.getByRole("heading",{name:"Settings",exact:true})).toBeVisible();
 await expect(page.getByText("Not connected",{exact:true})).toHaveCount(4);
 await page.screenshot({path:info.outputPath("settings.png"),fullPage:true});
 expect(errors).toEqual([]);
});

test("consent, removal and session reset",async({page})=>{
 await page.goto("/conversations");
 await page.getByRole("button",{name:"Add excerpt"}).click();
 const save=page.getByRole("button",{name:"Save excerpt"});
 await expect(save).toBeDisabled();
 await page.getByPlaceholder("Paste a short, redacted excerpt").fill("synthetic lavender test excerpt");
 await expect(save).toBeDisabled();
 await page.getByRole("checkbox").check();
 await save.click();
 await expect(page.getByText("synthetic lavender test excerpt",{exact:true})).toBeVisible();
 await page.getByPlaceholder("Search a topic or word").fill("lavender");
 await expect(page.getByText("1 matching messages")).toBeVisible();
 await page.getByRole("button",{name:"Remove local excerpts"}).click();
 await expect(page.getByText("synthetic lavender test excerpt",{exact:true})).toHaveCount(0);
 await expect(page.getByPlaceholder("Search a topic or word")).toHaveValue("");
 await page.getByRole("button",{name:"Add excerpt"}).click();
 await page.getByPlaceholder("Paste a short, redacted excerpt").fill("temporary synthetic test");
 await page.getByRole("checkbox").check();
 await page.getByRole("button",{name:"Close form"}).click();
 await page.getByRole("button",{name:"Add excerpt"}).click();
 await expect(page.getByPlaceholder("Paste a short, redacted excerpt")).toHaveValue("");
 await expect(page.getByRole("checkbox")).not.toBeChecked();
 await page.getByPlaceholder("Paste a short, redacted excerpt").fill("temporary synthetic test");
 await page.getByRole("checkbox").check();
 await save.click();
 await page.reload();
 await expect(page.getByText("temporary synthetic test",{exact:true})).toHaveCount(0);
});

test("task review and recovery",async({page})=>{
 await page.goto("/commitments");
 const review=page.getByRole("region",{name:"Needs review"});
 await review.getByRole("button",{name:"Dismiss",exact:true}).click();
 await page.getByText("Task history (1)",{exact:true}).click();
 await page.getByRole("button",{name:"Restore",exact:true}).click();
 await expect(review.getByText("Review probability worksheet",{exact:true})).toBeVisible();
 await review.getByRole("button",{name:"Accept",exact:true}).click();
 const open=page.getByRole("region",{name:"Open",exact:true});
 const row=open.locator("article").filter({hasText:"Review probability worksheet"});
 await row.getByRole("button",{name:"Complete",exact:true}).click();
 await expect(row).toHaveCount(0);
 await page.getByRole("button",{name:"Undo",exact:true}).click();
 await expect(row).toBeVisible();
});

test("assistant search and editing remain local",async({page})=>{
 await page.goto("/assistant");
 await page.getByLabel("What are you looking for?").fill("probability");
 await page.getByRole("button",{name:"Find evidence"}).click();
 await expect(page.getByText("Could you review the probability worksheet before Friday?",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Use neutral template"}).click();
 await expect(page.getByLabel("Draft",{exact:true})).not.toHaveValue("");
 await page.getByLabel("Draft",{exact:true}).fill("");
 await expect(page.getByRole("button",{name:"Copy draft"})).toBeDisabled();
});
