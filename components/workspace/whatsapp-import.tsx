"use client";
import {useSyncExternalStore,type ReactNode} from "react";
import {useTheme} from "next-themes";
import {useWorkspace} from "./provider";
import {ArrowRight,Database,RefreshCw} from "lucide-react";
function subscribe(){return ()=>{};}
function nativeVersion(){const m=navigator.userAgent.match(/BubbliCompanion\/(\d+)\.(\d+)\.(\d+)/);return m?Number(m[1])*1000000+Number(m[2])*1000+Number(m[3]):0;}
export function WhatsAppImport({children}:{children?:ReactNode}){
 const {theme}=useTheme();
 const {backupImportsAvailable}=useWorkspace();
 const version=useSyncExternalStore(subscribe,nativeVersion,()=>0);
 const companionTheme=theme==="light"||theme==="dark"?theme:"system";
 const companionLink="intent://backup-import/?theme="+companionTheme+"#Intent;scheme=contextbridge;package=com.contextbridge.companion;S.browser_fallback_url=https%3A%2F%2Fai-assistant-mu-lyart.vercel.app%2Fdownload;end";
 const outdated=version>0&&version<1016;
 const modern=version>=1023;
 const addLink="intent://backup-add/#Intent;scheme=contextbridge;package=com.contextbridge.companion;end";
 if(!backupImportsAvailable)return <section className="grid gap-2"><p className="text-sm text-muted-foreground">To import or refresh a WhatsApp backup, use the separate device workspace until account-bound imports are supported.</p>{children}</section>;
 return <section aria-label="Import WhatsApp backup" className="grid min-w-0 gap-2">
 <a className="bubbli-import-pill flex min-h-12 w-full items-center justify-center gap-3 rounded-full px-4 py-3 text-sm font-semibold" href={outdated?"/download":modern?addLink:companionLink}><Database className="size-5 shrink-0" aria-hidden/><span>{modern?"Add chats":"Import from WhatsApp backup"}</span><ArrowRight className="size-5 shrink-0" aria-hidden/></a>
 {outdated&&<p role="status" className="rounded-xl border bg-card p-3 text-sm">Your installed companion is the previous version. The backup-enabled APK must be installed before you can import backups. Do not uninstall an app containing saved conversations.</p>}
 <p className="px-2 text-sm text-muted-foreground">{modern?"Add new people and groups from your remembered backup. Enable automatic refresh when importing to update previously selected chats when you open Bubbli.":"Connect once, unlock your backup and select chats. Your phone PIN can unlock a saved encryption key."}</p>
 {version>=1016&&<a className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium text-link" href="intent://backup-refresh/#Intent;scheme=contextbridge;package=com.contextbridge.companion;end"><RefreshCw className="size-4" aria-hidden/>Refresh previously imported chats</a>}
 <details className="rounded-xl border bg-card px-3 text-sm"><summary className="min-h-11 cursor-pointer content-center font-medium">Backup requirements</summary><p className="pb-3 text-muted-foreground">Android 9 or later, an accessible full CRYPT15 backup and its matching 64-character hexadecimal key (letters A–F, digits 0–9). WhatsApp backup passwords and passkeys are not supported by this reader. Backup availability depends on WhatsApp and your device. Only approved text is saved locally. Automatic foreground refresh uses the saved key and latest local backup for previously selected chats; Android may require device authentication. Background checks detect backup changes but do not read messages. <a className="text-link underline" href="/download">Get the backup-enabled app</a>.</p></details>
 {children}
 </section>;
}
