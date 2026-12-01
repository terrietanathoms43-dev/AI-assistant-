import {defineConfig} from "@playwright/test";
export default defineConfig({
 testDir:"./tests/walkthrough",
 fullyParallel:true,
 timeout:30000,
 reporter:[["list"],["html",{open:"never"}]],
 use:{baseURL:"http://localhost:3021",browserName:"chromium",trace:"retain-on-failure",screenshot:"only-on-failure"},
 webServer:{command:"npm run start",url:"http://localhost:3021",reuseExistingServer:!process.env.CI,timeout:60000},
 projects:[
  {name:"desktop-light",use:{viewport:{width:1280,height:900},colorScheme:"light"}},
  {name:"desktop-dark",use:{viewport:{width:1280,height:900},colorScheme:"dark"}},
  {name:"phone-light",use:{viewport:{width:390,height:844},colorScheme:"light",isMobile:true,hasTouch:true}},
  {name:"phone-dark",use:{viewport:{width:390,height:844},colorScheme:"dark",isMobile:true,hasTouch:true}}
 ]
});
