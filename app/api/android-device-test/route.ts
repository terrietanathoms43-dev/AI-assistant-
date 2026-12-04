import {createHash} from "node:crypto";
export const runtime="nodejs";
export const dynamic="force-dynamic";

// Only published folder-first test assets from this repository are accepted.
const repository="terrietanathoms43-dev/AI-assistant-";
type Release={tag_name?:string;draft?:boolean;prerelease?:boolean;assets?:{name?:string;state?:string;size?:number;digest?:string;browser_download_url?:string}[]};
async function latest(){
 const response=await fetch("https://api.github.com/repos/"+repository+"/releases?per_page=20",{headers:{Accept:"application/vnd.github+json"},cache:"no-store",signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error("Release list unavailable");
 const releases:Release[]=await response.json();
 for(const r of releases){
  if(r.draft||!r.prerelease||!r.tag_name||!/^backup-folder-test-\d+-\d+$/.test(r.tag_name))continue;
  const source="https://github.com/"+repository+"/releases/download/"+r.tag_name+"/Bubbli-Device-Test.apk";
  const asset=r.assets?.find(x=>x.name==="Bubbli-Device-Test.apk"&&x.state==="uploaded"&&x.browser_download_url===source);
  if(asset&&typeof asset.size==="number"&&asset.size>0&&asset.size<=10*1024*1024&&asset.digest&&/^sha256:[a-f0-9]{64}$/.test(asset.digest))return {source,bytes:asset.size,sha256:asset.digest.slice(7)};
 }
 throw Error("Folder-first test not published");
}
const allowed=new Set(["github.com","release-assets.githubusercontent.com","objects.githubusercontent.com","github-releases.githubusercontent.com"]);
export async function GET(){
 try{
  const {source,bytes,sha256}=await latest();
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
   return new Response(new Uint8Array(body),{headers:{"Content-Type":"application/vnd.android.package-archive","Content-Disposition":'attachment; filename="Bubbli-Folder-Test.apk"',"Content-Length":String(count),"Cache-Control":"public, max-age=60","X-Content-Type-Options":"nosniff"}});
  }
 }catch{/* Do not serve unverified content. */}
 return new Response("Verified device-test APK is temporarily unavailable. Try again.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
}
