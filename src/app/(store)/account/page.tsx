import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <Container className="pt-32 pb-16">
      <span className="eyebrow text-stone">Your account</span>
      <Suspense fallback={<div className="mt-4 h-24 animate-pulse bg-bone" />}>
        <AccountDetails />
      </Suspense>
    </Container>
  );
}

async function AccountDetails() {
  const { user } = await requireUser("/sign-in?next=/account");
  return (
    <>
      <h1 className="display mt-3 text-7xl">Hello, {user.name.split(" ")[0]}.</h1>
      <div className="mt-12 flex flex-wrap items-center gap-8 border-t border-ink pt-6">
        <span className="text-sm text-stone">{user.email}</span>
        {user.role === "admin" && (
          <Link href="/admin" className="eyebrow link-sharp">
            Admin dashboard
          </Link>
        )}
        <SignOutButton />
      </div>
    </>
  );
}
