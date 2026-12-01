import {redirect} from "next/navigation";
import {accountMode} from "@/lib/auth/config";
import {signIn} from "@/actions/auth";
import {BrandMark} from "@/components/shell/brand-mark";
import {Button} from "@/components/ui/button";
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}){
 if(!accountMode)redirect("/");
 const {error}=await searchParams;
 return <main className="bubbli-canvas grid min-h-dvh place-items-center px-4 py-8"><section className="w-full max-w-sm rounded-lg border bg-card p-6"><div className="mb-6 flex items-center gap-3"><BrandMark/><span className="bubbli-brand text-xl">Bubbli</span></div><h1 className="text-2xl font-semibold">Welcome back</h1><p className="mt-2 text-sm text-muted-foreground">Sign in to your test workspace. An administrator must create your test account first.</p><form action={signIn} className="mt-6 grid gap-4"><label className="grid gap-2 text-sm font-medium">Email<input type="email" name="email" autoComplete="username" required maxLength={254} className="min-h-11 rounded-md border bg-background px-3"/></label><label className="grid gap-2 text-sm font-medium">Password<input type="password" name="password" autoComplete="current-password" required maxLength={1024} className="min-h-11 rounded-md border bg-background px-3"/></label>{error==="1"&&<p role="alert" className="text-sm text-muted-foreground">Unable to sign in. Check your details and try again.</p>}<Button type="submit" variant="primary">Sign in</Button></form><p className="mt-5 text-xs text-muted-foreground">This prototype still uses fictional conversations. No WhatsApp account is connected.</p></section></main>;
}
