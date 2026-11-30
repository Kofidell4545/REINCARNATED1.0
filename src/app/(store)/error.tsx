"use client";

import Link from "next/link";
import { useEffect } from "react";
import { buttonClasses } from "@/components/ui/button";

// Shown if a shop page fails to load (e.g. the database is briefly unreachable).
// The header, footer and bag keep working; only the page area shows this.
export default function StoreError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="grid min-h-[70svh] place-items-center px-4 pt-24 text-center">
      <div>
        <span className="eyebrow text-stone">Something went wrong</span>
        <p className="mt-6 font-condensed text-[17vw] leading-[0.85] font-semibold uppercase sm:text-[9vw]">
          Hold on<span className="text-outline-ink block font-light">a second.</span>
        </p>
        <p className="mx-auto mt-6 max-w-sm text-stone">This page didn’t load properly. It’s usually temporary — try again.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => retry()} className={buttonClasses("solid", "lg")}>
            Try again
          </button>
          <Link href="/" className={buttonClasses("outline", "lg")}>
            Home
          </Link>
        </div>
      </div>
    </section>
  );
}
