import Link from "next/link";
import {requireAccount} from "@/lib/auth/server";
import {signOut} from "@/actions/auth";
import {ProfileForm} from "@/components/profile/profile-form";
import {BrandMark} from "@/components/shell/brand-mark";
import {Button} from "@/components/ui/button";
export default async function ProfilePage({searchParams}:{searchParams:Promise<{error?:string;saved?:string}>}){
 const {client,user}=await requireAccount();const {error,saved}=await searchParams;
 const result=await client.from("user_profiles").select("username,display_name,avatar_style,avatar_color,avatar_variant,avatar_photo").eq("owner_id",user.id).maybeSingle();
 if(result.error)throw Error("Unable to load profile");
 return <main className="min-h-dvh bg-neutral-50 px-4 py-5 dark:bg-neutral-950"><section className="mx-auto grid w-full max-w-md gap-4 rounded-[26px] border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"><div className="flex items-center gap-2"><BrandMark/><span className="bubbli-brand text-xl">Bubbli</span></div><div><h1 className="text-xl font-bold">{result.data?"Your profile":"Create your profile"}</h1><p className="mt-1 text-sm text-muted-foreground">Choose your name and a cute avatar or upload your own photo. You can change them later.</p></div>
 {error&&<p role="alert" className="rounded-xl border p-3 text-sm">{error==="taken"?"That username is already taken. Choose a different one.":error==="invalid"?"Check your username and avatar choices.":error==="signout"?"Sign-out failed. Try again.":"Could not save your profile. Try again."}</p>}{saved==="1"&&<p role="status" className="text-sm text-violet-ink">Your profile is saved.</p>}
 <ProfileForm initial={result.data??{username:"",display_name:"",avatar_style:"sparkle",avatar_color:"lavender"}}/>
 {result.data&&<Link href="/" className="grid min-h-11 place-items-center rounded-xl border text-sm font-semibold text-link">Open Bubbli</Link>}
 <form action={signOut}><Button type="submit" className="w-full">Sign out</Button></form><p className="text-xs text-muted-foreground">Your profile is saved to your account. Manage your encrypted workspace backups in Settings.</p></section></main>;
}
