"use client";
import Link from "next/link";
import {useSyncExternalStore} from "react";
import {usePathname} from "next/navigation";
import {House,MessagesSquare,Plug,Sparkles,Settings} from "lucide-react";
import {BrandMark} from "./brand-mark";
import {ProfileAvatar} from "@/components/profile/avatar";
import type {ProfileAppearance} from "@/lib/profile";

const destinations=[
 {href:"/",label:"Overview",icon:House},
 {href:"/conversations",label:"Chats",icon:MessagesSquare},
 {href:"/assistant",label:"Assistant",icon:Sparkles},
 {href:"/connections",label:"Connections",icon:Plug}
];
const settings={href:"/settings",label:"Settings",icon:Settings};
function NavLink({item,mobile=false}:{item:typeof destinations[number];mobile?:boolean}){
 const path=usePathname();
 const current=path===item.href;
 const active=current||(item.href==="/conversations"&&path==="/topics");
 const Icon=item.icon;
 return <Link href={item.href} aria-current={current?"page":active?"location":undefined} className={(mobile?"bubbli-nav-destination flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1 text-[11px] leading-tight":"flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium")+" "+(active?(mobile?"text-link font-semibold":"bg-sidebar-accent text-link"):"text-muted-foreground hover:bg-accent hover:text-foreground")}>{mobile?<span className="bubbli-nav-indicator grid h-6 w-12 place-items-center rounded-full"><Icon className="size-[18px]" aria-hidden/></span>:<Icon className="size-4" aria-hidden/>}<span className="truncate">{item.label}</span></Link>;
}
// Native WebWorkspace already consumes Android system-bar insets.
function subscribeNative(){return ()=>{};}
function nativeClient(){return /BubbliCompanion\/\d+\.\d+\.\d+/.test(navigator.userAgent);}
function nativeServer(){return false;}
export function Navigation({children,workspaceLabel="Demo workspace",accountMode=false,profilesEnabled=false,profile=null}:{children:React.ReactNode;workspaceLabel?:string;accountMode?:boolean;profilesEnabled?:boolean;profile?:ProfileAppearance|null}){
 const immersive=usePathname()==="/assistant";
 const native=useSyncExternalStore(subscribeNative,nativeClient,nativeServer);
 return <div data-native-companion={native?"true":undefined} className={"bubbli-canvas min-h-dvh md:flex"+(immersive?" bubbli-immersive-chat":"")}>
  <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-sidebar px-3 py-5 md:flex">
   <Link href="/" className="mb-8 flex items-center gap-3 px-2 text-xl bubbli-brand"><BrandMark/>Bubbli</Link>
   <div className="mb-2 px-3 text-xs text-muted-foreground">Workspace</div>
   <nav aria-label="Main navigation" className="grid gap-1">{destinations.map(item=><NavLink key={item.href} item={item}/>)}</nav>
   <div className="mt-auto grid gap-3"><NavLink item={settings}/><div className="flex items-center gap-3 border-t px-2 pt-4">{profile?<ProfileAvatar profile={profile} small/>:<span className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-soft text-xs font-medium text-violet-ink">D</span>}<div className="min-w-0"><p className="truncate text-[13px] font-medium">{workspaceLabel}</p><p className="text-xs text-muted-foreground">{accountMode?"Signed in":"Device workspace"}</p>{profilesEnabled&&<Link href={accountMode?"/profile":"/login"} className="text-xs font-medium text-link">{accountMode?"Edit profile":"Sign in"}</Link>}</div></div></div>
  </aside>
  <div className="min-w-0 flex-1">
   <header className="bubbli-mobile-header sticky top-0 z-10 flex h-12 items-center justify-between border-b bg-card px-3 md:hidden"><Link href="/" className="flex items-center gap-1.5 text-lg bubbli-brand"><BrandMark/>Bubbli</Link><div className="flex items-center gap-1">{profilesEnabled&&<Link href={accountMode?"/profile":"/login"} aria-label={accountMode?"Your profile":"Sign in"} className="grid min-h-11 min-w-11 place-items-center text-xs font-semibold text-link">{profile?<ProfileAvatar profile={profile} small/>:"Sign in"}</Link>}<Link href="/settings" aria-label="Settings" className="grid size-11 place-items-center rounded-md hover:bg-accent"><Settings className="size-5" aria-hidden/></Link></div></header>
   <main className="bubbli-workspace-main mx-auto w-full max-w-[1200px] px-3 pb-[calc(3.75rem+env(safe-area-inset-bottom))] pt-3 md:px-6 md:pb-10 md:pt-8">{children}</main>
   <nav aria-label="Mobile navigation" className="bubbli-mobile-nav fixed inset-x-0 bottom-0 z-20 rounded-t-xl border-t bg-card px-1.5 pb-[env(safe-area-inset-bottom)] md:hidden">
    <div className="flex min-h-12 items-stretch gap-0.5">{destinations.map(item=><NavLink key={item.href} item={item} mobile/>)}</div>
   </nav>
  </div>
 </div>;
}
