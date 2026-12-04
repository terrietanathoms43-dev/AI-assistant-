import {NextRequest,NextResponse} from "next/server";
import {createAuthClient} from "@/lib/auth/server";
import {profileMode} from "@/lib/auth/config";
export async function GET(req:NextRequest){
 if(!profileMode)return NextResponse.redirect(new URL("/",req.url));
 const client=await createAuthClient();
 const recovery=req.cookies.get("bubbli_recovery_intent")?.value==="1"||req.nextUrl.searchParams.get("type")==="recovery";
 const token=req.nextUrl.searchParams.get("token_hash"),code=req.nextUrl.searchParams.get("code");
 const result=token?await client.auth.verifyOtp({token_hash:token,type:recovery?"recovery":"email"}):code?await client.auth.exchangeCodeForSession(code):null;
 const response=NextResponse.redirect(new URL(result&&!result.error?(recovery?"/reset-password":"/profile"):(recovery?"/login?mode=reset&error=recovery":"/login?error=confirm"),req.url));
 response.cookies.set("bubbli_recovery_intent","",{httpOnly:true,secure:true,sameSite:"lax",path:"/auth/confirm",maxAge:0});return response;
}
