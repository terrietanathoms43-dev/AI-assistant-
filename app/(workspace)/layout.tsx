import {Navigation} from "@/components/shell/navigation";
import {WorkspaceProvider} from "@/components/workspace/provider";
import {DirectAndroidImport} from "@/components/workspace/direct-android-import";
import {accountMode,profileMode} from "@/lib/auth/config";
import {optionalAccount,requireAccount} from "@/lib/auth/server";
import {redirect} from "next/navigation";
export default async function WorkspaceLayout({children}:{children:React.ReactNode}){
 const account=accountMode?await requireAccount():await optionalAccount();
 const owner=account?.user.id;
 const result=account?await account.client.from("user_profiles").select("username,display_name,avatar_style,avatar_color").eq("owner_id",account.user.id).maybeSingle():null;
 if(account&&result?.error)throw Error("Profile unavailable. Please reopen Bubbli.");
 if(account&&!result?.data)redirect("/profile");
 const profile=result?.data??null;
 return <WorkspaceProvider key={owner??"device"} storageScope={owner??"device"}><DirectAndroidImport/><Navigation workspaceLabel={profile?.display_name??"Your workspace"} accountMode={!!owner} profilesEnabled={profileMode} profile={profile}>{owner&&<p className="mb-2 rounded-lg border bg-card px-3 py-2 text-xs text-muted-foreground">Signed-in workspace. Use Settings to back up this workspace or explicitly copy saved device chats into an encrypted account backup. Direct Android imports still use the device workspace.</p>}{children}</Navigation></WorkspaceProvider>;
}
