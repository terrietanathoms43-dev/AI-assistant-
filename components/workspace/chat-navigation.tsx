import Link from "next/link";
export function ChatNavigation({active}:{active:"chats"|"topics"}){
 const links=[{id:"chats",label:"All chats",href:"/conversations"},{id:"topics",label:"Topics",href:"/topics"}] as const;
 return <nav aria-label="Conversation views" className="mb-6 flex gap-5 border-b">{links.map(l=><Link href={l.href} key={l.id} aria-current={active===l.id?"page":undefined} className={"inline-flex min-h-11 items-center border-b-2 px-1 text-sm font-medium "+(active===l.id?"border-primary text-link":"border-transparent text-muted-foreground hover:text-foreground")}>{l.label}</Link>)}</nav>;
}
