import Image from "next/image";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-ink px-4 text-center text-paper">
      <div>
        <Image src="/brand/phoenix-mark.webp" alt="" width={634} height={452} sizes="160px" className="mx-auto mb-8 w-32 opacity-90" priority />
        <span className="eyebrow text-paper/50">Error 404</span>
        <p className="mt-6 font-condensed text-[28vw] leading-[0.8] font-semibold uppercase sm:text-[18vw]">
          Gone<span className="text-outline block font-light">for now.</span>
        </p>
        <p className="mx-auto mt-8 max-w-sm font-serif text-xl text-paper/80 italic">This page didn’t make it to its next life.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/" className={buttonClasses("outline", "lg", "border-paper text-paper hover:bg-paper hover:text-ink")}>
            Home
          </Link>
          <Link href="/shop" className={buttonClasses("outline", "lg", "border-paper text-paper hover:bg-paper hover:text-ink")}>
            Shop
          </Link>
        </div>
      </div>
    </main>
  );
}
