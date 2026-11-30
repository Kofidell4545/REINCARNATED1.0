"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** "Dropping in 02d 14h 08m 31s", or "Live now" once the date has passed. */
export function DropCountdown({ dropAt, className }: { dropAt: string; className?: string }) {
  const target = new Date(dropAt).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (now == null) return <div className={cn("h-10", className)} />;
  const ms = target - now;
  if (ms <= 0) {
    return (
      <span className={cn("eyebrow inline-flex items-center gap-2", className)}>
        <span className="size-2 animate-pulse rounded-full bg-accent" /> Live now
      </span>
    );
  }
  const s = Math.floor(ms / 1000);
  const parts = [
    [Math.floor(s / 86400), "d"],
    [Math.floor((s % 86400) / 3600), "h"],
    [Math.floor((s % 3600) / 60), "m"],
    [s % 60, "s"],
  ] as const;
  return (
    <div className={cn("flex items-end gap-4", className)} aria-label="Time until drop">
      <span className="eyebrow mb-1">Dropping in</span>
      {parts.map(([n, u]) => (
        <span key={u} className="font-condensed text-4xl font-semibold tabular-nums">
          {String(n).padStart(2, "0")}
          <span className="ml-0.5 text-base font-normal opacity-60">{u}</span>
        </span>
      ))}
    </div>
  );
}
