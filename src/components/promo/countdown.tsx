"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    [Math.floor(s / 86400), "d"],
    [Math.floor((s % 86400) / 3600), "h"],
    [Math.floor((s % 3600) / 60), "m"],
    [s % 60, "s"],
  ] as const;
}

/** Live countdown to `to`. Renders nothing until mounted (avoids a server/browser time mismatch). */
export function Countdown({ to, label = "Ends in", className, compact }: { to: string; label?: string; className?: string; compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  if (now == null) return <span className={cn("inline-block", className)} />;
  const ms = new Date(to).getTime() - now;
  if (ms <= 0) return null;
  const p = parts(ms).filter(([n, u], i) => !(i === 0 && n === 0) || u !== "d");
  if (compact) {
    return (
      <span className={cn("tabular-nums", className)}>
        {label} {p.map(([n, u]) => `${String(n).padStart(2, "0")}${u}`).join(" ")}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-end gap-[0.6em]", className)} aria-label={`${label} ${p.map(([n, u]) => `${n}${u}`).join(" ")}`}>
      <span className="mb-[0.35em] text-[0.32em] tracking-[0.25em] uppercase opacity-70">{label}</span>
      {p.map(([n, u]) => (
        <span key={u} className="tabular-nums">
          {String(n).padStart(2, "0")}
          <span className="ml-[0.05em] text-[0.45em] opacity-60">{u}</span>
        </span>
      ))}
    </span>
  );
}
