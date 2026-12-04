import {NextRequest,NextResponse} from "next/server";
import {createAuthClient} from "@/lib/auth/server";
import {profileMode} from "@/lib/auth/config";
export async function GET(req:NextRequest){
 if(!profileMode)return NextResponse.redirect(new URL("/",req.url));
 const client=await createAuthClient();
 const token=req.nextUrl.searchParams.get("token_hash"),code=req.nextUrl.searchParams.get("code");
 const result=token?await client.auth.verifyOtp({token_hash:token,type:"email"}):code?await client.auth.exchangeCodeForSession(code):null;
 return NextResponse.redirect(new URL(result&&!result.error?"/profile":"/login?error=confirm",req.url));
}
