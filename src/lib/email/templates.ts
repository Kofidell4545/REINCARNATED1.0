import "server-only";
import { formatMoney } from "@/lib/money";

// Email-safe HTML (tables + inline styles). Every value from customers is escaped.

type Line = { name: string; size: string; colour: string; quantity: number; unitPrice: number };
export type PaidOrder = {
  id: string;
  number: string;
  customerName: string;
  email: string | null;
  phone: string;
  whatsapp: string;
  region: string;
  city: string;
  address: string;
  notes: string | null;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: string | null;
  paymentReference: string | null;
  paidAt: Date | null;
  internalNote: string | null;
  items: Line[];
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:4000").replace(/\/$/, "");
const ghWhatsApp = (n: string) => n.replace(/^\+/, "").replace(/^0/, "233");
const fmtDate = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" }).format(d) : "");

function shell(title: string, body: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head>
<body style="margin:0;background:#f5f3ef;font-family:Helvetica,Arial,sans-serif;color:#0a0a0a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3ef;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff">
<tr><td style="background:#0a0a0a;padding:22px 28px;color:#f5f3ef;font-family:Georgia,serif;font-size:22px;letter-spacing:1px">REINCARNATED</td></tr>
<tr><td style="padding:28px">${body}</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #eee;color:#8a857d;font-size:11px;letter-spacing:2px;text-transform:uppercase">Never the same twice</td></tr>
</table></td></tr></table></body></html>`;
}

function itemsTable(o: PaidOrder) {
  const rows = o.items
    .map(
      (i) => `<tr>
<td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px">${esc(i.name)}<br><span style="color:#8a857d;font-size:12px">${esc([i.colour, i.size && `Size ${i.size}`].filter(Boolean).join(" · "))} · Qty ${i.quantity}</span></td>
<td style="padding:10px 0;border-bottom:1px solid #eee;font-size:14px;text-align:right;white-space:nowrap">${formatMoney(i.unitPrice * i.quantity)}</td></tr>`,
    )
    .join("");
  const extra = (label: string, v: number) =>
    v ? `<tr><td style="padding:4px 0;font-size:13px;color:#8a857d">${label}</td><td style="padding:4px 0;font-size:13px;text-align:right">${formatMoney(v)}</td></tr>` : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
${extra("Discount", -o.discount)}${extra("Delivery", o.deliveryFee)}
<tr><td style="padding:14px 0 0;font-size:12px;letter-spacing:2px;text-transform:uppercase">Total paid</td><td style="padding:14px 0 0;font-size:20px;font-weight:bold;text-align:right">${formatMoney(o.total)}</td></tr></table>`;
}

/** To the shop: a paid order to pack. */
export function adminPaidOrderEmail(o: PaidOrder) {
  const subject = `New paid order ${o.number} — ${formatMoney(o.total)} · ${o.customerName}`;
  const wa = `https://wa.me/${ghWhatsApp(o.whatsapp)}`;
  const html = shell(
    subject,
    `<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#1a7f37">● Payment received</p>
<h1 style="margin:0 0 18px;font-size:26px">Order ${esc(o.number)} · ${formatMoney(o.total)}</h1>
${o.internalNote ? `<p style="margin:0 0 18px;padding:12px;background:#fff4e5;border-left:3px solid #c98a1b;font-size:13px">${esc(o.internalNote)}</p>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;font-size:14px;line-height:1.6">
<tr><td style="color:#8a857d;width:120px">Customer</td><td>${esc(o.customerName)}</td></tr>
<tr><td style="color:#8a857d">Phone</td><td>${esc(o.phone)}</td></tr>
<tr><td style="color:#8a857d">WhatsApp</td><td><a href="${wa}" style="color:#0a0a0a">${esc(o.whatsapp)}</a></td></tr>
${o.email ? `<tr><td style="color:#8a857d">Email</td><td>${esc(o.email)}</td></tr>` : ""}
<tr><td style="color:#8a857d;vertical-align:top">Deliver to</td><td>${esc(o.address)}<br>${esc(o.city)}, ${esc(o.region)}</td></tr>
${o.notes ? `<tr><td style="color:#8a857d;vertical-align:top">Notes</td><td>${esc(o.notes)}</td></tr>` : ""}
<tr><td style="color:#8a857d">Paid with</td><td>${esc(o.paymentMethod ?? "Online payment")} · ${esc(fmtDate(o.paidAt))}</td></tr>
<tr><td style="color:#8a857d">Reference</td><td style="font-family:monospace;font-size:12px">${esc(o.paymentReference ?? "")}</td></tr>
</table>
${itemsTable(o)}
<p style="margin:26px 0 0"><a href="${wa}" style="display:inline-block;background:#0a0a0a;color:#fff;padding:12px 20px;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase">Message customer on WhatsApp</a></p>`,
  );
  const text = [
    `PAYMENT RECEIVED — Order ${o.number} — ${formatMoney(o.total)}`,
    o.internalNote ? `NOTE: ${o.internalNote}` : "",
    `Customer: ${o.customerName}`,
    `Phone: ${o.phone} · WhatsApp: ${o.whatsapp} (${wa})`,
    o.email ? `Email: ${o.email}` : "",
    `Deliver to: ${o.address}, ${o.city}, ${o.region}`,
    o.notes ? `Notes: ${o.notes}` : "",
    `Paid with: ${o.paymentMethod ?? "Online payment"} · ${fmtDate(o.paidAt)} · Ref ${o.paymentReference ?? ""}`,
    "",
    ...o.items.map((i) => `- ${i.name} (${[i.colour, i.size].filter(Boolean).join(", ")}) x${i.quantity} — ${formatMoney(i.unitPrice * i.quantity)}`),
    `Total paid: ${formatMoney(o.total)}`,
  ]
    .filter(Boolean)
    .join("\n");
  return { subject, html, text };
}

/** To the customer: receipt. */
export function customerReceiptEmail(o: PaidOrder) {
  const first = o.customerName.split(" ")[0];
  const subject = `Your Reincarnated order ${o.number} is confirmed`;
  const link = `${appUrl()}/order/${o.id}`;
  const html = shell(
    subject,
    `<h1 style="margin:0 0 8px;font-size:28px">Thank you, ${esc(first)}.</h1>
<p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#444">We’ve received your payment for order <strong>${esc(o.number)}</strong>. We’re packing it now and will message you on WhatsApp (${esc(o.whatsapp)}) when it’s on the way.</p>
${itemsTable(o)}
<p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#444"><strong>Delivering to</strong><br>${esc(o.address)}<br>${esc(o.city)}, ${esc(o.region)}</p>
<p style="margin:26px 0 0"><a href="${link}" style="display:inline-block;background:#0a0a0a;color:#fff;padding:12px 20px;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase">View your order</a></p>`,
  );
  const text = [
    `Thank you, ${first}.`,
    `We've received your payment for order ${o.number}. We'll message you on WhatsApp (${o.whatsapp}) when it's on the way.`,
    "",
    ...o.items.map((i) => `- ${i.name} (${[i.colour, i.size].filter(Boolean).join(", ")}) x${i.quantity} — ${formatMoney(i.unitPrice * i.quantity)}`),
    `Total paid: ${formatMoney(o.total)}`,
    "",
    `Delivering to: ${o.address}, ${o.city}, ${o.region}`,
    `View your order: ${link}`,
  ].join("\n");
  return { subject, html, text };
}
