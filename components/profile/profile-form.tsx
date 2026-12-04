"use client";
import {useState} from "react";
import {useFormStatus} from "react-dom";
import {ProfileAvatar} from "./avatar";
import type {ProfileAppearance} from "@/lib/profile";
import {AvatarPicker} from "./avatar-picker";
import {saveProfile} from "@/actions/profile";
import {Button} from "@/components/ui/button";
function Save(){const {pending}=useFormStatus();return <Button type="submit" variant="primary" disabled={pending}>{pending?"Saving…":"Save profile"}</Button>;}
export function ProfileForm({initial}:{initial:ProfileAppearance}){
 const [p,setP]=useState(initial);
 return <form action={saveProfile} className="grid gap-4"><div className="flex flex-col items-center gap-2 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-700 dark:bg-neutral-900"><ProfileAvatar profile={p}/><p className="max-w-full break-all text-base font-semibold text-foreground">{p.display_name||"Your name"}</p><p className="text-xs text-muted-foreground">@{p.username||"username"}</p></div>
 <label className="grid gap-1 text-sm font-medium">Unique username<input name="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" autoComplete="off" className="min-h-11 rounded-xl border bg-background px-3" value={p.username} onChange={e=>setP({...p,username:e.target.value})}/><span className="text-xs font-normal text-muted-foreground">3–24 letters, numbers or underscores. Only one person can claim each username.</span></label>
 <label className="grid gap-1 text-sm font-medium">Display name<input name="display_name" required maxLength={60} className="min-h-11 rounded-xl border bg-background px-3" value={p.display_name} onChange={e=>setP({...p,display_name:e.target.value})}/></label>
 <AvatarPicker profile={p} onChange={setP}/><Save/></form>;
}
