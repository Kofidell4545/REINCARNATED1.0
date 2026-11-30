"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { deleteCollection, saveCollection } from "@/app/admin/_actions/catalog";
import { Field, Panel, TextArea, TextInput, Toggle } from "@/components/admin/ui";
import { uploadImage } from "@/components/admin/upload";
import { buttonClasses } from "@/components/ui/button";

export type CollectionFormValue = {
  id?: string;
  name: string;
  description: string;
  image: string | null;
  isFeatured: boolean;
  isLimited: boolean;
  isVisible: boolean;
  /** "YYYY-MM-DDTHH:mm" local, or "" */
  dropAt: string;
  productCount?: number;
};

export function CollectionForm({ initial }: { initial: CollectionFormValue }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const set = <K extends keyof CollectionFormValue>(k: K, val: CollectionFormValue[K]) => setV((x) => ({ ...x, [k]: val }));

  async function onFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      set("image", (await uploadImage(file, "collections")).url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function submit() {
    setError(null);
    start(async () => {
      const res = await saveCollection({
        id: v.id,
        name: v.name,
        description: v.description,
        image: v.image,
        isFeatured: v.isFeatured,
        isLimited: v.isLimited,
        isVisible: v.isVisible,
        dropAt: v.dropAt ? new Date(v.dropAt).toISOString() : null,
      });
      if (!res.ok) return setError(res.error);
      router.push("/admin/collections");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
    >
      <div className="space-y-6">
        {error && <p role="alert" className="border-l-2 border-accent pl-3 text-sm text-accent">{error}</p>}
        <Panel title="Collection">
          <div className="space-y-5">
            <Field label="Name">
              <TextInput value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Rebirth — Drop 01" required />
            </Field>
            <Field label="Story" hint="Shown at the top of the collection page.">
              <TextArea value={v.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
        </Panel>
        <Panel title="Cover image" description="Used on the homepage and the collection page. Wide (landscape) works best.">
          {v.image ? (
            <div className="relative aspect-[16/9] border border-line bg-bone">
              <Image src={v.image} alt="" fill sizes="800px" className="object-cover" />
              <button type="button" onClick={() => set("image", null)} className="absolute top-3 right-3 grid size-9 place-items-center bg-paper hover:bg-ink hover:text-paper" aria-label="Remove image">
                <Trash2 className="size-4" />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => input.current?.click()} className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 border border-dashed border-ink/25 hover:border-ink">
              {uploading ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" strokeWidth={1.25} />}
              <span className="eyebrow">{uploading ? "Uploading" : "Add cover image"}</span>
            </button>
          )}
          <input ref={input} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        </Panel>
      </div>

      <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <Panel title="Visibility">
          <div className="-my-3 divide-y divide-line">
            <Toggle label="Visible in the shop" checked={v.isVisible} onChange={(x) => set("isVisible", x)} />
            <Toggle label="Featured on homepage" checked={v.isFeatured} onChange={(x) => set("isFeatured", x)} />
            <Toggle label="Limited edition" description="Adds a ‘Limited’ tag" checked={v.isLimited} onChange={(x) => set("isLimited", x)} />
          </div>
        </Panel>
        <Panel title="Drop date" description="Optional. A future date shows a ‘Dropping soon’ countdown; after it passes the drop is live.">
          <TextInput type="datetime-local" value={v.dropAt} onChange={(e) => set("dropAt", e.target.value)} aria-label="Drop date" />
        </Panel>
        {v.id && (
          <p className="text-sm text-stone">
            {v.productCount ?? 0} products. Add products to this collection from each product’s page.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button disabled={pending || uploading} className={buttonClasses("solid", "md")}>
            {pending && <Loader2 className="size-4 animate-spin" />} Save collection
          </button>
          <Link href="/admin/collections" className={buttonClasses("ghost", "md")}>
            Cancel
          </Link>
        </div>
        {v.id && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (confirm(`Delete "${v.name}"? Products stay in the shop.`))
                start(async () => {
                  await deleteCollection(v.id!);
                  router.push("/admin/collections");
                  router.refresh();
                });
            }}
            className="eyebrow flex items-center gap-2 text-accent hover:underline"
          >
            <Trash2 className="size-3.5" /> Delete collection
          </button>
        )}
      </div>
    </form>
  );
}
