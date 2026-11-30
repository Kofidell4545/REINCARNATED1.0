import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

/** Current session, or null. Reads request headers, so callers render dynamically. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Require any signed-in user. Use in pages, server actions and route handlers. */
export async function requireUser(redirectTo = "/sign-in") {
  const session = await getSession();
  if (!session) redirect(redirectTo);
  return session;
}

/**
 * Require an admin. This is the real security boundary: call it in every admin
 * page, server action and route handler, not only in the layout or proxy.
 */
export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin");
  if (session.user.role !== "admin") redirect("/");
  return session;
}
