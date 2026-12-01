"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireAccount} from "@/lib/auth/server";
export async function saveWorkspaceLabel(form:FormData){
 const {client,user}=await requireAccount();
 const raw=form.get("label");
 if(typeof raw!=="string"||raw.trim().length<1||raw.trim().length>60)redirect("/settings?preference=invalid");
 const {error}=await client.from("workspace_preferences").upsert({owner_id:user.id,workspace_label:raw.trim()},{onConflict:"owner_id"});
 if(error)redirect("/settings?preference=failed");
 revalidatePath("/","layout");
 redirect("/settings?preference=saved");
}
