export const styles=["sparkle","cat","bear","rabbit","flower","planet","heart","initials"] as const;
// Keep existing stored identifiers stable; labels describe the new people illustrations.
export const avatarOptions=[
 {id:"sparkle",label:"Curly hair"},{id:"cat",label:"Braids"},{id:"bear",label:"Fade"},{id:"rabbit",label:"Bob"},{id:"flower",label:"High bun"},{id:"planet",label:"Waves and glasses"},{id:"heart",label:"Short hair"},{id:"initials",label:"Initials"}
] as const;
export const colors=["lavender","blue","mint","peach","rose","gold"] as const;
export type ProfileAppearance={username:string;display_name:string;avatar_style:string;avatar_color:string};
export function validProfile(value:ProfileAppearance){return /^[A-Za-z0-9_]{3,24}$/.test(value.username)&&value.display_name.trim().length>=1&&value.display_name.trim().length<=60&&styles.some(v=>v===value.avatar_style)&&colors.some(v=>v===value.avatar_color);}
