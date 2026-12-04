import {Sparkles,Cat,PawPrint,Rabbit,Flower2,Orbit,Heart} from "lucide-react";
import type {ProfileAppearance} from "@/lib/profile";
const icons={sparkle:Sparkles,cat:Cat,bear:PawPrint,rabbit:Rabbit,flower:Flower2,planet:Orbit,heart:Heart};
const tones:Record<string,string>={lavender:"bg-[#E6D7FC] text-[#59349E]",blue:"bg-[#D4E8FF] text-[#164D8D]",mint:"bg-[#CDEFE3] text-[#205E4B]",peach:"bg-[#FFE1C8] text-[#934620]",rose:"bg-[#FBD6E5] text-[#963A64]",gold:"bg-[#FFEDB0] text-[#765200]"};
export function ProfileAvatar({profile,small=false}:{profile:ProfileAppearance;small?:boolean}){
 const Icon=icons[profile.avatar_style as keyof typeof icons]||Sparkles;
 const initials=profile.display_name.trim().split(/\s+/).slice(0,2).map(x=>x.slice(0,1).toUpperCase()).join("")||"B";
 return <span aria-hidden="true" className={"grid shrink-0 place-items-center rounded-full "+(small?"size-8 text-xs":"size-20 text-2xl")+" font-bold "+(tones[profile.avatar_color]||tones.lavender)}>{profile.avatar_style==="initials"?initials:<Icon className={small?"size-5":"size-10"} strokeWidth={1.8}/>}</span>;
}
