import {PageHeader} from "@/components/page-header";
import {SettingsView} from "@/components/workspace/settings";
import {Panel} from "@/components/panel";
import {Button} from "@/components/ui/button";
import {accountMode} from "@/lib/auth/config";
import {getWorkspacePreference} from "@/lib/dal/preferences";
import {saveWorkspaceLabel} from "@/actions/preferences";
import {signOut} from "@/actions/auth";
export default async function Page({searchParams}:{searchParams:Promise<{preference?:string;signout?:string}>}){
 const params=await searchParams;
 const pref=accountMode?await getWorkspacePreference():null;
 return <><PageHeader title="Settings" description="Manage appearance, connections and local data."/>
 <div className="grid gap-6">{accountMode&&<Panel title="Your account"><div className="grid gap-4 p-4"><p className="text-sm text-muted-foreground">Signed in. Conversation data is still fictional and session-only. Only the workspace label is stored.</p>{pref?.available?<form action={saveWorkspaceLabel} className="grid max-w-sm gap-3"><label className="grid gap-2 text-sm font-medium">Workspace label<input name="label" defaultValue={pref.label} required maxLength={60} className="min-h-11 rounded-md border bg-background px-3" placeholder="My workspace"/></label><Button type="submit" variant="primary" className="justify-self-start">Save label</Button></form>:<p role="status" className="text-sm text-muted-foreground">Workspace storage is not available. Ask the project administrator to verify the database setup.</p>}{params.preference&&<p role="status" className="text-sm">{params.preference==="saved"?"Workspace label saved.":params.preference==="invalid"?"Enter a label between 1 and 60 characters.":"Unable to save the workspace label."}</p>}<form action={signOut}><Button type="submit">Sign out</Button></form>{params.signout==="failed"&&<p role="alert">Unable to sign out. Please try again.</p>}</div></Panel>}<SettingsView/></div></>;
}
