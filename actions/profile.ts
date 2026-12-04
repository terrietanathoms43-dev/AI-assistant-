"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {requireAccount} from "@/lib/auth/server";
import {validProfile} from "@/lib/profile";
export async function saveProfile(form:FormData){
 const {client,user}=await requireAccount();
 const value={username:String(form.get("username")??"").trim(),display_name:String(form.get("display_name")??"").trim(),avatar_style:String(form.get("avatar_style")??""),avatar_color:String(form.get("avatar_color")??""),avatar_variant:String(form.get("avatar_variant")??"")||null,avatar_photo:String(form.get("avatar_photo")??"")||null};
 if(!validProfile(value))redirect("/profile?error=invalid");
 const {error}=await client.from("user_profiles").upsert({owner_id:user.id,...value},{onConflict:"owner_id"});
 if(error)redirect(error.code==="23505"?"/profile?error=taken":"/profile?error=save");
 revalidatePath("/","layout");redirect("/profile?saved=1");
}
