import {getCharacter} from "./avatar-catalog.ts";
export const styles=["sparkle","cat","bear","rabbit","flower","planet","heart","initials"] as const;
// Keep existing stored identifiers stable; labels describe the new people illustrations.
export const avatarOptions=[
 {id:"sparkle",label:"Curly hair"},{id:"cat",label:"Braids"},{id:"bear",label:"Fade"},{id:"rabbit",label:"Bob"},{id:"flower",label:"High bun"},{id:"planet",label:"Waves and glasses"},{id:"heart",label:"Short hair"},{id:"initials",label:"Initials"}
] as const;
export const colors=["lavender","blue","mint","peach","rose","gold"] as const;
export type ProfileAppearance={username:string;display_name:string;avatar_style:string;avatar_color:string;avatar_variant?:string|null;avatar_photo?:string|null};
export function validProfile(value:ProfileAppearance){return /^[A-Za-z0-9_]{3,24}$/.test(value.username)&&value.display_name.trim().length>=1&&value.display_name.trim().length<=60&&styles.some(v=>v===value.avatar_style)&&colors.some(v=>v===value.avatar_color)&&validVariant(value.avatar_variant)&&validPhoto(value.avatar_photo);}

export const skinTones=[{id:"fair",label:"Fair",skin:"#FFE2CC",shade:"#E9AA89"},{id:"light",label:"Light",skin:"#F4C59C",shade:"#D99A72"},{id:"medium",label:"Medium",skin:"#DBA17C",shade:"#B97A55"},{id:"tan",label:"Tan",skin:"#C2875C",shade:"#99603E"},{id:"brown",label:"Brown",skin:"#995C3D",shade:"#75412C"},{id:"deep",label:"Deep",skin:"#694032",shade:"#4E2B24"}] as const;
export const collections={female:[{id:"puff",label:"Cloud puff"},{id:"pigtails",label:"Double puffs"},{id:"braids",label:"Box braids"},{id:"locs",label:"Lovely locs"},{id:"bob",label:"Sweet bob"},{id:"long",label:"Long waves"},{id:"bun",label:"Little bun"},{id:"curly",label:"Soft curls"}],male:[{id:"fade",label:"Fresh fade"},{id:"waves",label:"360 waves"},{id:"afro",label:"Fluffy afro"},{id:"twists",label:"Twists"},{id:"locs",label:"Short locs"},{id:"cornrows",label:"Cornrows"},{id:"sidepart",label:"Side part"},{id:"curly",label:"Curly top"}]} as const;
export type Collection=keyof typeof collections;
export function validVariant(value:unknown){if(value==null||value==="")return true;if(typeof value!=="string")return false;if(getCharacter(value))return true;const [group,style,tone,...rest]=value.split(":");return !rest.length&&(group==="female"||group==="male")&&collections[group].some(v=>v.id===style)&&skinTones.some(v=>v.id===tone);}
export function validPhoto(value:unknown){if(value==null||value==="")return true;return typeof value==="string"&&value.length<=220000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value)&&(value.length-"data:image/jpeg;base64,".length)%4===0;}
const legacy:Record<string,string>={sparkle:"female:puff:brown",cat:"female:braids:tan",bear:"male:fade:deep",rabbit:"female:bob:light",flower:"female:bun:tan",planet:"male:curly:medium",heart:"male:sidepart:fair"};
export function portraitVariant(p:ProfileAppearance){return p.avatar_variant&&validVariant(p.avatar_variant)?p.avatar_variant:legacy[p.avatar_style]??"female:puff:medium";}
