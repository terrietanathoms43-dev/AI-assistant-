export const styles=["sparkle","cat","bear","rabbit","flower","planet","heart","initials"] as const;
export const colors=["lavender","blue","mint","peach","rose","gold"] as const;
export type ProfileAppearance={username:string;display_name:string;avatar_style:string;avatar_color:string};
export function validProfile(value:ProfileAppearance){return /^[A-Za-z0-9_]{3,24}$/.test(value.username)&&value.display_name.trim().length>=1&&value.display_name.trim().length<=60&&styles.some(v=>v===value.avatar_style)&&colors.some(v=>v===value.avatar_color);}
