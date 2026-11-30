"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { deleteProduct, saveProduct } from "@/app/admin/_actions/catalog";
import { Badge, Field, MoneyInput, Panel, Select, TextArea, TextInput, Toggle } from "@/components/admin/ui";
import { uploadImage } from "@/components/admin/upload";
import { buttonClasses } from "@/components/ui/button";
import { colourPresets, sizePresets } from "@/lib/catalog/presets";
import { variantKeys } from "@/lib/catalog/schemas";
import { cn } from "@/lib/cn";
import { formatMoney, parseCedis, toCedisInput } from "@/lib/money";
import { slugify } from "@/lib/slug";

type Colour = { name: string; hex: string };
type ImageItem = { key: string; url: string; alt: string; colour: string | null; width: number | null; height: number | null };
type Uploading = { key: string; preview: string; error?: string };

export type ProductFormValue = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string | null;
  collectionIds: string[];
  status: "draft" | "active" | "archived";
  price: number | null;
  salePrice: number | null;
  sizes: string[];
  colours: Colour[];
  isNewArrival: boolean;
  isFeatured: boolean;
  isLimited: boolean;
  soldOut: boolean;
  images: Omit<ImageItem, "key">[];
  variants: { size: string; colour: string; stock: number; sku: string | null }[];
};

const SEP = "\u001f";
const vkey = (size: string, colour: string) => `${size}${SEP}${colour}`;
let keySeq = 0;
const newKey = () => `k${++keySeq}`;

export function ProductForm({
  initial,
  categories,
  collections,
  justCreated = false,
}: {
  initial: ProductFormValue;
  justCreated?: boolean;
  categories: { id: string; name: string }[];
  collections: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(justCreated);

  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [description, setDescription] = useState(initial.description);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [collectionIds, setCollectionIds] = useState(initial.collectionIds);
  const [status, setStatus] = useState(initial.status);
  const [price, setPrice] = useState(toCedisInput(initial.price));
  const [salePrice, setSalePrice] = useState(toCedisInput(initial.salePrice));
  const [sizes, setSizes] = useState(initial.sizes);
  const [colours, setColours] = useState(initial.colours);
  const [flags, setFlags] = useState({
    isNewArrival: initial.isNewArrival,
    isFeatured: initial.isFeatured,
    isLimited: initial.isLimited,
    soldOut: initial.soldOut,
  });
  const [images, setImages] = useState<ImageItem[]>(() => initial.images.map((i) => ({ ...i, key: newKey() })));
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [stock, setStock] = useState<Record<string, { stock: string; sku: string }>>(() =>
    Object.fromEntries(initial.variants.map((v) => [vkey(v.size, v.colour), { stock: String(v.stock), sku: v.sku ?? "" }])),
  );

  // Unsaved changes = current form differs from the last saved snapshot
  const snapshot = (overrides: { status?: string } = {}) =>
    JSON.stringify({ name, slug, description, categoryId, collectionIds, status, price, salePrice, sizes, colours, flags, images: images.map((i) => [i.url, i.colour]), stock, ...overrides });
  const current = snapshot();
  const [baseline, setBaseline] = useState(current);
  const dirty = current !== baseline;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const priceP = parseCedis(price);
  const saleP = parseCedis(salePrice);
  const discount = priceP && saleP != null && saleP < priceP ? Math.round((1 - saleP / priceP) * 100) : null;

  const combos = useMemo(() => variantKeys(sizes, colours.map((c) => c.name)), [sizes, colours]);
  const totalStock = combos.reduce((sum, c) => sum + (Number(stock[vkey(c.size, c.colour)]?.stock) || 0), 0);

  /* ── Images ── */
  async function addFiles(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    await Promise.all(
      list.map(async (file) => {
        const key = newKey();
        const preview = URL.createObjectURL(file);
        setUploading((u) => [...u, { key, preview }]);
        try {
          const up = await uploadImage(file, "products");
          setImages((imgs) => [...imgs, { key, url: up.url, width: up.width, height: up.height, alt: "", colour: null }]);
          setUploading((u) => u.filter((x) => x.key !== key));
          URL.revokeObjectURL(preview);
        } catch (e) {
          setUploading((u) => u.map((x) => (x.key === key ? { ...x, error: (e as Error).message } : x)));
        }
      }),
    );
  }

  function moveImage(i: number, dir: -1 | 1) {
    setImages((imgs) => {
      const j = i + dir;
      if (j < 0 || j >= imgs.length) return imgs;
      const next = [...imgs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  /* ── Save ── */
  function submit(nextStatus?: ProductFormValue["status"]) {
    setError(null);
    if (priceP == null) return setError("Enter a valid price, e.g. 350 or 350.00");
    if (salePrice.trim() && saleP == null) return setError("Sale price is not a valid amount");
    if (uploading.some((u) => !u.error)) return setError("Wait for the photos to finish uploading");
    const finalStatus = nextStatus ?? status;

    startTransition(async () => {
      const res = await saveProduct({
        id: initial.id,
        name,
        slug,
        description,
        categoryId,
        collectionIds,
        status: finalStatus,
        price: priceP,
        salePrice: salePrice.trim() ? saleP : null,
        sizes,
        colours,
        ...flags,
        images: images.map(({ url, alt, colour, width, height }) => ({ url, alt, colour, width, height })),
        variants: combos.map((c) => {
          const v = stock[vkey(c.size, c.colour)];
          return { size: c.size, colour: c.colour, stock: Math.max(0, Math.floor(Number(v?.stock) || 0)), sku: v?.sku.trim() || null };
        }),
      });
      if (!res.ok) return setError(res.error);
      setStatus(finalStatus);
      setBaseline(snapshot({ status: finalStatus }));
      setSaved(true);
      if (!initial.id) router.replace(`/admin/products/${res.data.id}?created=1`);
      else router.refresh();
    });
  }

  function onDelete() {
    if (!initial.id) return;
    if (!confirm(`Delete "${name}" permanently? This cannot be undone. To hide it instead, set it to Archived.`)) return;
    startTransition(async () => {
      await deleteProduct(initial.id!);
      setBaseline(current);
      router.replace("/admin/products");
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {/* Sticky action bar */}
      <div className="sticky top-0 z-20 -mx-4 mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/admin/products" className="eyebrow link-sharp text-stone">
            ← Products
          </Link>
          <span className="truncate font-serif text-2xl">{name || "New product"}</span>
          <StatusBadge status={status} />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-stone" aria-live="polite">
            {pending ? "Saving…" : dirty ? "Unsaved changes" : saved ? (justCreated && !dirty ? "Product created · saved" : "All changes saved") : ""}
          </span>
          {status !== "active" && (
            <button type="button" disabled={pending} onClick={() => submit("active")} className={buttonClasses("outline", "sm")}>
              Save & publish
            </button>
          )}
          <button type="submit" disabled={pending} className={buttonClasses("solid", "sm")}>
            {pending && <Loader2 className="size-3.5 animate-spin" />} Save
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-6 border-l-2 border-accent bg-red-50/60 px-4 py-3 text-sm text-accent">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* ── Main column ── */}
        <div className="space-y-6">
          <Panel title="Product">
            <div className="space-y-5">
              <Field label="Name">
                <TextInput
                  value={name}
                  required
                  placeholder="e.g. Camo Jersey No. 08"
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slugTouched) setSlug(slugify(e.target.value));
                  }}
                />
              </Field>
              <Field label="Description" hint="Fabric, fit, sizing advice, care. Line breaks are kept.">
                <TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Heavyweight cotton, boxy fit…" />
              </Field>
              <Field label="Web address" hint={`reincarnated.com/products/${slug || "…"}`}>
                <TextInput
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                />
              </Field>
            </div>
          </Panel>

          <Panel title="Photos" description="First photo is the cover. Cut-outs on plain backgrounds look best. Tag a photo with a colour to show it when that colour is picked.">
            <Dropzone onFiles={addFiles}>
              {images.length === 0 && uploading.length === 0 ? null : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {images.map((img, i) => (
                    <li key={img.key} className="group border border-line bg-paper">
                      <div className="relative aspect-square bg-bone/60">
                        <Image src={img.url} alt="" fill sizes="200px" className="object-contain" />
                        {i === 0 && (
                          <span className="absolute top-2 left-2">
                            <Badge tone="dark">Cover</Badge>
                          </span>
                        )}
                        <div className="absolute inset-x-2 bottom-2 flex justify-between opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                          <div className="flex gap-1">
                            <IconBtn label="Move left" onClick={() => moveImage(i, -1)} disabled={i === 0}>
                              <ArrowLeft className="size-3.5" />
                            </IconBtn>
                            <IconBtn label="Move right" onClick={() => moveImage(i, 1)} disabled={i === images.length - 1}>
                              <ArrowRight className="size-3.5" />
                            </IconBtn>
                          </div>
                          <IconBtn label="Remove photo" onClick={() => setImages((imgs) => imgs.filter((x) => x.key !== img.key))}>
                            <Trash2 className="size-3.5" />
                          </IconBtn>
                        </div>
                      </div>
                      {colours.length > 0 && (
                        <select
                          aria-label="Photo colour"
                          value={img.colour ?? ""}
                          onChange={(e) => setImages((imgs) => imgs.map((x) => (x.key === img.key ? { ...x, colour: e.target.value || null } : x)))}
                          className="h-9 w-full border-t border-line bg-transparent px-2 text-xs outline-none"
                        >
                          <option value="">All colours</option>
                          {colours.map((c) => (
                            <option key={c.name} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </li>
                  ))}
                  {uploading.map((u) => (
                    <li key={u.key} className="relative aspect-square border border-line bg-bone/60">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                      <img src={u.preview} alt="" className="size-full object-contain opacity-40" />
                      <div className="absolute inset-0 grid place-items-center p-3 text-center text-xs">
                        {u.error ? (
                          <span className="text-accent">
                            {u.error}
                            <button type="button" className="mt-2 block w-full underline" onClick={() => setUploading((x) => x.filter((y) => y.key !== u.key))}>
                              Dismiss
                            </button>
                          </span>
                        ) : (
                          <Loader2 className="size-5 animate-spin" />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Dropzone>
          </Panel>

          <Panel title="Options" description="Sizes and colours customers choose from. Each combination gets its own stock below.">
            <div className="space-y-8">
              <SizeEditor sizes={sizes} onChange={setSizes} />
              <ColourEditor colours={colours} onChange={setColours} />
            </div>
          </Panel>

          <Panel
            title="Stock"
            description="Quantity available for each option. Options at 0 show as sold out to customers."
            aside={<span className="font-serif text-2xl tabular-nums">{totalStock}</span>}
          >
            <StockMatrix sizes={sizes} colours={colours} stock={stock} onChange={setStock} />
          </Panel>
        </div>

        {/* ── Side column ── */}
        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <Panel title="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="active">Active — visible in the shop</option>
              <option value="draft">Draft — hidden, still editing</option>
              <option value="archived">Archived — hidden, kept for records</option>
            </Select>
          </Panel>

          <Panel title="Pricing">
            <div className="space-y-5">
              <Field label="Price">
                <MoneyInput value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" required />
              </Field>
              <Field label="Sale price" hint={discount ? `${discount}% off — shows as a sale` : "Leave empty when not on sale"}>
                <MoneyInput value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder="—" />
              </Field>
              {priceP != null && (
                <p className="flex items-baseline gap-3 border-t border-line pt-4">
                  <span className="font-serif text-3xl">{formatMoney(discount ? saleP! : priceP)}</span>
                  {discount && <span className="text-sm text-stone line-through">{formatMoney(priceP)}</span>}
                </p>
              )}
            </div>
          </Panel>

          <Panel title="Organisation">
            <div className="space-y-5">
              <Field label="Category">
                <Select value={categoryId ?? ""} onChange={(e) => setCategoryId(e.target.value || null)}>
                  <option value="">No category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <div>
                <span className="eyebrow mb-2 block text-[0.62rem] text-stone">Collections</span>
                {collections.length === 0 ? (
                  <p className="text-xs text-stone">
                    No collections yet.{" "}
                    <Link href="/admin/collections/new" className="underline">
                      Create one
                    </Link>
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {collections.map((c) => {
                      const on = collectionIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setCollectionIds((ids) => (on ? ids.filter((x) => x !== c.id) : [...ids, c.id]))}
                          className={cn("h-8 border px-3 text-xs transition-colors", on ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink")}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </Panel>

          <Panel title="Highlights">
            <div className="-my-3 divide-y divide-line">
              <Toggle label="New arrival" description="Shows in New Arrivals with a ‘New’ tag" checked={flags.isNewArrival} onChange={(v) => setFlags((f) => ({ ...f, isNewArrival: v }))} />
              <Toggle label="Featured" description="Pinned to the homepage" checked={flags.isFeatured} onChange={(v) => setFlags((f) => ({ ...f, isFeatured: v }))} />
              <Toggle label="Limited edition" description="Adds a ‘Limited’ tag" checked={flags.isLimited} onChange={(v) => setFlags((f) => ({ ...f, isLimited: v }))} />
              <Toggle label="Sold out" description="Force sold out, whatever the stock says" checked={flags.soldOut} onChange={(v) => setFlags((f) => ({ ...f, soldOut: v }))} />
            </div>
          </Panel>

          {initial.id && (
            <Panel title="Danger zone">
              <button type="button" onClick={onDelete} disabled={pending} className="eyebrow flex items-center gap-2 text-accent hover:underline">
                <Trash2 className="size-3.5" /> Delete product
              </button>
            </Panel>
          )}
        </div>
      </div>
    </form>
  );
}

/* ─────────────── Pieces ─────────────── */

function StatusBadge({ status }: { status: ProductFormValue["status"] }) {
  return <Badge tone={status === "active" ? "green" : status === "draft" ? "amber" : "neutral"}>{status}</Badge>;
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-7 place-items-center border border-ink/15 bg-paper/95 transition-colors hover:bg-ink hover:text-paper disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Dropzone({ onFiles, children }: { onFiles: (f: FileList) => void; children: React.ReactNode }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
      }}
      className="space-y-3"
    >
      {children}
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-2 border border-dashed py-10 text-center transition-colors",
          over ? "border-ink bg-bone" : "border-ink/25 hover:border-ink",
        )}
      >
        <ImagePlus className="size-5" strokeWidth={1.25} />
        <span className="eyebrow">Add photos</span>
        <span className="text-xs text-stone">Drag & drop or tap to choose · JPG, PNG, WebP</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function SizeEditor({ sizes, onChange }: { sizes: string[]; onChange: (s: string[]) => void }) {
  const [draft, setDraft] = useState("");
  function add() {
    const v = draft.trim();
    if (v && !sizes.some((s) => s.toLowerCase() === v.toLowerCase())) onChange([...sizes, v]);
    setDraft("");
  }
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span className="eyebrow text-[0.62rem] text-stone">Sizes</span>
        <Select
          aria-label="Use a size preset"
          value=""
          onChange={(e) => {
            const preset = sizePresets.find((p) => p.id === e.target.value);
            if (preset) onChange([...preset.sizes]);
          }}
          className="h-8 w-auto text-xs"
        >
          <option value="">Use a preset…</option>
          {sizePresets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        {sizes.map((s, i) => (
          <span key={s} className="inline-flex h-9 items-center gap-1 border border-ink bg-ink pl-3 text-sm text-paper">
            {s}
            <button type="button" aria-label={`Move ${s} left`} disabled={i === 0} onClick={() => {
              const n = [...sizes];
              [n[i - 1], n[i]] = [n[i], n[i - 1]];
              onChange(n);
            }} className="px-1 text-paper/50 hover:text-paper disabled:hidden">
              ‹
            </button>
            <button type="button" aria-label={`Remove ${s}`} onClick={() => onChange(sizes.filter((x) => x !== s))} className="grid h-full w-8 place-items-center text-paper/60 hover:text-paper">
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <span className="inline-flex h-9 border border-dashed border-ink/30">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder="Add size"
            aria-label="New size"
            className="w-24 bg-transparent px-3 text-sm outline-none"
          />
          <button type="button" onClick={add} aria-label="Add size" className="grid w-9 place-items-center border-l border-dashed border-ink/30 hover:bg-ink hover:text-paper">
            <Plus className="size-3.5" />
          </button>
        </span>
      </div>
      {sizes.length === 0 && <p className="mt-2 text-xs text-stone">No sizes — the product is sold as one option.</p>}
    </div>
  );
}

function ColourEditor({ colours, onChange }: { colours: Colour[]; onChange: (c: Colour[]) => void }) {
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#0a0a0a");
  function add(c: Colour) {
    const n = c.name.trim();
    if (!n || colours.some((x) => x.name.toLowerCase() === n.toLowerCase())) return;
    onChange([...colours, { name: n, hex: c.hex }]);
    setName("");
  }
  const unused = colourPresets.filter((p) => !colours.some((c) => c.name.toLowerCase() === p.name.toLowerCase()));
  return (
    <div>
      <span className="eyebrow mb-3 block text-[0.62rem] text-stone">Colours</span>
      <div className="flex flex-wrap gap-2">
        {colours.map((c) => (
          <span key={c.name} className="inline-flex h-9 items-center gap-2 border border-ink/20 pl-2 text-sm">
            <span className="size-5 border border-ink/15" style={{ background: c.hex }} />
            {c.name}
            <button type="button" aria-label={`Remove ${c.name}`} onClick={() => onChange(colours.filter((x) => x.name !== c.name))} className="grid h-full w-8 place-items-center text-stone hover:text-ink">
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <span className="inline-flex h-9 items-center border border-dashed border-ink/30">
          <input type="color" value={hex} onChange={(e) => setHex(e.target.value)} aria-label="Colour swatch" className="ml-1.5 size-6 cursor-pointer border-0 bg-transparent p-0" />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add({ name, hex });
              }
            }}
            placeholder="Colour name"
            aria-label="New colour name"
            className="w-28 bg-transparent px-2 text-sm outline-none"
          />
          <button type="button" onClick={() => add({ name, hex })} aria-label="Add colour" className="grid h-full w-9 place-items-center border-l border-dashed border-ink/30 hover:bg-ink hover:text-paper">
            <Plus className="size-3.5" />
          </button>
        </span>
      </div>
      {unused.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-stone">Quick add:</span>
          {unused.map((p) => (
            <button key={p.name} type="button" onClick={() => add(p)} className="inline-flex h-7 items-center gap-1.5 border border-ink/10 px-2 text-xs hover:border-ink">
              <span className="size-3 border border-ink/15" style={{ background: p.hex }} />
              {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function StockMatrix({
  sizes,
  colours,
  stock,
  onChange,
}: {
  sizes: string[];
  colours: Colour[];
  stock: Record<string, { stock: string; sku: string }>;
  onChange: (fn: (s: Record<string, { stock: string; sku: string }>) => Record<string, { stock: string; sku: string }>) => void;
}) {
  const [bulk, setBulk] = useState("");
  const rows = sizes.length ? sizes : [""];
  const cols = colours.length ? colours : [{ name: "", hex: "" }];

  const set = (size: string, colour: string, value: string) =>
    onChange((s) => ({ ...s, [vkey(size, colour)]: { stock: value.replace(/[^\d]/g, ""), sku: s[vkey(size, colour)]?.sku ?? "" } }));

  function applyAll() {
    const n = bulk.replace(/[^\d]/g, "");
    if (n === "") return;
    onChange((s) => {
      const next = { ...s };
      for (const r of rows) for (const c of cols) next[vkey(r, c.name)] = { stock: n, sku: s[vkey(r, c.name)]?.sku ?? "" };
      return next;
    });
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="eyebrow border-b border-line py-2 pr-4 text-left text-[0.6rem] text-stone">{sizes.length ? "Size" : ""}</th>
              {cols.map((c) => (
                <th key={c.name} className="eyebrow border-b border-line px-2 py-2 text-left text-[0.6rem] text-stone">
                  <span className="inline-flex items-center gap-1.5">
                    {c.hex && <span className="size-2.5 border border-ink/15" style={{ background: c.hex }} />}
                    {c.name || "Stock"}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((size) => (
              <tr key={size}>
                <td className="border-b border-line py-2 pr-4 font-medium">{size || "—"}</td>
                {cols.map((c) => {
                  const v = stock[vkey(size, c.name)]?.stock ?? "0";
                  const n = Number(v) || 0;
                  return (
                    <td key={c.name} className="border-b border-line px-2 py-2">
                      <input
                        inputMode="numeric"
                        aria-label={`Stock ${size} ${c.name}`.trim()}
                        value={v}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => set(size, c.name, e.target.value)}
                        className={cn(
                          "h-9 w-20 border bg-paper px-2 text-right tabular-nums outline-none focus:border-ink",
                          n === 0 ? "border-accent/40 text-accent" : n <= 3 ? "border-amber-600/40" : "border-ink/20",
                        )}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-stone">Set every option to</span>
        <input value={bulk} onChange={(e) => setBulk(e.target.value)} inputMode="numeric" aria-label="Stock for all options" className="h-8 w-16 border border-ink/20 bg-paper px-2 text-right text-sm outline-none focus:border-ink" />
        <button type="button" onClick={applyAll} className={buttonClasses("outline", "sm", "h-8")}>
          Apply
        </button>
        <span className="ml-auto flex items-center gap-3 text-xs text-stone">
          <span className="inline-block size-2.5 border border-accent/40" /> 0 = sold out
          <span className="inline-block size-2.5 border border-amber-600/40" /> low
        </span>
      </div>
    </div>
  );
}
