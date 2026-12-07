"use client";
import {useEffect,useRef,type ReactNode} from "react";
import {X} from "lucide-react";
export function ActionSheet({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const dialog=useRef<HTMLDialogElement>(null);
 const start=useRef<number|null>(null);
 useEffect(()=>{const el=dialog.current;if(!el)return;el.showModal();return()=>{if(el.open)el.close();};},[]);
 return <dialog ref={dialog} aria-label={title} className="bubbli-action-sheet fixed inset-0 m-auto max-h-[85dvh] max-w-none overflow-y-auto rounded-2xl border bg-card p-0 text-foreground backdrop:bg-black/45" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();}}}>
  <div className="bubbli-sheet-handle mx-auto hidden h-5 w-20 items-center justify-center md:hidden" aria-hidden="true" onPointerDown={e=>{if(e.pointerType!=="touch")return;start.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId);}} onPointerUp={e=>{if(start.current!==null&&e.clientY-start.current>48)onClose();start.current=null;}} onPointerCancel={()=>{start.current=null;}}><span className="h-1 w-9 rounded-full bg-muted-foreground/45"/></div>
  <header className="flex items-center justify-between gap-2 border-b px-4 py-1"><h2 className="text-base font-semibold">{title}</h2><button type="button" aria-label={"Close "+title.toLowerCase()} onClick={onClose} className="bubbli-native-icon grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent"><X className="size-5" aria-hidden/></button></header>
  <section aria-label={title} className="grid gap-2 p-3">{children}</section>
 </dialog>;
}
