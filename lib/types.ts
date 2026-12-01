export type Message = {id:string; conversation:string; sender:string; body:string; time:string; source:"demo"|"excerpt"; chatId?:string; imported?:boolean};
export type Commitment = {id:string; title:string; detail:string; sourceId:string; due:string; status:"review"|"open"|"done"|"dismissed"};
export type Topic = {id:string; name:string; query:string; following:boolean};

export type SelectedChat = {id:string; label:string; kind:"individual"|"group"};
