import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { getCategories } from "@/lib/catalog/store";
import { helpLinks, site } from "@/lib/site";
import { getSettings } from "@/lib/settings-store";

async function year() {
  "use cache";
  return new Date().getFullYear();
}

export async function Footer() {
  const [allCategories, { contact: c }] = await Promise.all([getCategories(), getSettings()]);
  const categories = allCategories.slice(0, 7);

  return (
    <footer className="relative overflow-hidden bg-ink text-paper">
      {/* Motto band */}
      <div className="border-b border-paper/10">
        <Container className="flex flex-col gap-10 py-20 lg:flex-row lg:items-end lg:justify-between lg:py-28">
          <div>
            <span className="eyebrow text-paper/50">The motto</span>
            <p className="mt-6 font-condensed text-[15vw] leading-[0.85] font-semibold uppercase lg:text-[8.5vw]">
              Never the
              <br />
              <span className="text-outline font-light">same twice.</span>
            </p>
          </div>
          <div className="max-w-sm">
            <Image src="/brand/reincarnated-logo.webp" alt="Reincarnated — Never the same twice" width={749} height={691} sizes="320px" className="mb-10 w-64 sm:w-80" />
            <p className="font-serif text-2xl leading-snug text-paper/90 italic">
              Reincarnated is a movement for the ones who keep becoming — transformation, resilience, rebirth.
            </p>
            <Link href="/about" className="eyebrow link-sharp mt-6 inline-flex items-center gap-2">
              Our story <ArrowUpRight className="size-3.5" strokeWidth={1.5} />
            </Link>
          </div>
        </Container>
      </div>

      {/* Link columns */}
      <Container className="grid grid-cols-2 gap-x-6 gap-y-12 py-16 md:grid-cols-4">
        <FooterCol title="Shop">
          <FooterLink href="/new-in">New in</FooterLink>
          <FooterLink href="/shop">Shop all</FooterLink>
          <FooterLink href="/collections">Collections</FooterLink>
          <FooterLink href="/shop?sale=1">Sale</FooterLink>
        </FooterCol>
        <FooterCol title="Categories">
          {categories.map((c) => (
            <FooterLink key={c.slug} href={`/shop/${c.slug}`}>
              {c.name}
            </FooterLink>
          ))}
        </FooterCol>
        <FooterCol title="Help">
          {helpLinks.map((l) => (
            <FooterLink key={l.href} href={l.href}>
              {l.label}
            </FooterLink>
          ))}
          <FooterLink href="/account">My account</FooterLink>
        </FooterCol>
        <FooterCol title="Follow">
          <a href={c.instagramUrl || "https://www.instagram.com/"} target="_blank" rel="noreferrer" className="group flex items-center gap-2 text-paper/70 hover:text-paper">
            Instagram <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.5} />
          </a>
          <a href={c.tiktokUrl || "https://www.tiktok.com/"} target="_blank" rel="noreferrer" className="group flex items-center gap-2 text-paper/70 hover:text-paper">
            TikTok <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.5} />
          </a>
          <FooterLink href="/about">About us</FooterLink>
        </FooterCol>
      </Container>

      {/* Giant wordmark */}
      <Container aria-hidden className="select-none">
        <p className="-mb-[0.18em] font-condensed text-[19.5vw] leading-none font-bold tracking-[-0.02em] text-paper/[0.06] uppercase">
          Reincarnated
        </p>
      </Container>

      {/* Legal bar */}
      <div className="relative border-t border-paper/10">
        <Container className="flex flex-col gap-3 py-6 text-xs text-paper/50 sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {await year()} Reincarnated · Est. {site.established} · {site.country}
          </span>
          <span className="eyebrow text-paper/40">Prices in Ghana cedis (GH₵)</span>
        </Container>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="eyebrow mb-5 text-paper/40">{title}</h3>
      <div className="flex flex-col gap-3 text-sm">{children}</div>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="self-start text-paper/70 transition-colors hover:text-paper">
      {children}
    </Link>
  );
}
