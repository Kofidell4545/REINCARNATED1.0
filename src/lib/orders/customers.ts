import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { order } from "@/db/schema";

// Customers are people who have ordered, grouped by phone number (required at checkout).

export async function listCustomers(q?: string) {
  const search = q?.trim() ? `%${q.trim()}%` : null;
  const rows = await db.execute<{
    phone: string;
    name: string;
    email: string | null;
    whatsapp: string;
    city: string;
    region: string;
    orders: number;
    paid_orders: number;
    spent: number;
    last_order: Date;
    has_account: boolean;
  }>(sql`
    select o.phone,
           (array_agg(o.customer_name order by o.created_at desc))[1] as name,
           (array_agg(o.email order by o.created_at desc))[1] as email,
           (array_agg(o.whatsapp order by o.created_at desc))[1] as whatsapp,
           (array_agg(o.city order by o.created_at desc))[1] as city,
           (array_agg(o.region order by o.created_at desc))[1] as region,
           count(*)::int as orders,
           count(*) filter (where o.payment_status = 'paid')::int as paid_orders,
           coalesce(sum(o.total) filter (where o.payment_status = 'paid'), 0)::int as spent,
           max(o.created_at) as last_order,
           bool_or(o.user_id is not null) as has_account
    from "order" o
    ${search ? sql`where o.customer_name ilike ${search} or o.phone ilike ${search} or o.email ilike ${search}` : sql``}
    group by o.phone
    order by spent desc, last_order desc
    limit 500`);
  return rows.map((r) => ({ ...r, last_order: new Date(r.last_order) }));
}

export async function customerOrders(phone: string) {
  return db.select().from(order).where(eq(order.phone, phone)).orderBy(desc(order.createdAt));
}
