"use client";
import Link from "next/link";
import {Bot,Sparkles,Plug,Sun,CheckCircle2,Copy,ExternalLink} from "lucide-react";
import {useState,useRef} from "react";
import {Panel} from "@/components/panel";
import {Button,secondaryClass} from "@/components/ui/button";
const agents=[
 {id:"chatgpt",name:"ChatGPT",description:"Ask questions using conversation context.",icon:Bot,guide:"https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",launch:"https://chatgpt.com/",instruction:"If custom MCP plugins are available for your account, create a plugin and enter the server URL below. Review the tools and enable it in a chat."},
 {id:"claude",name:"Claude",description:"Explore conversations and longer discussions.",icon:Sun,guide:"https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",launch:"https://claude.ai/",instruction:"Open your connector settings, choose Add custom connector, and enter the MCP server URL. Availability depends on your account and workspace."},
 {id:"gemini",name:"Gemini",description:"Use context in compatible Gemini agents.",icon:Sparkles,guide:"https://ai.google.dev/gemini-api/docs",launch:"https://ai.google.dev/",instruction:"Use a Gemini developer client or agent that supports remote MCP. Add the server URL as a tool. The ordinary Gemini chat is not automatically connected."},
 {id:"other",name:"Other agents",description:"Connect an MCP or HTTP-capable agent.",icon:Plug,guide:"https://modelcontextprotocol.io/",launch:null,instruction:"Register the MCP endpoint in your agent's tool configuration, or use the REST endpoint to retrieve the sample catalog and search results."}
] as const;
type TestResult={state:"idle"|"running"|"passed"|"failed";text:string};
export function Connections(){
 const [active,setActive]=useState<string|null>(null);
 const [status,setStatus]=useState("");
 const [test,setTest]=useState<TestResult>({state:"idle",text:""});
 const generation=useRef(0);
 const endpoint="https://ai-assistant-mu-lyart.vercel.app/api/mcp-demo";
 const rest="https://ai-assistant-mu-lyart.vercel.app/api/agent-demo";
 async function copy(value:string,label:string){
  try{await navigator.clipboard.writeText(value);setStatus(label+" copied.");}catch{setStatus("Copy unavailable. Select the URL and copy it yourself.");}
 }
 async function check(){
  const current=++generation.current;setTest({state:"running",text:"Checking the server and reading sample conversations…"});
  async function rpc(method:string,params:object={}){
   const response=await fetch("/api/mcp-demo",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json, text/event-stream"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error("Connector unavailable");
   const data=await response.json();if(data.error||!data.result)throw Error("Connector error");return data.result;
  }
  try{
   await rpc("initialize",{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"bubbli-check",version:"1"}});
   const catalog=await rpc("tools/list");if(!catalog.tools?.some((t:{name:string})=>t.name==="read_sample_conversation"))throw Error("Missing tool");
   const reply=await rpc("tools/call",{name:"list_sample_conversations",arguments:{}});
   const data=JSON.parse(reply.content[0].text);if(!Array.isArray(data.chats)||!data.chats.length)throw Error("No sample chats");
   const read=await rpc("tools/call",{name:"read_sample_conversation",arguments:{name:data.chats[0].name}});
   const messages=JSON.parse(read.content[0].text).messages;
   if(!Array.isArray(messages)||!messages.length)throw Error("No sample messages");
   if(current===generation.current)setTest({state:"passed",text:"Server check passed. Retrieved "+data.chats.length+" sample chats and read "+messages.length+" messages automatically. External agent installation is not verified."});
  }catch{if(current===generation.current)setTest({state:"failed",text:"The server check failed. Try again. No connection has been confirmed."});}
 }
 return <div className="grid gap-6">
 <Panel title="Conversation sources"><div className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-medium">WhatsApp</p><p className="mt-1 text-sm text-muted-foreground">Import permitted chats locally. Live account sync is not available.</p></div><Link className="text-sm font-medium text-link" href="/conversations">Import chat</Link></div></Panel>
 <Panel title="Connect your AI"><div className="grid gap-3 p-4"><p className="text-sm leading-relaxed text-muted-foreground">Set up a compatible agent once, then let it request conversation context automatically. The current connector reads fictional samples only, not private imported conversations.</p>
 {agents.map(({id,name,description,icon:Icon,guide,launch,instruction})=><div className="bubbli-agent min-w-0 overflow-hidden" key={id}>
 <div className="flex flex-wrap items-center gap-3 p-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-card text-violet-ink"><Icon className="size-6" aria-hidden/></span><div className="min-w-0 flex-1"><p className="font-semibold">{name}</p><p className="text-sm text-muted-foreground">{description}</p><p className="mt-1 text-xs text-muted-foreground">Not connected to private chats</p></div><Button onClick={()=>{generation.current++;setActive(active===id?null:id);setStatus("");setTest({state:"idle",text:""});}} aria-expanded={active===id} aria-controls={"setup-"+id}>{active===id?"Close setup":id==="chatgpt"?"Connect ChatGPT":"Set up"}</Button></div>
 {active===id&&<div id={"setup-"+id} className="grid gap-3 border-t bg-card p-4"><h3 className="text-sm font-semibold">Set up {name}</h3><p className="text-sm leading-relaxed text-muted-foreground">{instruction}</p><label className="grid gap-2 text-sm font-medium">MCP server URL<input readOnly value={endpoint} className="min-h-11 min-w-0 rounded-lg border bg-background px-3 font-mono text-xs" onFocus={e=>e.target.select()}/></label><div className="flex flex-wrap gap-2"><Button onClick={()=>copy(endpoint,"Server URL")}><Copy className="size-4" aria-hidden/>Copy server URL</Button>{launch&&<a className={secondaryClass} href={launch} target="_blank" rel="noreferrer">{id==="chatgpt"?"Open ChatGPT":id==="claude"?"Open Claude":"Open Gemini developer tools"}<ExternalLink className="size-4" aria-hidden/></a>}</div>
 <details className="rounded-lg border p-3"><summary className="cursor-pointer text-sm font-medium">REST API for custom agents</summary><label className="mt-3 grid gap-2 text-sm">Sample context API<input readOnly value={rest} className="min-h-11 min-w-0 rounded-lg border bg-background px-3 font-mono text-xs" onFocus={e=>e.target.select()}/></label><p className="mt-2 text-xs text-muted-foreground">GET lists chats. Add the query parameter to search, or the name parameter to read a conversation. No private data is exposed.</p><Button className="mt-2" onClick={()=>copy(rest,"REST URL")}>Copy REST URL</Button></details>
 <a href={guide} target="_blank" rel="noreferrer" className="text-sm font-medium text-link underline">Official setup guide</a><Button variant="primary" disabled={test.state==="running"} onClick={check} className="justify-self-start">{test.state==="running"?"Checking…":"Test automatic retrieval"}</Button><div aria-live="polite" className="text-sm">{test.state==="passed"&&<CheckCircle2 className="mr-2 inline size-4 text-mint-ink" aria-hidden/>}{test.text||status}</div></div>}
 </div>)}
 </div></Panel>
 <Panel title="Your privacy"><p className="p-4 text-sm leading-relaxed text-muted-foreground">Imported chats currently stay in your local session. Private agent access needs authenticated, scoped and revocable sharing before it can be enabled. No conversation export or copying is needed for the sample connector.</p></Panel>
 </div>;
}
