// Account mode remains an explicit deployment setting. Production profiles can be enabled without changing the existing device workspace.
export const accountMode=process.env.CONTEXTBRIDGE_MODE==="account";
export const profileMode=process.env.BUBBLI_PROFILES_ENABLED==="true"||accountMode;
export function authConfig(){
 const url=process.env.BUBBLI_AUTH_URL||process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.BUBBLI_AUTH_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)throw Error("Account configuration unavailable.");
 return {url,key};
}
