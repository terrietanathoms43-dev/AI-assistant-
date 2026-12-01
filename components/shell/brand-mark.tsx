// Bubbli mascot. Decorative and token-driven.
export function BubbleMascot({className="size-9"}:{className?:string}){
 return <svg aria-hidden="true" focusable="false" viewBox="0 0 64 64" className={className}>
 <path d="M7 28C7 15 19 9 33 9s24 7 24 20-11 20-24 20h-8L12 57l3-14C10 39 7 34 7 28Z" fill="var(--card)" stroke="var(--violet-ink)" strokeWidth="3" strokeLinejoin="round"/>
 <g fill="none" stroke="var(--violet-ink)" strokeWidth="2.8" strokeLinecap="round"><path d="m19 27 4-2 4 2M38 27h.1M27 35q6 7 12-1"/></g>
 <ellipse cx="19" cy="34" rx="4" ry="2.2" fill="var(--blush-ink)" opacity=".48"/><ellipse cx="46" cy="34" rx="4" ry="2.2" fill="var(--blush-ink)" opacity=".48"/>
 <path d="M54 4v8m-4-4h8" stroke="var(--butter-ink)" strokeWidth="1.8" strokeLinecap="round"/>
 </svg>;
}
export function BrandMark(){return <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-soft" aria-hidden="true"><BubbleMascot className="size-8"/></span>;}
