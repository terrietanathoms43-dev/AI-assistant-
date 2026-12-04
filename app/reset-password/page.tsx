import Link from "next/link";
import {requireAccount} from "@/lib/auth/server";
import {updatePassword} from "@/actions/auth";
import {PasswordField} from "@/components/profile/password-field";
import {Button} from "@/components/ui/button";
import {BrandMark} from "@/components/shell/brand-mark";
export default async function ResetPassword({searchParams}:{searchParams:Promise<{error?:string}>}){
 await requireAccount();const {error}=await searchParams;
 return <main className="bubbli-canvas grid min-h-dvh place-items-center px-4 py-6"><section className="grid w-full max-w-sm gap-4 rounded-3xl border bg-card p-5"><div className="flex items-center gap-2"><BrandMark/><span className="bubbli-brand text-xl">Bubbli</span></div><h1 className="text-xl font-bold">Choose a new password</h1><form action={updatePassword} className="grid gap-3"><PasswordField autoComplete="new-password" label="New password"/><PasswordField autoComplete="new-password" name="confirm" label="Confirm password"/>{error&&<p role="alert" className="text-sm text-muted-foreground">{error==="invalid"?"Passwords must match and contain at least eight characters.":"Could not update your password. Request a fresh reset link or try again."}</p>}<Button type="submit" variant="primary">Update password</Button></form><Link href="/profile" className="text-center text-sm text-link">Back to profile</Link></section></main>;
}
