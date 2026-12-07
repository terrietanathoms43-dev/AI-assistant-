import type { ButtonHTMLAttributes } from "react";
export const primaryClass="bubbli-action inline-flex min-h-12 sm:min-h-9 items-center justify-center gap-2 rounded-full bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90 active:opacity-80 disabled:opacity-50";
export const secondaryClass="bubbli-secondary-action inline-flex min-h-11 sm:min-h-9 items-center justify-center gap-2 rounded-full border bg-card px-3 py-2 text-sm font-medium transition-colors hover:bg-accent active:bg-accent disabled:opacity-50";
export function Button({variant="secondary",className="",type="button",...props}: ButtonHTMLAttributes<HTMLButtonElement> & {variant?:"primary"|"secondary"}) {
 return <button {...props} type={type} className={(variant==="primary"?primaryClass:secondaryClass)+" "+className}/>;
}
