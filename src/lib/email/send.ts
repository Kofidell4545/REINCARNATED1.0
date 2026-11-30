import "server-only";

// Email via Resend's HTTP API (https://resend.com). No SDK needed.
// Without RESEND_API_KEY (local development) emails are printed to the server log instead of sent.

export type Email = { to: string | string[]; subject: string; html: string; text: string; replyTo?: string };

export function emailEnabled() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(email: Email): Promise<{ ok: boolean; id?: string; error?: string }> {
  const to = Array.isArray(email.to) ? email.to : [email.to];
  if (!emailEnabled()) {
    console.info(`[email:dev] to=${to.join(", ")} subject="${email.subject}"\n${email.text}\n[/email:dev]`);
    return { ok: true, id: "dev" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject: email.subject, html: email.html, text: email.text, reply_to: email.replyTo }),
      signal: AbortSignal.timeout(10_000),
    });
    const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) return { ok: false, error: json.message ?? `HTTP ${res.status}` };
    console.info(`[email] sent "${email.subject}" to ${to.join(", ")} (${json.id})`);
    return { ok: true, id: json.id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
