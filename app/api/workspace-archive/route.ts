import {NextRequest,NextResponse} from "next/server";
import {optionalAccount} from "@/lib/auth/server";
export const dynamic="force-dynamic";
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function json(v:unknown,status=200){return NextResponse.json(v,{status,headers:{"Cache-Control":"private, no-store"}});}
async function account(r:NextRequest){const a=await optionalAccount();return a&&r.headers.get("x-bubbli-owner")===a.user.id?a:null;}
async function body(r:NextRequest){const reader=r.body?.getReader();if(!reader)throw Error();let n=0;const chunks:Uint8Array[]=[];try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>4_200_000){await reader.cancel();throw Error();}chunks.push(value);}}finally{reader.releaseLock();}return JSON.parse(Buffer.concat(chunks).toString("utf8"));}
export async function GET(r:NextRequest){
 const a=await account(r);if(!a)return json({error:"Sign in again."},401);const p=r.nextUrl.searchParams;
 const h=await a.client.from("account_backups").select("revision,updated_at,archive_objects").eq("owner_id",a.user.id).maybeSingle();if(h.error)return json({error:"Archive unavailable."},503);
 if(!p.has("revision"))return json({head:h.data?{revision:h.data.revision,updated_at:h.data.updated_at,archive:h.data.archive_objects!==null}:null});
 if(!h.data||h.data.revision!==p.get("revision")||!h.data.archive_objects)return json({error:"Archive revision changed."},409);
 if(!p.has("object")){const x=await a.client.from("account_backups").select("envelope").eq("owner_id",a.user.id).eq("revision",h.data.revision).maybeSingle();return x.error?json({error:"Archive unavailable."},503):x.data?json({manifest:x.data.envelope}):json({error:"Revision changed."},409);}
 const id=p.get("object");if(!uuid(id)||!h.data.archive_objects.includes(id))return json({error:"Object not in archive."},404);
 const x=await a.client.from("workspace_archive_objects").select("ciphertext").eq("owner_id",a.user.id).eq("object_id",id).maybeSingle();return x.error?json({error:"Archive unavailable."},503):x.data?json(x.data):json({error:"Archive changed."},409);
}
export async function POST(r:NextRequest){
 if(r.headers.get("origin")!==r.nextUrl.origin||!r.headers.get("content-type")?.startsWith("application/json"))return json({error:"Invalid origin."},403);const a=await account(r);if(!a)return json({error:"Sign in again."},401);
 let p;try{p=await body(r);}catch{return json({error:"Invalid request."},400);}
 if(p?.action==="object"&&uuid(p.id)&&typeof p.ciphertext==="string"&&p.ciphertext.length<=1_000_000&&/^[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/.test(p.ciphertext)){
 const x=await a.client.from("workspace_archive_objects").insert({owner_id:a.user.id,object_id:p.id,ciphertext:p.ciphertext});return x.error?json({error:"Object upload failed."},503):json({ok:true});}
 if(p?.action==="commit"&&uuid(p.revision)&&(p.expected===null||uuid(p.expected))&&typeof p.manifest==="string"&&p.manifest.length>=100&&p.manifest.length<=4_000_000&&Array.isArray(p.objects)&&p.objects.length>0&&p.objects.every(uuid)){
 const x=await a.client.rpc("commit_workspace_archive",{p_revision:p.revision,p_expected:p.expected,p_manifest:p.manifest,p_objects:p.objects});
 if(x.error)return json({error:"Archive commit failed."},503);if(!x.data)return json({error:"Cloud revision changed."},409);
 const h=await a.client.from("account_backups").select("revision,updated_at").eq("owner_id",a.user.id).eq("revision",p.revision).maybeSingle();
 return h.error?json({error:"Confirmation unavailable."},503):h.data?json({head:{...h.data,archive:true}}):json({error:"Revision changed."},409);}
 return json({error:"Invalid archive operation."},400);
}
export async function DELETE(r:NextRequest){if(r.headers.get("origin")!==r.nextUrl.origin)return json({error:"Invalid origin."},403);const a=await account(r);if(!a)return json({error:"Sign in again."},401);const rev=r.headers.get("x-bubbli-revision");if(!uuid(rev))return json({error:"Invalid revision."},400);const x=await a.client.rpc("delete_workspace_archive",{p_expected:rev});return x.error?json({error:"Delete failed."},503):x.data?json({ok:true}):json({error:"Revision changed."},409);}
