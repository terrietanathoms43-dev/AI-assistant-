"use client";
import {useSyncExternalStore,type ReactNode} from "react";
import {useTheme} from "next-themes";
import {useWorkspace} from "./provider";
import {Plus,RefreshCw} from "lucide-react";
function subscribe(){return ()=>{};}
function nativeVersion(){const m=navigator.userAgent.match(/BubbliCompanion\/(\d+)\.(\d+)\.(\d+)/);return m?Number(m[1])*1000000+Number(m[2])*1000+Number(m[3]):0;}
export function WhatsAppImport({children,compact=false,settingsOnly=false}:{children?:ReactNode;compact?:boolean;settingsOnly?:boolean}){
 const {theme}=useTheme();
 const {backupImportsAvailable}=useWorkspace();
 const version=useSyncExternalStore(subscribe,nativeVersion,()=>0);
 const companionTheme=theme==="light"||theme==="dark"?theme:"system";
 const companionLink="intent://backup-import/?theme="+companionTheme+"#Intent;scheme=contextbridge;package=com.contextbridge.companion;S.browser_fallback_url=https%3A%2F%2Fai-assistant-mu-lyart.vercel.app%2Fdownload;end";
 const outdated=version>0&&version<1016;
 const modern=version>=1023;
 const addLink="intent://backup-add/#Intent;scheme=contextbridge;package=com.contextbridge.companion;end";
 if(!backupImportsAvailable)return settingsOnly?<p className="text-xs text-muted-foreground">WhatsApp backup access is available in the device workspace.</p>:<>{children}</>;
 const href=outdated?"/download":modern?addLink:companionLink;
 if(compact)return <a className="bubbli-import-pill flex min-h-11 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold" href={href}><Plus className="size-5" aria-hidden/>Add chats</a>;
 return <section aria-label="WhatsApp backup settings" className="grid min-w-0 gap-2">
 {!settingsOnly&&<a className="bubbli-import-pill flex min-h-11 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold" href={href}><Plus className="size-5" aria-hidden/>Add chats</a>}
 {outdated&&<p role="status" className="text-xs text-muted-foreground">Update your Android companion before importing. Keep existing apps that contain saved chats.</p>}
 {version>=1016&&<a className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium text-link" href="intent://backup-refresh/#Intent;scheme=contextbridge;package=com.contextbridge.companion;end"><RefreshCw className="size-4" aria-hidden/>Refresh previously imported chats</a>}
 <details className="rounded-xl border bg-card px-3 text-sm"><summary className="min-h-11 cursor-pointer content-center font-medium">Backup requirements</summary><p className="pb-3 text-muted-foreground">Android 9 or later, an accessible full CRYPT15 backup and its matching 64-character hexadecimal key (letters A–F, digits 0–9). WhatsApp backup passwords and passkeys are not supported by this reader. Backup availability depends on WhatsApp and your device. Only approved text is saved locally. Automatic foreground refresh uses the saved key and latest local backup for previously selected chats; Android may require device authentication. Background checks detect backup changes but do not read messages. <a className="text-link underline" href="/download">Get the backup-enabled app</a>.</p></details>
 {children}
 </section>;
}
