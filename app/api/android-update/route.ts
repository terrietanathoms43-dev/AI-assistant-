import {getAndroidUpdate} from "@/lib/android-release";
export const dynamic="force-dynamic";
export async function GET(){
 const latest=await getAndroidUpdate();
 const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
 if(!latest?.update)return Response.json({available:false},{status:503,headers});
 return Response.json({available:true,packageName:"com.contextbridge.companion",...latest.update,url:latest.url,bytes:latest.bytes},{headers});
}
