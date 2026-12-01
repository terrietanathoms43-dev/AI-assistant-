import "server-only";
import {requireAccount} from "@/lib/auth/server";
export async function getWorkspacePreference(){
 const {client,user}=await requireAccount();
 // RLS is the final boundary; the explicit owner filter is defense in depth.
 const {data,error}=await client.from("workspace_preferences").select("workspace_label").eq("owner_id",user.id).maybeSingle();
 if(error)return {available:false as const,label:""};
 return {available:true as const,label:typeof data?.workspace_label==="string"?data.workspace_label:""};
}
