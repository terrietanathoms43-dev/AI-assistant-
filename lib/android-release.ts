import "server-only";
import {parseUpdateMetadata,type UpdateMetadata} from "./android-update-metadata";
const repository="terrietanathoms43-dev/AI-assistant-";
const assetNames=["Bubbli-Android-preview.apk","contextbridge-android-preview.apk"];
type Asset={name?:string;state?:string;browser_download_url?:string;size?:number;digest?:string};
type Release={tag_name?:string;draft?:boolean;prerelease?:boolean;published_at?:string;body?:string;assets?:Asset[]};
type Preview={url:string;filename:string;tag:string;bytes:number;published:string;digest:string|null;update:UpdateMetadata|null};
async function previews():Promise<Preview[]>{
 try{
  const response=await fetch("https://api.github.com/repos/"+repository+"/releases?per_page=30",{headers:{Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},next:{revalidate:60},signal:AbortSignal.timeout(5000)});
  if(!response.ok)return [];
  const releases:unknown=await response.json();if(!Array.isArray(releases))return [];
  const result:Preview[]=[];
  for(const release of releases as Release[]){
   const tag=release.tag_name;
   if(!tag||!/^android-preview-\d+-\d+$/.test(tag)||release.draft||!release.prerelease||!Array.isArray(release.assets))continue;
   for(const assetName of assetNames){
    const expected="https://github.com/"+repository+"/releases/download/"+tag+"/"+assetName;
    const apk=release.assets.find(a=>a.name===assetName&&a.state==="uploaded"&&a.browser_download_url===expected&&typeof a.size==="number"&&a.size>0);
    if(!apk)continue;
    const digest=typeof apk.digest==="string"&&/^sha256:[a-f0-9]{64}$/.test(apk.digest)?apk.digest:null;
    const update=parseUpdateMetadata(release.body??"",digest);
    result.push({url:expected,filename:assetName,tag,bytes:apk.size!,published:release.published_at??"",digest,update});break;
   }
  }
  return result;
 }catch{return [];}
}
function highestVersion(items:Preview[]){return items.filter(p=>p.update!==null&&p.bytes<=100*1024*1024).sort((a,b)=>b.update!.versionCode-a.update!.versionCode)[0]??null;}
export async function getAndroidPreview(){const items=await previews();return highestVersion(items.filter(p=>p.update!==null&&p.update.versionCode>=17));}
export async function getAndroidUpdate(){return highestVersion(await previews());}
