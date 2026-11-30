"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { deleteCategory, moveCategory, saveCategory } from "@/app/admin/_actions/catalog";
import { TextInput } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";

type Row = { id: string; name: string; slug: string; description: string | null; productCount: number };

export function CategoryManager({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", description: "" });
  const [newName, setNewName] = useState("");

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) return setError(res.error ?? "Something went wrong");
      after?.();
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (newName.trim()) run(() => saveCategory({ name: newName }), () => setNewName(""));
        }}
      >
        <TextInput value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New category, e.g. Hoodies" aria-label="New category name" className="max-w-sm" />
        <button disabled={pending || !newName.trim()} className={buttonClasses("solid", "md")}>
          Add category
        </button>
      </form>

      {error && <p role="alert" className="border-l-2 border-accent pl-3 text-sm text-accent">{error}</p>}

      <ul className="border border-line">
        {rows.map((c, i) => (
          <li key={c.id} className="flex flex-wrap items-center gap-4 border-b border-line px-4 py-3 last:border-b-0">
            <div className="flex flex-col">
              <button type="button" aria-label={`Move ${c.name} up`} disabled={pending || i === 0} onClick={() => run(() => moveCategory(c.id, "up"))} className="text-stone hover:text-ink disabled:opacity-20">
                <ArrowUp className="size-3.5" />
              </button>
              <button type="button" aria-label={`Move ${c.name} down`} disabled={pending || i === rows.length - 1} onClick={() => run(() => moveCategory(c.id, "down"))} className="text-stone hover:text-ink disabled:opacity-20">
                <ArrowDown className="size-3.5" />
              </button>
            </div>

            {editing === c.id ? (
              <form
                className="flex flex-1 flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(() => saveCategory({ id: c.id, ...draft }), () => setEditing(null));
                }}
              >
                <TextInput autoFocus value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} aria-label="Category name" className="max-w-56" />
                <TextInput value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} placeholder="Short description (optional)" aria-label="Category description" className="min-w-56 flex-1" />
                <button disabled={pending} className={buttonClasses("solid", "sm", "h-11")}>Save</button>
                <button type="button" onClick={() => setEditing(null)} className={buttonClasses("ghost", "sm", "h-11")}>Cancel</button>
              </form>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{c.name}</p>
                  <p className="truncate text-xs text-stone">
                    /shop/{c.slug} · {c.productCount} {c.productCount === 1 ? "product" : "products"}
                    {c.description ? ` · ${c.description}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Edit ${c.name}`}
                  onClick={() => {
                    setEditing(c.id);
                    setDraft({ name: c.name, description: c.description ?? "" });
                  }}
                  className="grid size-9 place-items-center border border-transparent hover:border-ink/30"
                >
                  <Pencil className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${c.name}`}
                  disabled={pending}
                  onClick={() => {
                    const msg = c.productCount
                      ? `Delete "${c.name}"? Its ${c.productCount} products stay in the shop but will have no category.`
                      : `Delete "${c.name}"?`;
                    if (confirm(msg)) run(() => deleteCategory(c.id));
                  }}
                  className="grid size-9 place-items-center border border-transparent text-accent hover:border-accent/30"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </>
            )}
          </li>
        ))}
        {rows.length === 0 && <li className="px-4 py-10 text-center text-sm text-stone">No categories yet.</li>}
      </ul>
    </div>
  );
}
