import { requireAdmin } from "@/lib/session";

// Admin pages render per request (they depend on the signed-in admin).
export const instant = false;

const stats = [
  { label: "Revenue", value: "—" },
  { label: "Orders", value: "—" },
  { label: "Customers", value: "—" },
  { label: "Products", value: "—" },
];

export default async function AdminOverview() {
  // Every admin page checks the role itself. The layout check alone is not enough,
  // because pages and layouts render independently.
  const { user } = await requireAdmin();

  return (
    <div className="px-4 py-8 sm:px-8 lg:px-12">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <span className="eyebrow text-stone">Overview</span>
          <h1 className="display mt-2 text-6xl">Good to see you, {user.name.split(" ")[0]}.</h1>
        </div>
      </header>

      <section className="mt-px grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-paper py-8 pr-6">
            <span className="eyebrow text-stone">{s.label}</span>
            <p className="display mt-4 text-5xl">{s.value}</p>
          </div>
        ))}
      </section>

      <p className="mt-12 max-w-md text-sm text-stone">
        Stats are placeholders until products and orders are built.
      </p>
    </div>
  );
}
