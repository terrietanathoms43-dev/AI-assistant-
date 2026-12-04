import {createServerClient} from "@supabase/ssr";
import {NextResponse,type NextRequest} from "next/server";
import {profileMode,authConfig} from "@/lib/auth/config";
export async function proxy(request:NextRequest){
 if(!profileMode)return NextResponse.next();
 const {url,key}=authConfig();
 let response=NextResponse.next({request});
 const client=createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll:(items)=>{for(const {name,value} of items)request.cookies.set(name,value);response=NextResponse.next({request});for(const {name,value,options} of items)response.cookies.set(name,value,options);}}});
 await client.auth.getUser();
 response.headers.set("Cache-Control","private, no-store");
 return response;
}
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]};
