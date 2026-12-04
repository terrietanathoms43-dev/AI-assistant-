import Image from "next/image";
import {getCharacter} from "@/lib/avatar-catalog";
import {portraitVariant,skinTones,validPhoto,type ProfileAppearance} from "@/lib/profile";
const palettes=[["#FBE1D8","#F397A8"],["#DFEDE7","#70B6A4"],["#F3E4F8","#B796D8"],["#FDEBBF","#E8A65F"],["#E0ECFC","#83A6D9"],["#FBE3E8","#DA849A"],["#E6EBD5","#93A86F"],["#F2E5D9","#CBA184"]];
const styles=["puff","pigtails","braids","locs","bob","long","bun","curly","fade","waves","afro","twists","cornrows","sidepart"];
function Fluff({x,y,r,hair}:{x:number;y:number;r:number;hair:string}){return <g fill={hair} stroke="#392B35" strokeWidth=".6">{Array.from({length:9},(_,i)=>{const a=i*Math.PI*2/9;return <circle key={i} cx={x+Math.cos(a)*r*.57} cy={y+Math.sin(a)*r*.57} r={r*.47}/>;})}<circle cx={x} cy={y} r={r*.65}/></g>;}
function Hair({style,hair,female}:{style:string;hair:string;female:boolean}){
 const base=<path d="M25 49Q16 19 39 15Q60 2 80 19Q96 28 87 50L80 46Q76 30 59 27Q46 40 30 43Z" fill={hair}/>;
 if(style==="puff"||style==="pigtails"||style==="afro")return <g>{style==="puff"?<Fluff x={58} y={20} r={23} hair={hair}/>:style==="pigtails"?<><Fluff x={21} y={28} r={17} hair={hair}/><Fluff x={91} y={28} r={17} hair={hair}/><circle cx="30" cy="35" r="4" fill="#F49CB5"/><circle cx="82" cy="35" r="4" fill="#F49CB5"/></>:<><Fluff x={38} y={30} r={23} hair={hair}/><Fluff x={73} y={30} r={23} hair={hair}/><Fluff x={56} y={19} r={23} hair={hair}/></>}{base}</g>;
 if(["braids","locs","twists","cornrows"].includes(style))return <g>{base}{[30,40,50,60,70,80].map((x,i)=><path key={x} d={female?`M${x} 27 Q${x+(i<3?-12:12)} 52 ${x+(i<3?-12:12)} 82`:`M${x} 24Q${x-6} 31 ${x+2} 43`} fill="none" stroke={hair} strokeWidth={style==="locs"?8:6} strokeLinecap="round" strokeDasharray={style==="braids"?"3 1":undefined}/>)}{female&&[19,28,85,94].map((x,i)=><circle key={x} cx={x} cy={76+i%2*7} r="3" fill={i%2?"#F5CC78":"#E8A5C0"}/>)}</g>;
 if(style==="bun")return <g><circle cx="58" cy="12" r="14" fill={hair}/><path d="M46 19Q57 25 70 19" stroke="#F7C7AC" strokeWidth="3" fill="none"/>{base}</g>;
 if(["bob","long","sidepart"].includes(style))return <g>{base}<path d={style==="sidepart"?"M26 42Q20 18 46 13Q73 6 88 30Q65 20 50 35Q40 44 26 42Z":"M26 47Q22 15 54 15Q84 14 90 42Q70 38 55 26Q47 43 26 47Z"} fill={hair}/>{style!=="sidepart"&&<path d="M73 33l9 5" stroke="#FFD580" strokeWidth="3" strokeLinecap="round"/>}</g>;
 if(style==="fade"||style==="waves")return <g><path d="M26 42Q21 15 55 13Q86 13 86 42L77 34Q55 26 34 35Z" fill={hair}/>{style==="waves"&&[18,24,30].map(y=><path key={y} d={`M36 ${y+6}Q54 ${y-4} 75 ${y+5}`} stroke="#8A726E" strokeWidth="1.4" fill="none" strokeLinecap="round"/>)}</g>;
 return <g>{base}{[30,42,54,66,78].map((x,i)=><circle key={x} cx={x} cy={29+(i%2)*4} r={11+(i%2)*2} fill={hair} stroke="#42323C" strokeWidth=".7"/>)}</g>;
}
export function ProfileAvatar({profile,small=false}:{profile:ProfileAppearance;small?:boolean}){
 const size=small?"size-8":"size-24",cls=size+" shrink-0 overflow-hidden rounded-full";
 if(profile.avatar_photo&&validPhoto(profile.avatar_photo))return <Image unoptimized src={profile.avatar_photo} alt="" width={256} height={256} className={cls+" object-cover"}/>;
 const initials=profile.display_name.trim().split(/\s+/).slice(0,2).map(x=>x.slice(0,1).toUpperCase()).join("")||"B";
 if(profile.avatar_style==="initials"&&!profile.avatar_variant)return <span aria-hidden="true" className={"grid "+cls+" place-items-center bg-neutral-200 font-semibold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-100"}>{initials}</span>;
 const character=getCharacter(profile.avatar_variant);
 if(character)return <Image unoptimized src={"/avatars/"+character.id+".svg"} alt="" width={112} height={112} className={cls}/>;
 const [gender,style,tone]=portraitVariant(profile).split(":"),female=gender==="female",skin=skinTones.find(t=>t.id===tone)??skinTones[2],idx=Math.max(0,styles.indexOf(style)),[bg,shirt]=palettes[idx%palettes.length];
 const hair=tone==="fair"&&["bob","long","sidepart"].includes(style)?"#A56943":tone==="light"?"#604034":"#362731";
 return <svg aria-hidden="true" focusable="false" viewBox="0 0 112 112" className={cls}><rect width="112" height="112" fill={bg}/><circle cx="56" cy="56" r="45" fill="#FFFFFF" opacity=".34"/>
 <g fill="#FFFFFF" opacity=".9"><path d="M13 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><path d="M99 33l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/><circle cx="96" cy="12" r="2.5"/><circle cx="15" cy="75" r="2.5"/></g>
 {female&&["long","bob","braids","locs"].includes(style)&&<path d={style==="bob"?"M24 42Q19 14 56 13Q94 12 90 44L93 78Q56 87 19 78Z":"M24 42Q19 14 56 13Q94 12 90 44L98 94H14Z"} fill={hair}/>}
 <path d="M14 112Q15 91 40 86H72Q97 91 98 112Z" fill={shirt}/><path d="M46 78H66V90Q56 99 46 90Z" fill={skin.shade}/>
 <ellipse cx="27" cy="62" rx="7" ry="9" fill={skin.skin}/><ellipse cx="85" cy="62" rx="7" ry="9" fill={skin.skin}/>
 <path d="M28 42Q28 20 56 20Q84 20 84 43V63Q82 83 56 86Q30 83 28 63Z" fill={skin.skin} stroke={skin.shade} strokeWidth=".8"/><Hair style={style} hair={hair} female={female}/>
 <path d="M35 49Q42 45 48 49M64 49Q70 45 77 49" stroke={hair} strokeWidth="2" fill="none" strokeLinecap="round"/>
 {[42,70].map(x=><g key={x}><ellipse cx={x} cy="57" rx="6.1" ry="7.7" fill="#372C38"/><circle cx={x-1.9} cy="54.5" r="2.4" fill="white"/><circle cx={x+2.1} cy="60" r="1.2" fill="#FFFFFF" opacity=".9"/></g>)}
 {female&&<path d="M36 51l-3-3M76 51l3-3" stroke={hair} strokeWidth="1.7" strokeLinecap="round"/>}
 <ellipse cx="34" cy="67" rx="6" ry="3.5" fill="#E98891" opacity=".59"/><ellipse cx="78" cy="67" rx="6" ry="3.5" fill="#E98891" opacity=".59"/>
 <path d="M53 63Q56 65 59 63" stroke={skin.shade} strokeWidth="1.5" fill="none" strokeLinecap="round"/>
 <path d="M48 71Q56 75 64 71Q62 80 56 80Q50 80 48 71Z" fill="#8D444E"/><path d="M51 72Q56 74 61 72" stroke="#FFF5E8" strokeWidth="2.5" strokeLinecap="round"/>
 {female&&<g fill="#F9D47F"><circle cx="26" cy="69" r="2.5"/><circle cx="86" cy="69" r="2.5"/></g>}
 {!female&&style==="sidepart"&&<g stroke="#66506A" strokeWidth="2" fill="none"><rect x="33" y="49" width="19" height="17" rx="6"/><rect x="60" y="49" width="19" height="17" rx="6"/><path d="M52 56H60"/></g>}
 <path d="M40 89Q56 101 72 89" stroke="#FFFFFF" strokeOpacity=".65" strokeWidth="2.3" fill="none"/><path d="M56 104c-6-6-12 1 0 7 12-6 6-13 0-7" fill="#FFF" opacity=".8"/></svg>;
}
