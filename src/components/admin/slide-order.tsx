"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { moveSlide } from "@/app/admin/_actions/content";

export function SlideOrder({ id, first, last }: { id: string; first: boolean; last: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const move = (d: "up" | "down") =>
    start(async () => {
      await moveSlide(id, d);
      router.refresh();
    });
  return (
    <div className="flex flex-col">
      <button type="button" aria-label="Move up" disabled={pending || first} onClick={() => move("up")} className="text-stone hover:text-ink disabled:opacity-20">
        <ArrowUp className="size-4" />
      </button>
      <button type="button" aria-label="Move down" disabled={pending || last} onClick={() => move("down")} className="text-stone hover:text-ink disabled:opacity-20">
        <ArrowDown className="size-4" />
      </button>
    </div>
  );
}
