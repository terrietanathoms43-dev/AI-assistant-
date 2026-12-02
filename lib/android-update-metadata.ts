export type UpdateMetadata={versionCode:number;versionName:string;signerSha256:string;apkSha256:string};
export function parseUpdateMetadata(body:string,digest:string|null):UpdateMetadata|null{
 const marker=/^BUBBLI_ANDROID_UPDATE_V1 versionCode=([1-9]\d{0,9}) versionName=(\d+\.\d+\.\d+) signerSha256=([a-f0-9]{64}) apkSha256=([a-f0-9]{64})$/m;
 const found=marker.exec(body);
 if(!found||body.match(/BUBBLI_ANDROID_UPDATE_V1/g)?.length!==1)return null;
 const versionCode=Number(found[1]);
 if(!Number.isSafeInteger(versionCode)||versionCode>2100000000||found[2].length>32||(digest!==null&&digest!=="sha256:"+found[4]))return null;
 return {versionCode,versionName:found[2],signerSha256:found[3],apkSha256:found[4]};
}
