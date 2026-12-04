// Per-instance abuse protection, shared by assistant and native replies. Not a global billing quota.
const recent=new Map<string,{start:number;count:number}>();
export function allowAIRequest(owner:string,now=Date.now()){
 for(const [id,v] of recent)if(now-v.start>=60000)recent.delete(id);
 const current=recent.get(owner);
 if(current){if(current.count>=15)return false;current.count++;return true;}
 if(recent.size>=1000)return false;
 recent.set(owner,{start:now,count:1});return true;
}
