import Link from "next/link";
import {redirect} from "next/navigation";
import {profileMode,accountMode} from "@/lib/auth/config";
import {optionalAccount} from "@/lib/auth/server";
import {signIn,signUp} from "@/actions/auth";
import {BrandMark,BubbleMascot} from "@/components/shell/brand-mark";
import {Button} from "@/components/ui/button";
export default async function Login({searchParams}:{searchParams:Promise<{error?:string;mode?:string;checkEmail?:string}>}){
 if(!profileMode)redirect("/");
 if(await optionalAccount())redirect("/profile");
 const {error,mode,checkEmail}=await searchParams;
 const register=mode==="register";
 return <main className="bubbli-canvas grid min-h-dvh place-items-center px-4 py-6"><section className="w-full max-w-sm rounded-[26px] border bg-card p-5 sm:p-7"><div className="mb-4 flex items-center gap-2"><BrandMark/><span className="bubbli-brand text-xl">Bubbli</span></div><div className="mb-4 flex items-center gap-3 rounded-2xl bg-violet-soft p-3"><BubbleMascot className="size-16 shrink-0"/><div><h1 className="text-xl font-bold text-violet-ink">{register?"Make Bubbli yours":"Welcome back"}</h1><p className="mt-1 text-xs text-violet-ink">{register?"Create an account, then choose your unique name and avatar.":"Sign in to your personal profile."}</p></div></div>
 {checkEmail==="1"&&<p role="status" className="mb-3 rounded-xl border p-3 text-sm">Check your email for the confirmation link. Once confirmed, return here and sign in.</p>}
 <form action={register?signUp:signIn} className="grid gap-3"><label className="grid gap-1 text-sm font-medium">Email<input type="email" name="email" autoComplete="username" required maxLength={254} className="min-h-11 rounded-xl border bg-background px-3"/></label><label className="grid gap-1 text-sm font-medium">Password<input type="password" name="password" autoComplete={register?"new-password":"current-password"} required minLength={8} maxLength={128} className="min-h-11 rounded-xl border bg-background px-3"/></label>
 {error&&<p role="alert" className="text-sm text-muted-foreground">{error==="registration"?"Registration could not be completed. Check your email, password, or the project's signup settings.":error==="invalid"?"Enter a valid email and a password of at least eight characters.":error==="confirm"?"Confirmation could not be completed here. Return to your email or sign in.":"Unable to sign in. Check your credentials and email confirmation."}</p>}
 <Button type="submit" variant="primary">{register?"Create account":"Sign in"}</Button></form><p className="mt-4 text-center text-sm">{register?"Already have an account?":"New to Bubbli?"} <Link className="font-semibold text-link" href={register?"/login":"/login?mode=register"}>{register?"Sign in":"Create an account"}</Link></p>{!accountMode&&<Link href="/" className="mt-3 block text-center text-xs text-muted-foreground underline">Continue with device workspace</Link>}<p className="mt-4 text-xs leading-relaxed text-muted-foreground">Your profile is private. Your email is used for account access, not shown as your display name.</p></section></main>;
}
