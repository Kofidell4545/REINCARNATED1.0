import { Badge } from "@/components/admin/ui";

export function PaymentBadge({ status, cancelled }: { status: "unpaid" | "paid" | "refunded"; cancelled?: boolean }) {
  if (status === "unpaid" && cancelled) return <Badge>Unpaid</Badge>;
  return <Badge tone={status === "paid" ? "green" : status === "refunded" ? "neutral" : "amber"}>{status === "unpaid" ? "Awaiting payment" : status}</Badge>;
}

export function StatusBadge({ status }: { status: "pending" | "processing" | "dispatched" | "delivered" | "cancelled" }) {
  const label = { pending: "New", processing: "To fulfil", dispatched: "Dispatched", delivered: "Delivered", cancelled: "Cancelled" }[status];
  return <Badge tone={status === "processing" ? "dark" : status === "cancelled" ? "red" : "neutral"}>{label}</Badge>;
}
