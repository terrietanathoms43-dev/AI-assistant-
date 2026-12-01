"use server";
import {redirect} from "next/navigation";
import {accountMode} from "@/lib/auth/config";
import {createAuthClient} from "@/lib/auth/server";
export async function signIn(form:FormData){
 if(!accountMode)redirect("/");
 const email=form.get("email"),password=form.get("password");
 if(typeof email!=="string"||typeof password!=="string"||email.length>254||!email.trim()||!password||password.length>1024)redirect("/login?error=1");
 const client=await createAuthClient();
 const {error}=await client.auth.signInWithPassword({email:email.trim(),password});
 if(error)redirect("/login?error=1");
 redirect("/");
}
export async function signOut(){
 if(!accountMode)redirect("/");
 const client=await createAuthClient();
 const {error}=await client.auth.signOut({scope:"local"});
 if(error)redirect("/settings?signout=failed");
 redirect("/login");
}
