import {listSampleChats,searchSampleChats,readSampleChat} from "@/lib/agent-context";
export function GET(request:Request){
 const url=new URL(request.url);
 const query=url.searchParams.get("query"),name=url.searchParams.get("name");
 const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
 if((query!==null&&name!==null)||[query,name].some(v=>v!==null&&(!v.trim()||v.length>200)))return Response.json({error:"Choose one valid query or conversation name."},{status:400,headers});
 return Response.json(query!==null?searchSampleChats(query):name!==null?readSampleChat(name):listSampleChats(),{headers});
}
