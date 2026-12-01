import "server-only";
const repository="terrietanathoms43-dev/AI-assistant-";
const assetNames=["Bubbli-Android-preview.apk","contextbridge-android-preview.apk"];
type Asset={name?:string;state?:string;browser_download_url?:string;size?:number;digest?:string};
type Release={tag_name?:string;draft?:boolean;prerelease?:boolean;published_at?:string;assets?:Asset[]};
export async function getAndroidPreview(){
 try{
  const response=await fetch("https://api.github.com/repos/"+repository+"/releases?per_page=20",{headers:{Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},next:{revalidate:120},signal:AbortSignal.timeout(5000)});
  if(!response.ok)return null;
  const releases:unknown=await response.json();if(!Array.isArray(releases))return null;
  for(const release of releases as Release[]){
   const tag=release.tag_name;
   if(!tag||!/^android-preview-\d+-\d+$/.test(tag)||release.draft||!release.prerelease||!Array.isArray(release.assets))continue;
   for(const assetName of assetNames){
    const expected="https://github.com/"+repository+"/releases/download/"+tag+"/"+assetName;
    const apk=release.assets.find(a=>a.name===assetName&&a.state==="uploaded"&&a.browser_download_url===expected&&typeof a.size==="number"&&a.size>0);
    if(!apk)continue;
    return {url:expected,filename:assetName,tag,bytes:apk.size!,published:release.published_at??"",digest:typeof apk.digest==="string"&&/^sha256:[a-f0-9]{64}$/.test(apk.digest)?apk.digest:null};
   }
  }
  return null;
 }catch{return null;}
}
