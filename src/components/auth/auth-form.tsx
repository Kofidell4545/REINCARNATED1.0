"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signIn, signUp } from "@/lib/auth-client";

/** Only allow redirects to paths on this site. */
function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : null;
}

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const next = safeNext(useSearchParams().get("next"));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    const { data, error } =
      mode === "sign-in"
        ? await signIn.email({ email, password })
        : await signUp.email({ email, password, name: String(form.get("name")) });

    if (error) {
      setPending(false);
      setError(error.message ?? "Something went wrong. Try again.");
      return;
    }
    const isAdmin = (data?.user as { role?: string } | undefined)?.role === "admin";
    // Admins land on the dashboard (unless they were heading to a specific admin page).
    const target = isAdmin ? (next?.startsWith("/admin") ? next : "/admin") : (next ?? "/account");
    // Full page load, not a client-side push: the browser may still hold the "signed out →
    // go to sign-in" redirect it saw earlier, and replaying it would bounce the user back here.
    window.location.assign(target);
  }

  const isSignIn = mode === "sign-in";

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      {!isSignIn && <Input label="Full name" name="name" autoComplete="name" required />}
      <Input label="Email" name="email" type="email" autoComplete="email" required />
      <PasswordInput autoComplete={isSignIn ? "current-password" : "new-password"} />

      {error && (
        <p role="alert" className="border-l-2 border-accent pl-3 text-sm text-accent">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Please wait" : isSignIn ? "Sign in" : "Create account"}
      </Button>

      <p className="text-center text-sm text-stone">
        {isSignIn ? "New here? " : "Already have an account? "}
        <Link
          href={{ pathname: isSignIn ? "/sign-up" : "/sign-in", query: next ? { next } : {} }}
          className="link-sharp text-ink"
        >
          {isSignIn ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </form>
  );
}

function PasswordInput({ autoComplete }: { autoComplete: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input label="Password" name="password" type={visible ? "text" : "password"} minLength={8} autoComplete={autoComplete} required className="pr-12" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-0 bottom-0 grid size-12 place-items-center text-stone transition-colors hover:text-ink"
      >
        {visible ? <EyeOff className="size-4" strokeWidth={1.5} /> : <Eye className="size-4" strokeWidth={1.5} />}
      </button>
    </div>
  );
}
