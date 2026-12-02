export type Message = {id:string; conversation:string; sender:string; body:string; time:string; source:"demo"|"excerpt"; chatId?:string; imported?:boolean};
export type Topic = {id:string; name:string; query:string; following:boolean};

export type ChatCategory="Work"|"Friends"|"Family"|"Travel"|"Study"|"Community"|"Personal"|"Uncategorized";
export type SelectedChat = {id:string; label:string; kind:"individual"|"group"; category?:ChatCategory;transferId?:string};

export type AssistantTurn={id:string;role:"user"|"assistant";text:string;sourceIds?:string[];draft?:string};
export type AssistantThread={id:string;title:string;turns:AssistantTurn[];scope:string};
