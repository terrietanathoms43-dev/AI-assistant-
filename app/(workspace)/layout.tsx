import {Navigation} from "@/components/shell/navigation";
import {WorkspaceProvider} from "@/components/workspace/provider";
import {DirectAndroidImport} from "@/components/workspace/direct-android-import";
import {accountMode} from "@/lib/auth/config";
import {getWorkspacePreference} from "@/lib/dal/preferences";
export default async function WorkspaceLayout({children}:{children:React.ReactNode}){
 const preference=accountMode?await getWorkspacePreference():null;
 return <WorkspaceProvider key={preference?.ownerId??"device"} storageScope={preference?.ownerId??"device"}><DirectAndroidImport/><Navigation workspaceLabel={preference?.label||"Your workspace"} accountMode={accountMode}>{children}</Navigation></WorkspaceProvider>;
}
