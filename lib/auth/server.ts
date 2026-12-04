import "server-only";
import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {profileMode,authConfig} from "./config";
import type {Database} from "@/lib/db/database.types";
export async function createAuthClient(){
 const {url,key}=authConfig();
 const jar=await cookies();
 return createServerClient<Database>(url,key,{cookies:{getAll:()=>jar.getAll(),setAll:(items)=>{try{for(const {name,value,options} of items)jar.set(name,value,options);}catch{/* Server components cannot write cookies; proxy refreshes them. */}}}});
}
export async function requireAccount(){
 if(!profileMode)redirect("/");
 const client=await createAuthClient();
 const {data,error}=await client.auth.getUser();
 if(error||!data.user)redirect("/login");
 return {client,user:data.user};
}

export async function optionalAccount(){
 if(!profileMode)return null;
 const client=await createAuthClient();
 const {data,error}=await client.auth.getUser();
 if(error||!data.user)return null;
 return {client,user:data.user};
}
