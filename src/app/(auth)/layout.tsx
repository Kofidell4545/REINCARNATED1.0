import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between bg-ink p-12 text-paper lg:flex">
        <Link href="/" className="font-serif text-3xl tracking-tight">
          REINCARNATED
        </Link>
        <div>
          <Image src="/brand/reincarnated-logo.webp" alt="Reincarnated — Never the same twice" width={749} height={691} sizes="400px" priority className="mb-10 w-[min(26vw,380px)]" />
          <p className="display text-[5vw]">
            Wear it <em>again.</em>
          </p>
        </div>
        <span className="eyebrow text-paper/50">Members</span>
      </aside>
      <div className="flex flex-col px-4 py-8 sm:px-12">
        <Link href="/" className="font-serif text-2xl tracking-tight lg:hidden">
          REINCARNATED
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-16">{children}</div>
      </div>
    </div>
  );
}
