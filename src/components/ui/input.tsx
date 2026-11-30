import { cn } from "@/lib/cn";
import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string };

export function Input({ label, id, className, ...props }: Props) {
  const inputId = id ?? props.name;
  return (
    <label htmlFor={inputId} className="block">
      <span className="eyebrow mb-2 block text-stone">{label}</span>
      <input
        id={inputId}
        className={cn(
          "h-12 w-full border-0 border-b border-ink/30 bg-transparent px-0 text-base outline-none",
          "placeholder:text-stone/60 transition-colors duration-300 ease-sharp focus:border-ink",
          className,
        )}
        {...props}
      />
    </label>
  );
}
