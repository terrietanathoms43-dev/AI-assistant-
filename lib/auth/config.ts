// Account mode is explicit; a missing credential must never fall back to demo.
export const accountMode = process.env.CONTEXTBRIDGE_MODE === "account";
export function authConfig() {
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key) throw new Error("Account mode requires Supabase configuration.");
 return {url,key};
}
