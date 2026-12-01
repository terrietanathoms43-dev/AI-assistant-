import type {ReactNode} from "react";
import {BubbleMascot} from "@/components/shell/brand-mark";
import {LaptopGirl,RobotArt,CloudArt} from "@/components/workspace/welcome-art";
export function PageHeader({title,description,action}: {title:string;description?:string;action?:ReactNode}){
 const art=title==="Connections"?<RobotArt className="w-20 sm:w-28"/>:title==="Settings"||title==="Download Bubbli"?<LaptopGirl className="w-24 sm:w-36"/>:title==="Chats"?<CloudArt className="w-20 sm:w-24"/>:<BubbleMascot className="size-12 shrink-0 md:size-14"/>;
 return <header className="bubbli-paper mb-6 flex flex-wrap items-start justify-between gap-3 rounded-xl border bg-card p-4 md:p-5"><div className="min-w-0 flex-1"><h1 className="text-xl font-semibold md:text-2xl">{title}</h1>{description&&<p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground">{description}</p>}</div>{action??art}</header>;
}
