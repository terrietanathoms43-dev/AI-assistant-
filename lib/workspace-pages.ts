import type {SavedWorkspace} from "./workspace-storage";
import type {Message} from "./types";
export const PAGE_CHARS=180_000;
// Preserve exact global message ordering, with stable append-only pages.
export function workspacePages(state:SavedWorkspace):string[]{
 const {messages,...meta}=state;const pages=[JSON.stringify(meta)];let rows:string[]=[],size=2;
 for(const message of messages){const row=JSON.stringify(message);if(rows.length&&(size+row.length+1>PAGE_CHARS||rows.length>=500)){pages.push("["+rows.join(",")+"]");rows=[];size=2;}rows.push(row);size+=row.length+1;}
 if(rows.length)pages.push("["+rows.join(",")+"]");return pages;
}
export function restorePages(pages:readonly string[]):SavedWorkspace{
 if(!pages.length)throw Error("Archive is missing metadata.");
 const meta=JSON.parse(pages[0]);const messages:Message[]=[];
 for(let i=1;i<pages.length;i++){const rows=JSON.parse(pages[i]);if(!Array.isArray(rows)||rows.length>500)throw Error("Invalid message page.");for(const row of rows)messages.push(row);}
 return {...meta,messages};
}
