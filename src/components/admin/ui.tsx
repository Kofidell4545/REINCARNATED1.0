import Link from "next/link";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/* Admin UI kit: sharp, hairline, dense. Shared by every admin screen. */

export function AdminPage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("px-4 py-8 sm:px-8 lg:px-12", className)}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  actions,
  back,
}: {
  eyebrow?: string;
  title: string;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
      <div>
        {back && (
          <Link href={back.href} className="eyebrow link-sharp mb-3 inline-block text-stone">
            ← {back.label}
          </Link>
        )}
        {eyebrow && <span className="eyebrow block text-stone">{eyebrow}</span>}
        <h1 className="display mt-2 text-5xl sm:text-6xl">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

export function Panel({ title, description, children, className, aside }: { title?: string; description?: string; children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <section className={cn("border border-line bg-white/50", className)}>
      {title && (
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="eyebrow">{title}</h2>
            {description && <p className="mt-1 text-sm text-stone">{description}</p>}
          </div>
          {aside}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="eyebrow mb-2 block text-[0.62rem] text-stone">{label}</span>
      {children}
      {hint && !error && <span className="mt-1.5 block text-xs text-stone">{hint}</span>}
      {error && <span className="mt-1.5 block text-xs text-accent">{error}</span>}
    </label>
  );
}

const control =
  "w-full border border-ink/20 bg-paper px-3 text-sm outline-none transition-colors duration-200 placeholder:text-stone/60 focus:border-ink";

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, "h-11", className)} {...props} />;
}

export function TextArea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, "min-h-32 py-3 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(control, "h-11 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2210%22 height=%226%22><path d=%22M0 0l5 6 5-6z%22 fill=%22%230a0a0a%22/></svg>')] bg-[position:right_12px_center] bg-no-repeat pr-8", className)} {...props}>
      {children}
    </select>
  );
}

/** Money input with a GH₵ prefix. */
export function MoneyInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-stone">GH₵</span>
      <TextInput inputMode="decimal" className={cn("pl-12 tabular-nums", className)} {...props} />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group flex w-full items-start justify-between gap-4 py-3 text-left"
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-stone">{description}</span>}
      </span>
      <span
        className={cn(
          "relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center border transition-colors duration-200",
          checked ? "border-ink bg-ink" : "border-ink/30 bg-paper",
        )}
      >
        <span
          className={cn(
            "absolute size-3 transition-all duration-200 ease-sharp",
            checked ? "left-[19px] bg-paper" : "left-[3px] bg-ink/40",
          )}
        />
      </span>
    </button>
  );
}

const badgeTones = {
  neutral: "border-ink/20 text-ink/70",
  dark: "border-ink bg-ink text-paper",
  green: "border-emerald-700/30 bg-emerald-50 text-emerald-800",
  amber: "border-amber-700/30 bg-amber-50 text-amber-800",
  red: "border-accent/30 bg-red-50 text-accent",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-5 items-center border px-1.5 text-[0.6rem] font-medium tracking-[0.14em] uppercase", badgeTones[tone])}>
      {children}
    </span>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center border border-dashed border-ink/20 px-6 py-20 text-center">
      <p className="display text-4xl">{title}</p>
      {body && <p className="mt-3 max-w-sm text-sm text-stone">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
