import {avatarOptions,type ProfileAppearance} from "@/lib/profile";
type Portrait={skin:string;shadow:string;hair:string;shirt:string;bg:string;cut:"curls"|"braids"|"bob"|"fade"|"waves"|"bun"|"short";glasses?:boolean};
const portraits:Record<string,Portrait>={
 sparkle:{skin:"#925534",shadow:"#734026",hair:"#251C20",shirt:"#E5A568",bg:"#F4E4D4",cut:"curls"},
 cat:{skin:"#C58A60",shadow:"#A76742",hair:"#2C2123",shirt:"#628D86",bg:"#DCEBE6",cut:"braids"},
 bear:{skin:"#714331",shadow:"#533022",hair:"#211B1D",shirt:"#456D91",bg:"#E0E8F2",cut:"fade"},
 rabbit:{skin:"#F0BC94",shadow:"#D59773",hair:"#734436",shirt:"#B46170",bg:"#F2E0E3",cut:"bob"},
 flower:{skin:"#B9774C",shadow:"#925635",hair:"#2B211F",shirt:"#718B55",bg:"#E8EBD9",cut:"bun"},
 planet:{skin:"#E1AA79",shadow:"#C18458",hair:"#3B2925",shirt:"#5C7E9E",bg:"#DFE8EE",cut:"waves",glasses:true},
 heart:{skin:"#E8C2A3",shadow:"#BF8E70",hair:"#9B633B",shirt:"#A36D52",bg:"#EFE5D7",cut:"short"}
};
function Hair({p}:{p:Portrait}){
 if(p.cut==="curls")return <g fill={p.hair}>{[[31,35,11],[38,24,12],[51,19,12],[65,22,11],[77,32,10],[80,43,8],[26,47,8],[45,33,11],[64,34,13]].map(([cx,cy,r],i)=><circle key={i} cx={cx} cy={cy} r={r}/>)}</g>;
 if(p.cut==="braids")return <g fill={p.hair}><path d="M29 53Q17 9 54 14Q92 11 81 55L72 42Q53 34 49 22Q42 37 31 45Z"/>{[26,32,74,80].map((x,i)=><path key={x} d={`M${x} 37 Q${x-6} 59 ${x} 79 T${x-2} 98`} fill="none" stroke={p.hair} strokeWidth={i===0||i===3?7:6} strokeLinecap="round"/>)}</g>;
 if(p.cut==="bob")return <path fill={p.hair} d="M26 61Q17 30 34 19Q49 8 67 16Q86 21 85 45L89 77Q79 87 72 77L75 43Q54 40 45 26Q43 43 29 49L33 77Q21 83 18 73Z"/>;
 if(p.cut==="bun")return <g fill={p.hair}><circle cx="58" cy="12" r="12"/><path d="M28 46Q22 20 44 17Q78 9 82 36L77 49L73 38Q49 36 43 25Q38 39 28 46Z"/></g>;
 if(p.cut==="fade")return <path fill={p.hair} d="M28 44Q24 19 48 16Q78 12 80 35L76 44L72 32Q50 25 34 35L31 46Z"/>;
 if(p.cut==="waves")return <path fill={p.hair} d="M28 48Q18 30 32 20Q39 10 53 17Q65 6 78 21Q90 26 81 47L75 48L70 33Q55 39 46 26Q38 39 31 42Z"/>;
 return <path fill={p.hair} d="M28 48Q18 20 43 15Q68 8 78 25Q84 31 78 47L74 37Q56 38 43 25Q39 38 31 43Z"/>;
}
export function ProfileAvatar({profile,small=false}:{profile:ProfileAppearance;small?:boolean}){
 const p=portraits[profile.avatar_style]??portraits.sparkle;
 const initials=profile.display_name.trim().split(/\s+/).slice(0,2).map(x=>x.slice(0,1).toUpperCase()).join("")||"B";
 const size=small?"size-8":"size-20";
 if(profile.avatar_style==="initials")return <span aria-hidden="true" className={`grid ${size} shrink-0 place-items-center rounded-full bg-neutral-200 font-semibold text-neutral-700 dark:bg-neutral-700 dark:text-neutral-100 ${small?"text-xs":"text-2xl"}`}>{initials}</span>;
 return <svg aria-hidden="true" focusable="false" viewBox="0 0 108 108" className={`${size} shrink-0 overflow-hidden rounded-full`} data-avatar={avatarOptions.find(a=>a.id===profile.avatar_style)?.label??"Curly hair"}>
  <rect width="108" height="108" fill={p.bg}/>
  {(p.cut==="braids"||p.cut==="bob")&&<path d="M27 34Q28 12 54 13Q81 13 82 36L88 86H20Z" fill={p.hair}/>}
  <path d="M9 108Q11 87 39 81L69 81Q97 87 99 108Z" fill={p.shirt}/>
  <path d="M44 70H64V84Q54 93 44 84Z" fill={p.shadow}/>
  <ellipse cx="29" cy="55" rx="5.5" ry="7" fill={p.skin}/><ellipse cx="79" cy="55" rx="5.5" ry="7" fill={p.skin}/>
  <path d="M30 41Q30 23 54 23Q78 23 78 43V57Q76 76 54 80Q32 76 30 57Z" fill={p.skin}/>
  <Hair p={p}/>
  <path d="M37 47Q42 44 47 47M61 47Q66 44 71 47" stroke={p.hair} strokeWidth="1.6" fill="none" strokeLinecap="round"/>
  <ellipse cx="43" cy="53" rx="2" ry="2.6" fill="#292321"/><ellipse cx="65" cy="53" rx="2" ry="2.6" fill="#292321"/>
  <path d="M54 55L52 61Q54 62 56 61" stroke={p.shadow} strokeWidth="1.4" fill="none" strokeLinecap="round"/>
  <path d="M47 66Q54 71 61 66" stroke="#713F36" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
  {p.glasses&&<g stroke="#3C3634" strokeWidth="2" fill="none"><rect x="34" y="47" width="18" height="13" rx="5"/><rect x="56" y="47" width="18" height="13" rx="5"/><path d="M52 51H56M30 50L34 51M74 51L78 50"/></g>}
  <path d="M39 82Q54 97 69 82" fill="none" stroke="#FFFFFF" strokeOpacity=".42" strokeWidth="2"/>
 </svg>;
}
