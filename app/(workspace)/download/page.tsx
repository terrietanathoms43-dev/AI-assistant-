import Link from "next/link";
import {Download,Smartphone,ShieldCheck} from "lucide-react";
import {PageHeader} from "@/components/page-header";
import {Panel} from "@/components/panel";
import {primaryClass,secondaryClass} from "@/components/ui/button";
import {getAndroidPreview} from "@/lib/android-release";
export const dynamic="force-dynamic";
export default async function Page(){
 const release=await getAndroidPreview();
 return <><PageHeader title="Download ContextBridge" description="Get the Android companion without visiting GitHub."/>
 <div className="mx-auto grid max-w-2xl gap-4"><Panel title="Android developer preview"><div className="grid gap-4 p-5">
 <div className="flex items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-violet-soft text-violet-ink"><Smartphone className="size-6" aria-hidden/></span><div className="min-w-0"><p className="font-semibold">ContextBridge for Android</p><p className="text-xs text-muted-foreground">Android 9+ · Development build</p></div></div>
 <p className="text-sm text-muted-foreground">Choose a conversation period, open WhatsApp, and review explicitly shared history locally. Browser and Android sessions are separate.</p>
 {release?<><a href={release.url} className={primaryClass+" justify-self-start"}><Download className="size-4" aria-hidden/>Download Android preview</a><p className="text-xs text-muted-foreground">{(release.bytes/1024/1024).toFixed(1)} MB · {release.tag}</p>{release.digest&&<details className="text-xs"><summary className="cursor-pointer">Download checksum</summary><p className="mt-2 break-all">{release.digest}</p></details>}</>:<div role="status" className="rounded-md border p-3 text-sm"><p className="font-medium">Download not available yet</p><p className="mt-1 text-muted-foreground">A published build could not be confirmed. Reopen this page to check again.</p></div>}
 <div className="flex items-start gap-2 border-t pt-4 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden/><p>Preview only, not a production release. Use fictional or permission-based redacted conversations. Follow Android's normal installation checks; do not override security warnings. Debug signing may prevent updates.</p></div>
 <Link className={secondaryClass+" justify-self-start"} href="/conversations">Back to Chats</Link></div></Panel></div></>;
}
