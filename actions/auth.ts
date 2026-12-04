"use server";
import {redirect} from "next/navigation";
import {cookies} from "next/headers";
import {profileMode} from "@/lib/auth/config";
import {createAuthClient,requireAccount} from "@/lib/auth/server";
const invalid=(email:FormDataEntryValue|null,password:FormDataEntryValue|null)=>typeof email!=="string"||email.length>254||!email.trim()||typeof password!=="string"||password.length<8||password.length>128;
export async function signIn(form:FormData){
 if(!profileMode)redirect("/");
 const email=form.get("email"),password=form.get("password");
 if(typeof email!=="string"||!email.trim()||email.length>254||typeof password!=="string"||!password||password.length>128)redirect("/login?error=credentials");
 const client=await createAuthClient();
 const {error}=await client.auth.signInWithPassword({email:String(email).trim(),password:String(password)});
 if(error)redirect(error.code==="email_not_confirmed"?"/login?error=unconfirmed":error.status===429?"/login?error=rate":"/login?error=credentials");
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

export async function requestPasswordReset(form:FormData){
 if(!profileMode)redirect("/");
 const email=form.get("email");
 if(typeof email!=="string"||!email.trim()||email.length>254||!email.includes("@"))redirect("/login?mode=reset&error=invalidEmail");
 const client=await createAuthClient();
 const {error}=await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:"https://ai-assistant-mu-lyart.vercel.app/auth/confirm"});
 if(error?.status===429)redirect("/login?mode=reset&error=rate");
 if(error)redirect("/login?mode=reset&error=recovery");
 (await cookies()).set("bubbli_recovery_intent","1",{httpOnly:true,secure:true,sameSite:"lax",path:"/auth/confirm",maxAge:3600});
 redirect("/login?mode=reset&sent=1");
}
export async function updatePassword(form:FormData){
 const {client}=await requireAccount();
 const password=form.get("password"),confirm=form.get("confirm");
 if(typeof password!=="string"||password.length<8||password.length>128||password!==confirm)redirect("/reset-password?error=invalid");
 const {error}=await client.auth.updateUser({password});
 if(error)redirect("/reset-password?error=update");
 const {error:logout}=await client.auth.signOut({scope:"local"});
 if(logout)redirect("/profile?saved=1");
 redirect("/login?reset=1");
}
