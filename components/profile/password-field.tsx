"use client";
import {useState} from "react";
import {Eye,EyeOff} from "lucide-react";
export function PasswordField({autoComplete,name="password",label="Password"}:{autoComplete:"new-password"|"current-password";name?:string;label?:string}){
 const [visible,setVisible]=useState(false);
 return <div className="grid gap-1"><label htmlFor={name} className="text-sm font-medium">{label}</label><div className="flex min-h-11 items-center rounded-xl border bg-background"><input id={name} name={name} type={visible?"text":"password"} autoComplete={autoComplete} required minLength={autoComplete==="new-password"?8:1} maxLength={128} className="min-h-11 min-w-0 flex-1 rounded-xl bg-transparent px-3 text-sm"/><button type="button" aria-label={visible?"Hide "+label.toLowerCase():"Show "+label.toLowerCase()} aria-pressed={visible} onClick={()=>setVisible(v=>!v)} className="grid size-11 shrink-0 place-items-center text-muted-foreground">{visible?<EyeOff className="size-5" aria-hidden/>:<Eye className="size-5" aria-hidden/>}</button></div></div>;
}
