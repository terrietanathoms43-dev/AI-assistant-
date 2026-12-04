import {createHash} from "node:crypto";
export const runtime="nodejs";
export const dynamic="force-dynamic";

// Pinned, verified release asset. No caller-supplied destination or credentials.
const source="https://github.com/terrietanathoms43-dev/AI-assistant-/releases/download/backup-device-test-47254826725-1/Bubbli-Device-Test.apk";
const sha256="d4c26d50b828d38e83fc7325cc3a55c047ec63550f284026116060c400a22428";
const bytes=131769;
const allowed=new Set(["github.com","release-assets.githubusercontent.com","objects.githubusercontent.com","github-releases.githubusercontent.com"]);
export async function GET(){
 try{
  let url=new URL(source);
  for(let i=0;i<5;i++){
   if(url.protocol!=="https:"||!allowed.has(url.hostname)||url.username||url.password||(url.port&&url.port!=="443"))throw Error("Unexpected asset origin");
   const res=await fetch(url,{redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(12000)});
   if([301,302,303,307,308].includes(res.status)){
    const location=res.headers.get("location");if(!location)throw Error("No asset location");
    await res.body?.cancel();url=new URL(location,url);continue;
   }
   if(!res.ok||!res.body)throw Error("APK unavailable");
   const reader=res.body.getReader();const chunks:Uint8Array[]=[];let count=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>bytes)throw Error("Invalid size");chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
   const body=Buffer.concat(chunks,count);
   if(count!==bytes||createHash("sha256").update(body).digest("hex")!==sha256)throw Error("APK integrity check failed");
   return new Response(new Uint8Array(body),{headers:{"Content-Type":"application/vnd.android.package-archive","Content-Disposition":'attachment; filename="Bubbli-Device-Test.apk"',"Content-Length":String(count),"Cache-Control":"public, max-age=3600","X-Content-Type-Options":"nosniff"}});
  }
 }catch{/* Do not serve unverified content. */}
 return new Response("Verified device-test APK is temporarily unavailable. Try again.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
}
