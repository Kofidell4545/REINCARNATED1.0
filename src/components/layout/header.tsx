"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { Container } from "@/components/ui/container";
import { cartCount, openBag, useCart } from "@/lib/cart";
import { cn } from "@/lib/cn";
import { helpLinks, primaryNav } from "@/lib/site";

type NavCategory = { name: string; slug: string; count: number };

// The bar floats over the page with mix-blend-difference, so it reads on dark photos and light paper.
// Menus/search render as siblings (not inside the blended bar) so they show in true colours.
export function Header({ categories, socials }: { categories: NavCategory[]; socials: { instagram: string; tiktok: string } }) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const count = cartCount(useCart());
  const scrolled = useScrolled(24);

  useEffect(() => {
    if (!menu && !search) return;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        setSearch(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [menu, search]);

  return (
    <>
      {/* Solid paper bar by default. Over a dark hero (data-dark-hero) and not scrolled: see-through. See globals.css */}
      <header data-scrolled={scrolled} className="site-header fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-500">
        <Container className="grid h-16 grid-cols-[1fr_auto_1fr] items-center">
          <nav className="hidden gap-8 lg:flex" aria-label="Main">
            {primaryNav.map((item) => (
              <Link key={item.href} href={item.href} className="eyebrow link-sharp">
                {item.label}
              </Link>
            ))}
          </nav>
          <button type="button" onClick={() => setMenu(true)} className="eyebrow justify-self-start lg:hidden" aria-expanded={menu} aria-controls="site-menu">
            Menu
          </button>

          <Link href="/" className="flex items-center gap-2 font-serif text-xl tracking-tight whitespace-nowrap sm:text-3xl" aria-label="Reincarnated — home">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static mark, needs no optimisation */}
            <img src="/brand/phoenix-mark-sm.webp" alt="" width={135} height={96} className="header-mark h-7 w-auto sm:h-8" />
            REINCARNATED
          </Link>

          <div className="flex items-center justify-end gap-6 whitespace-nowrap sm:gap-8">
            <Link href="/about" className="eyebrow link-sharp hidden lg:inline-block">
              About
            </Link>
            <button type="button" onClick={() => setSearch(true)} className="eyebrow link-sharp hidden sm:inline-block" aria-label="Search">
              Search
            </button>
            <button type="button" onClick={() => setSearch(true)} className="sm:hidden" aria-label="Search">
              <Search className="size-4" strokeWidth={1.5} />
            </button>
            <Link href="/account" className="eyebrow link-sharp hidden sm:inline-block">
              Account
            </Link>
            <button type="button" onClick={openBag} className="eyebrow link-sharp" aria-label={`Bag, ${count} items`}>
              Bag ({count})
            </button>
          </div>
        </Container>
      </header>

      <MobileMenu open={menu} onClose={() => setMenu(false)} categories={categories} socials={socials} />
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
    </>
  );
}

function useScrolled(threshold: number) {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("scroll", cb, { passive: true });
      return () => window.removeEventListener("scroll", cb);
    },
    () => window.scrollY > threshold,
    () => false,
  );
}

function MobileMenu({ open, onClose, categories, socials }: { open: boolean; onClose: () => void; categories: NavCategory[]; socials: { instagram: string; tiktok: string } }) {
  return (
    <div
      id="site-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      inert={!open}
      className={cn(
        "fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-ink text-paper transition-[clip-path] duration-700 ease-sharp",
        open ? "[clip-path:inset(0_0_0_0)]" : "pointer-events-none [clip-path:inset(0_0_100%_0)]",
      )}
    >
      <Container className="flex h-16 shrink-0 items-center justify-between">
        <span className="eyebrow text-paper/50">Menu</span>
        <button type="button" onClick={onClose} aria-label="Close menu" className="grid size-10 place-items-center">
          <X className="size-5" strokeWidth={1.25} />
        </button>
      </Container>
      <Container className="flex flex-1 flex-col gap-10 py-6">
        <nav aria-label="Main">
          {[...primaryNav, { label: "About", href: "/about" }].map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                "flex items-baseline justify-between border-b border-paper/10 py-3 font-condensed text-5xl font-semibold uppercase transition-all duration-700 ease-sharp",
                open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
              )}
              style={{ transitionDelay: open ? `${150 + i * 60}ms` : "0ms" }}
            >
              {item.label}
              <span className="font-sans text-xs text-paper/40">0{i + 1}</span>
            </Link>
          ))}
        </nav>
        <div>
          <span className="eyebrow mb-4 block text-paper/40">Categories</span>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-3">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/shop/${c.slug}`} onClick={onClose} className="text-lg text-paper/80 hover:text-paper">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-auto flex flex-wrap gap-x-6 gap-y-2 border-t border-paper/10 pt-6">
          <Link href="/account" onClick={onClose} className="eyebrow text-paper/60">
            Account
          </Link>
          {helpLinks.map((l) => (
            <Link key={l.href} href={l.href} onClick={onClose} className="eyebrow text-paper/60">
              {l.label}
            </Link>
          ))}
          <a href={socials.instagram} target="_blank" rel="noreferrer" className="eyebrow text-paper/60">
            Instagram
          </a>
          <a href={socials.tiktok} target="_blank" rel="noreferrer" className="eyebrow text-paper/60">
            TikTok
          </a>
        </div>
      </Container>
    </div>
  );
}

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 50);
  }, [open]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search"
      inert={!open}
      className={cn("fixed inset-0 z-[60] transition-opacity duration-300", open ? "opacity-100" : "pointer-events-none opacity-0")}
    >
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} />
      <div className={cn("relative bg-paper text-ink transition-transform duration-500 ease-sharp", open ? "translate-y-0" : "-translate-y-full")}>
        <Container className="flex h-16 items-center justify-between">
          <span className="eyebrow text-stone">Search</span>
          <button type="button" onClick={onClose} aria-label="Close search" className="grid size-10 place-items-center">
            <X className="size-5" strokeWidth={1.25} />
          </button>
        </Container>
        <Container className="pt-4 pb-12">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = input.current?.value.trim();
              onClose();
              router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
            }}
            className="flex items-center gap-4 border-b border-ink pb-3"
          >
            <Search className="size-6 shrink-0" strokeWidth={1.25} />
            <input
              ref={input}
              name="q"
              placeholder="Jerseys, tees, camo…"
              aria-label="Search products"
              className="min-w-0 flex-1 bg-transparent font-condensed text-3xl uppercase outline-none placeholder:text-stone/50 sm:text-5xl"
            />
            <button className="grid size-12 shrink-0 place-items-center bg-ink text-paper" aria-label="Search">
              <ArrowRight className="size-5" strokeWidth={1.5} />
            </button>
          </form>
        </Container>
      </div>
    </div>
  );
}
