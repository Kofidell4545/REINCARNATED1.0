import Link from "next/link";
import { Plus } from "lucide-react";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/cn";
import { helpLinks } from "@/lib/site";

/** Layout for help pages: big title, side nav of help pages, content. */
export function InfoPage({ eyebrow, title, intro, current, children }: { eyebrow: string; title: string; intro?: string; current: string; children: React.ReactNode }) {
  return (
    <Container className="pt-32 pb-24 sm:pt-40">
      <span className="eyebrow text-stone">{eyebrow}</span>
      <h1 className="mt-4 font-condensed text-[15vw] leading-[0.85] font-semibold uppercase sm:text-[10vw] lg:text-[7vw]">{title}</h1>
      {intro && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/70">{intro}</p>}
      <div className="mt-16 grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-20">
        <nav aria-label="Help" className="flex gap-2 overflow-x-auto lg:sticky lg:top-24 lg:flex-col lg:self-start">
          {helpLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l.href === current ? "page" : undefined}
              className={cn("eyebrow shrink-0 border-l-2 py-2 pl-4", l.href === current ? "border-ink" : "border-transparent text-stone hover:text-ink")}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="max-w-3xl">{children}</div>
      </div>
    </Container>
  );
}

export function Prose({ children }: { children: React.ReactNode }) {
  return <div className="space-y-10 text-base leading-relaxed text-ink/80 [&_h2]:mb-3 [&_h2]:font-condensed [&_h2]:text-3xl [&_h2]:font-semibold [&_h2]:text-ink [&_h2]:uppercase [&_li]:ml-5 [&_li]:list-disc [&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:space-y-1.5">{children}</div>;
}

export function Faq({ items }: { items: { q: string; a: React.ReactNode }[] }) {
  return (
    <div className="border-t border-ink">
      {items.map((it) => (
        <details key={it.q} className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg font-medium">
            {it.q}
            <Plus className="size-4 shrink-0 transition-transform duration-300 group-open:rotate-45" strokeWidth={1.5} />
          </summary>
          <div className="pb-6 leading-relaxed text-ink/75">{it.a}</div>
        </details>
      ))}
    </div>
  );
}
