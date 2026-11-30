import { cn } from "@/lib/cn";
import type { ButtonHTMLAttributes } from "react";

type Variant = "solid" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  solid: "bg-ink text-paper border border-ink hover:bg-transparent hover:text-ink",
  outline: "bg-transparent text-ink border border-ink hover:bg-ink hover:text-paper",
  ghost: "bg-transparent text-ink border border-transparent hover:border-ink",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[0.65rem]",
  md: "h-12 px-7 text-[0.7rem]",
  lg: "h-14 px-10 text-xs",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

export function buttonClasses(variant: Variant = "solid", size: Size = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center gap-3 font-medium uppercase tracking-editorial",
    "transition-colors duration-300 ease-sharp",
    "focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-ink",
    "disabled:pointer-events-none disabled:opacity-40",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({ variant, size, className, ...props }: ButtonProps) {
  return <button className={buttonClasses(variant, size, className)} {...props} />;
}
