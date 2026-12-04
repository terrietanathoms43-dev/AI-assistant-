"use client";
import {useState} from "react";
import {useFormStatus} from "react-dom";
import {ProfileAvatar} from "./avatar";
import {styles,colors,type ProfileAppearance} from "@/lib/profile";
import {saveProfile} from "@/actions/profile";
import {Button} from "@/components/ui/button";
function Save(){const {pending}=useFormStatus();return <Button type="submit" variant="primary" disabled={pending}>{pending?"Saving…":"Save profile"}</Button>;}
export function ProfileForm({initial}:{initial:ProfileAppearance}){
 const [p,setP]=useState(initial);
 return <form action={saveProfile} className="grid gap-4"><div className="flex flex-col items-center gap-2 rounded-2xl border bg-violet-soft p-4"><ProfileAvatar profile={p}/><p className="max-w-full break-all text-sm font-semibold text-violet-ink">{p.display_name||"Your name"}</p><p className="text-xs text-violet-ink">@{p.username||"username"}</p></div>
 <label className="grid gap-1 text-sm font-medium">Unique username<input name="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" autoComplete="off" className="min-h-11 rounded-xl border bg-background px-3" value={p.username} onChange={e=>setP({...p,username:e.target.value})}/><span className="text-xs font-normal text-muted-foreground">3–24 letters, numbers or underscores. Only one person can claim each username.</span></label>
 <label className="grid gap-1 text-sm font-medium">Display name<input name="display_name" required maxLength={60} className="min-h-11 rounded-xl border bg-background px-3" value={p.display_name} onChange={e=>setP({...p,display_name:e.target.value})}/></label>
 <fieldset className="grid gap-2"><legend className="mb-2 text-sm font-medium">Choose your avatar</legend><div className="grid grid-cols-4 gap-2">{styles.map(style=><button key={style} type="button" aria-label={style+" avatar"} aria-pressed={style===p.avatar_style} className={"grid min-h-12 place-items-center rounded-xl border p-2 "+(style===p.avatar_style?"border-primary bg-violet-soft":"bg-background")} onClick={()=>setP({...p,avatar_style:style})}><ProfileAvatar profile={{...p,avatar_style:style}} small/></button>)}</div><input type="hidden" name="avatar_style" value={p.avatar_style}/></fieldset>
 <fieldset className="grid gap-2"><legend className="mb-2 text-sm font-medium">Avatar color</legend><div className="grid grid-cols-3 gap-2">{colors.map(color=><button key={color} type="button" aria-pressed={color===p.avatar_color} className={"flex min-h-12 items-center justify-center gap-1 rounded-xl border px-1 text-xs capitalize "+(color===p.avatar_color?"border-primary bg-violet-soft":"bg-background")} onClick={()=>setP({...p,avatar_color:color})}><ProfileAvatar profile={{...p,avatar_color:color}} small/>{color}</button>)}</div><input type="hidden" name="avatar_color" value={p.avatar_color}/></fieldset><Save/></form>;
}
