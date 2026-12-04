import Image from "next/image";
import {Settings,UserRound,Sparkles} from "lucide-react";
import {SettingsView} from "@/components/workspace/settings";
import {Button} from "@/components/ui/button";
import {optionalAccount} from "@/lib/auth/server";
import Link from "next/link";
import {ProfileAvatar} from "@/components/profile/avatar";
import {getWorkspacePreference} from "@/lib/dal/preferences";
import {saveWorkspaceLabel} from "@/actions/preferences";
import {signOut} from "@/actions/auth";
export default async function Page({searchParams}:{searchParams:Promise<{preference?:string;signout?:string}>}){
 const params=await searchParams;
 const account=await optionalAccount();
 const accountMode=!!account;
 const pref=account?await getWorkspacePreference():null;
 const profile=account?(await account.client.from("user_profiles").select("username,display_name,avatar_style,avatar_color,avatar_variant,avatar_photo").eq("owner_id",account.user.id).maybeSingle()).data:null;
 return <><header className="bubbli-settings-hero relative mb-4 overflow-hidden rounded-[24px] px-4 py-4 sm:px-6"><div className="relative flex min-w-0 items-center gap-3"><div className="min-w-0 flex-1"><h1 className="flex items-center gap-2 text-2xl font-bold text-violet-ink"><Settings className="size-6 shrink-0" aria-hidden/>Settings</h1><p className="mt-2 text-sm leading-relaxed">A little space to make Bubbli your own. <span aria-hidden="true" className="text-violet-ink">♥</span></p></div><div className="relative shrink-0"><Sparkles className="absolute -left-2 top-1 size-5 text-[#DFA73F]" aria-hidden/><Image src="/bubbli-hero-girl-vector.svg" alt="" aria-hidden="true" width={320} height={312} unoptimized className="h-auto w-24 sm:w-32"/></div></div></header>
 <div className="grid min-w-0 gap-4"><section className="bubbli-settings-card rounded-[22px] border p-4" aria-label="Your workspace"><div className="flex min-w-0 items-center gap-3">{profile?<ProfileAvatar profile={profile}/>:<span className="grid size-14 shrink-0 place-items-center rounded-full bg-violet-soft text-violet-ink"><UserRound className="size-7" aria-hidden/></span>}<div className="min-w-0 flex-1"><h2 className="text-base font-semibold [overflow-wrap:anywhere]">{accountMode?profile?.display_name||pref?.label||"Your workspace":"Device workspace"}</h2><p className="text-sm text-muted-foreground">{accountMode?"Signed in":"Not signed in"}</p></div><span className="rounded-full bg-violet-soft px-2 py-1 text-xs font-medium text-violet-ink">{accountMode?"Account":"Local"}</span></div>
 {accountMode?<div className="mt-4 grid gap-3 border-t pt-4"><p className="text-sm text-muted-foreground">Your profile is saved to your account. Enable automatic encrypted backups below to keep your workspace safe across updates.</p>{pref?.available?<form action={saveWorkspaceLabel} className="grid max-w-sm gap-3"><label className="grid gap-2 text-sm font-medium">Workspace label<input name="label" defaultValue={pref.label} required maxLength={60} className="min-h-11 min-w-0 rounded-xl border bg-background px-3" placeholder="My workspace"/></label><Button type="submit" variant="primary" className="min-h-11 justify-self-start rounded-full">Save label</Button></form>:<p role="status" className="text-sm text-muted-foreground">Workspace storage is not available. Ask the project administrator to verify the database setup.</p>}{params.preference&&<p role="status" className="text-sm">{params.preference==="saved"?"Workspace label saved.":params.preference==="invalid"?"Enter a label between 1 and 60 characters.":"Unable to save the workspace label."}</p>}<Link href="/profile" className="text-sm font-medium text-link">Edit profile</Link><form action={signOut}><Button type="submit" className="min-h-11 rounded-full">Sign out</Button></form>{params.signout==="failed"&&<p role="alert">Unable to sign out. Please try again.</p>}</div>:<p className="mt-3 text-sm leading-relaxed text-muted-foreground">Your chats are saved on this device. Sign in to enable account-bound backups.</p>}
 </section><SettingsView/></div></>;
}
