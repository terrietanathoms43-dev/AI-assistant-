import {NextRequest,NextResponse} from "next/server";
import {optionalAccount} from "@/lib/auth/server";
import {parseEnvelope} from "@/lib/account-backup";
const MAX_ENVELOPE_CHARS=4_000_000;
export const dynamic="force-dynamic";
function reply(value:unknown,status=200){return NextResponse.json(value,{status,headers:{"Cache-Control":"private, no-store"}});}
async function authorized(request:NextRequest){
 const account=await optionalAccount();
 return account&&request.headers.get("x-bubbli-owner")===account.user.id?account:null;
}
function sameOrigin(request:NextRequest){return request.headers.get("origin")===request.nextUrl.origin;}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(request:NextRequest){
 const account=await authorized(request);if(!account)return reply({error:"Sign in again."},401);
 const {data,error}=await account.client.from("account_backups").select("revision,envelope,updated_at,chunk_count,archive_objects").eq("owner_id",account.user.id).maybeSingle();
 return error?reply({error:"Cloud backup unavailable."},503):(data?.chunk_count!=null||data?.archive_objects!=null)?reply({error:"Update Bubbli to read this encrypted workspace."},409):reply({backup:data});
}
export async function POST(request:NextRequest){
 if(!sameOrigin(request))return reply({error:"Invalid origin."},403);
 const account=await authorized(request);if(!account)return reply({error:"Sign in again."},401);
 if(Number(request.headers.get("content-length")??0)>MAX_ENVELOPE_CHARS+1000)return reply({error:"Backup too large."},413);
 let payload:{envelope?:unknown;expectedRevision?:unknown};
 try{const raw=await request.text();if(raw.length>MAX_ENVELOPE_CHARS+1000)return reply({error:"Backup too large."},413);payload=JSON.parse(raw);if(!payload||typeof payload.envelope!=="string"||!(payload.expectedRevision===null||(typeof payload.expectedRevision==="string"&&uuid.test(payload.expectedRevision))))throw Error();parseEnvelope(payload.envelope);}catch{return reply({error:"Invalid encrypted backup."},400);}
 const revision=crypto.randomUUID(),updated_at=new Date().toISOString();
 const value={revision,updated_at,envelope:payload.envelope as string};
 const result=payload.expectedRevision===null
 ?await account.client.from("account_backups").insert({owner_id:account.user.id,...value}).select("revision,updated_at").maybeSingle()
 :await account.client.from("account_backups").update(value).eq("owner_id",account.user.id).eq("revision",payload.expectedRevision as string).is("chunk_count",null).is("archive_objects",null).select("revision,updated_at").maybeSingle();
 if(result.error?.code==="23505"||(!result.error&&!result.data))return reply({error:"Backup changed elsewhere. Check again before replacing."},409);
 return result.error?reply({error:"Cloud backup could not be saved."},503):reply({backup:result.data});
}
export async function DELETE(request:NextRequest){
 if(!sameOrigin(request))return reply({error:"Invalid origin."},403);
 const account=await authorized(request);if(!account)return reply({error:"Sign in again."},401);
 const revision=request.headers.get("x-bubbli-revision");if(!revision||!uuid.test(revision))return reply({error:"Invalid backup revision."},400);
 const {data,error}=await account.client.from("account_backups").delete().eq("owner_id",account.user.id).eq("revision",revision).is("chunk_count",null).is("archive_objects",null).select("revision").maybeSingle();
 return error?reply({error:"Cloud backup could not be deleted."},503):data?reply({backup:null}):reply({error:"Backup changed elsewhere. Check again."},409);
}
