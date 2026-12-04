import {NextRequest,NextResponse} from "next/server";
import {optionalAccount} from "@/lib/auth/server";
export const dynamic="force-dynamic";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid=(v:unknown):v is string=>typeof v==="string"&&uuid.test(v);
const index=(v:unknown):v is number=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<80;
function json(body:unknown,status=200){return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});}
async function account(req:NextRequest){const a=await optionalAccount();return a&&req.headers.get("x-bubbli-owner")===a.user.id?a:null;}
async function bounded(req:NextRequest){const reader=req.body?.getReader();if(!reader)throw Error();let size=0;const chunks:Uint8Array[]=[];try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1050000){await reader.cancel();throw Error();}chunks.push(value);}}finally{reader.releaseLock();}return JSON.parse(Buffer.concat(chunks).toString("utf8"));}
export async function GET(req:NextRequest){
 const a=await account(req);if(!a)return json({error:"Sign in again."},401);
 const id=a.user.id,p=req.nextUrl.searchParams;
 const {data,error}=await a.client.from("account_backups").select("revision,updated_at,chunk_count,envelope_chars,envelope_sha256,archive_objects").eq("owner_id",id).maybeSingle();
 if(error)return json({error:"Cloud sync unavailable."},503);
 if(data?.archive_objects)return json({error:"Update Bubbli to access the new archive."},409);
 if(!p.has("revision"))return json({backup:data});
 if(!data||data.revision!==p.get("revision"))return json({error:"Cloud revision changed."},409);
 if(p.get("legacy")==="1"&&data.chunk_count===null){
  const r=await a.client.from("account_backups").select("envelope").eq("owner_id",id).eq("revision",data.revision).is("chunk_count",null).maybeSingle();
  return r.error?json({error:"Cloud read failed."},503):r.data?json({envelope:r.data.envelope}):json({error:"Revision changed."},409);
 }
 const part=Number(p.get("part"));if(!p.has("part")||!index(part)||data.chunk_count===null||part>=data.chunk_count)return json({error:"Invalid part."},400);
 const r=await a.client.from("account_backup_parts").select("ciphertext").eq("owner_id",id).eq("revision",data.revision).eq("part",part).maybeSingle();
 return r.error?json({error:"Cloud read failed."},503):r.data?json({ciphertext:r.data.ciphertext}):json({error:"Cloud revision changed or incomplete."},409);
}
export async function POST(req:NextRequest){
 if(req.headers.get("origin")!==req.nextUrl.origin||!req.headers.get("content-type")?.startsWith("application/json"))return json({error:"Invalid origin."},403);
 const a=await account(req);if(!a)return json({error:"Sign in again."},401);
 let p;try{p=await bounded(req);}catch{return json({error:"Invalid request or part too large."},400);}
 if(!p||!isUuid(p.revision))return json({error:"Invalid revision."},400);
 if(p.action==="part"){
  if(!index(p.part)||typeof p.ciphertext!=="string"||!p.ciphertext.length||p.ciphertext.length>1000000||!/^[\x20-\x7e]+$/.test(p.ciphertext))return json({error:"Invalid part."},400);
  const r=await a.client.from("account_backup_parts").insert({owner_id:a.user.id,revision:p.revision,part:p.part,ciphertext:p.ciphertext});
  return r.error?json({error:"Part could not be saved."},503):json({ok:true});
 }
 if(p.action==="commit"){
  const current=await a.client.from("account_backups").select("archive_objects").eq("owner_id",a.user.id).maybeSingle();if(current.error||current.data?.archive_objects)return json({error:"Update Bubbli to access the new archive."},409);
  if(!(p.expected===null||isUuid(p.expected))||!Number.isInteger(p.count)||p.count<1||p.count>80||!Number.isInteger(p.chars)||p.chars<100||p.chars>80000000||typeof p.sha!=="string"||!(/^[a-f0-9]{64}$/).test(p.sha))return json({error:"Invalid manifest."},400);
  const r=await a.client.rpc("commit_account_backup",{p_revision:p.revision,p_expected:p.expected,p_count:p.count,p_chars:p.chars,p_sha:p.sha});
  if(r.error)return json({error:"Cloud commit failed."},503);if(!r.data)return json({error:"Cloud revision changed."},409);
  const saved=await a.client.from("account_backups").select("revision,updated_at,chunk_count,envelope_chars,envelope_sha256").eq("owner_id",a.user.id).eq("revision",p.revision).maybeSingle();
  return saved.error?json({error:"Cloud confirmation unavailable."},503):saved.data?json({backup:saved.data}):json({error:"Cloud revision changed."},409);
 }
 return json({error:"Unknown action."},400);
}
export async function DELETE(req:NextRequest){
 if(req.headers.get("origin")!==req.nextUrl.origin)return json({error:"Invalid origin."},403);
 const a=await account(req);if(!a)return json({error:"Sign in again."},401);
 const revision=req.headers.get("x-bubbli-revision");if(!isUuid(revision))return json({error:"Invalid revision."},400);
 const current=await a.client.from("account_backups").select("archive_objects").eq("owner_id",a.user.id).maybeSingle();if(current.error||current.data?.archive_objects)return json({error:"Update Bubbli to access the new archive."},409);
 const r=await a.client.rpc("delete_account_backup",{p_expected:revision});return r.error?json({error:"Cloud delete failed."},503):r.data?json({ok:true}):json({error:"Cloud revision changed."},409);
}
