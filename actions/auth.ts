"use server";
import {redirect} from "next/navigation";
import {profileMode} from "@/lib/auth/config";
import {createAuthClient} from "@/lib/auth/server";
const invalid=(email:FormDataEntryValue|null,password:FormDataEntryValue|null)=>typeof email!=="string"||email.length>254||!email.trim()||typeof password!=="string"||password.length<8||password.length>128;
export async function signIn(form:FormData){
 if(!profileMode)redirect("/");
 const email=form.get("email"),password=form.get("password");
 if(invalid(email,password))redirect("/login?error=1");
 const client=await createAuthClient();
 const {error}=await client.auth.signInWithPassword({email:String(email).trim(),password:String(password)});
 if(error)redirect("/login?error=1");
 redirect("/profile");
}
export async function signUp(form:FormData){
 if(!profileMode)redirect("/");
 const email=form.get("email"),password=form.get("password");
 if(invalid(email,password))redirect("/login?mode=register&error=invalid");
 const client=await createAuthClient();
 const {data,error}=await client.auth.signUp({email:String(email).trim(),password:String(password),options:{emailRedirectTo:"https://ai-assistant-mu-lyart.vercel.app/auth/confirm"}});
 if(error)redirect("/login?mode=register&error=registration");
 if(!data.session)redirect("/login?checkEmail=1");
 redirect("/profile");
}
export async function signOut(){
 if(!profileMode)redirect("/");
 const client=await createAuthClient();
 const {error}=await client.auth.signOut({scope:"local"});
 if(error)redirect("/profile?error=signout");
 redirect("/login");
}
