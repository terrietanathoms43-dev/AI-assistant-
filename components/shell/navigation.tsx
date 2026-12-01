"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {LayoutDashboard,MessagesSquare,Hash,ListTodo,Sparkles,Settings,Layers2,Ellipsis} from "lucide-react";
import {useState} from "react";
const nav=[{href:"/",label:"Today",icon:LayoutDashboard},{href:"/conversations",label:"Conversations",icon:MessagesSquare},{href:"/topics",label:"Topics",icon:Hash},{href:"/commitments",label:"Commitments",icon:ListTodo},{href:"/assistant",label:"Assistant",icon:Sparkles},{href:"/settings",label:"Settings",icon:Settings}];
function NavLink({item,mobile=false,onClick}:{item:typeof nav[number];mobile?:boolean;onClick?:()=>void}){
 const active=usePathname()===item.href;
 const Icon=item.icon;
 return <Link href={item.href} onClick={onClick} aria-current={active?"page":undefined} className={(mobile?"flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md px-1 py-2 text-[11px]":"flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium")+" "+(active?"bg-sidebar-accent text-foreground":"text-muted-foreground hover:bg-accent hover:text-foreground")}><Icon className={mobile?"size-5":"size-4"} aria-hidden/><span className="truncate">{item.label}</span></Link>;
}
export function Navigation({children}:{children:React.ReactNode}){
 const [more,setMore]=useState(false);
 return <div className="min-h-dvh md:flex">
  <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-sidebar px-3 py-4 md:flex">
   <Link href="/" className="mb-6 flex items-center gap-2.5 px-2 font-semibold"><span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground"><Layers2 className="size-4" aria-hidden/></span>ContextBridge</Link>
   <div className="mb-2 px-2.5 text-xs text-muted-foreground">Workspace</div><nav aria-label="Main navigation" className="grid gap-1">{nav.map(item=><NavLink key={item.href} item={item}/>)}</nav>
   <div className="mt-auto border-t pt-3"><div className="flex items-center gap-2.5 px-2"><div className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium">D</div><div><p className="text-[13px] font-medium">Demo workspace</p><p className="text-xs text-muted-foreground">Local prototype</p></div></div></div>
  </aside>
  <div className="min-w-0 flex-1">
   <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background px-4 md:hidden"><Link href="/" className="flex items-center gap-2 font-semibold"><Layers2 className="size-5 text-link" aria-hidden/>ContextBridge</Link><Link href="/settings" aria-label="Settings" className="grid size-10 place-items-center rounded-md hover:bg-accent"><Settings className="size-5" aria-hidden/></Link></header>
   <main className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-6 md:px-6 md:pb-10 md:pt-8">{children}</main>
   <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-20 border-t bg-card px-2 pb-[env(safe-area-inset-bottom)] md:hidden">
    {more&&<div className="grid gap-1 border-b p-3">{nav.slice(4).map(item=><NavLink key={item.href} item={item} onClick={()=>setMore(false)}/>)}</div>}
    <div className="flex min-h-16 items-stretch gap-1">{nav.slice(0,4).map(item=><NavLink key={item.href} item={item} mobile onClick={()=>setMore(false)}/>)}<button aria-expanded={more} onClick={()=>setMore(v=>!v)} className="flex flex-1 flex-col items-center justify-center gap-1 rounded-md text-[11px] text-muted-foreground"><Ellipsis className="size-5" aria-hidden/>More</button></div>
   </nav>
  </div>
 </div>;
}
