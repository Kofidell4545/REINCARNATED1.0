"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/cn";

/** Small on/off switch that calls a server action and refreshes the page. */
export function ActiveSwitch({ active, label, action }: { active: boolean; label: string; action: (next: boolean) => Promise<unknown> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={label}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await action(!active);
          router.refresh();
        })
      }
      className={cn("relative inline-flex h-5 w-9 shrink-0 items-center border transition-colors", active ? "border-ink bg-ink" : "border-ink/30 bg-paper", pending && "opacity-50")}
    >
      <span className={cn("absolute size-3 transition-all duration-200", active ? "left-[19px] bg-paper" : "left-[3px] bg-ink/40")} />
    </button>
  );
}
