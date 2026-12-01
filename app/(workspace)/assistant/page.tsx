import {Assistant} from "@/components/workspace/assistant";
export default async function Page({searchParams}:{searchParams:Promise<{recap?:string}>}){const params=await searchParams;const recap=params.recap==="1";return <><h1 className="sr-only">Assistant</h1><Assistant key={recap?"recap":"chat"} initialQuery={recap?"Give me a recap of my shared conversations.":""}/></>;}
