"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { deleteSlide, saveSlide, type SlideInput } from "@/app/admin/_actions/content";
import { HeroSlider } from "@/components/home/hero-slider";
import { Field, Panel, Select, TextInput, Toggle } from "@/components/admin/ui";
import { uploadImage } from "@/components/admin/upload";
import { buttonClasses } from "@/components/ui/button";
import type { HeroSlide } from "@/content/hero";

export type SlideFormValue = Omit<SlideInput, "focus" | "titleOutline" | "backdropWord" | "name" | "tagline" | "badge"> & {
  focus: string;
  titleOutline: string;
  backdropWord: string;
  name: string;
  tagline: string;
  badge: string;
};

/** Scales the real 1440×810 homepage slide down to fit the panel. */
function Preview({ slide }: { slide: HeroSlide }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / 1440));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="relative aspect-[16/9] w-full overflow-hidden border border-line bg-ink">
      <div className="pointer-events-none absolute top-0 left-0 h-[810px] w-[1440px] origin-top-left [&_section]:!h-[810px] [&_section]:!min-h-0" style={{ transform: `scale(${scale})` }}>
        <HeroSlider key={JSON.stringify(slide)} slides={[slide]} />
      </div>
    </div>
  );
}

export function SlideForm({ initial }: { initial: SlideFormValue }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const set = <K extends keyof SlideFormValue>(k: K, x: SlideFormValue[K]) => setV((p) => ({ ...p, [k]: x }));

  const preview: HeroSlide = {
    id: "preview",
    layout: v.layout,
    tone: v.tone,
    image: v.image,
    alt: v.alt ?? "",
    focus: v.focus || undefined,
    eyebrow: v.eyebrow ?? "",
    title: v.title || "Headline",
    titleOutline: v.titleOutline || undefined,
    backdropWord: v.backdropWord || undefined,
    name: v.name || undefined,
    tagline: v.tagline || undefined,
    cta: { label: v.ctaLabel, href: "#" },
    badge: v.badge || undefined,
  };

  async function onFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      set("image", (await uploadImage(file, "editorial")).url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function submit() {
    setError(null);
    start(async () => {
      const res = await saveSlide({
        ...v,
        focus: v.focus || null,
        titleOutline: v.titleOutline || null,
        backdropWord: v.backdropWord || null,
        name: v.name || null,
        tagline: v.tagline || null,
        badge: v.badge || null,
      });
      if (!res.ok) return setError(res.error);
      router.push("/admin/editorial");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
    >
      <Panel title="Preview" description="The slide exactly as it appears on the homepage (desktop).">
        {v.image ? <Preview slide={preview} /> : <p className="py-10 text-center text-sm text-stone">Add an image to see the preview.</p>}
      </Panel>
      {error && <p role="alert" className="border-l-2 border-accent bg-red-50/60 px-4 py-3 text-sm text-accent">{error}</p>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Panel title="Words">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Small line above the headline">
                <TextInput value={v.eyebrow} onChange={(e) => set("eyebrow", e.target.value)} placeholder="Reincarnated — Est. 2025" />
              </Field>
              <Field label="Headline (solid)">
                <TextInput value={v.title} onChange={(e) => set("title", e.target.value)} placeholder="Born" required />
              </Field>
              <Field label="Headline line 2 (outlined)" hint="Optional">
                <TextInput value={v.titleOutline} onChange={(e) => set("titleOutline", e.target.value)} placeholder="Again." />
              </Field>
              {v.layout === "product" ? (
                <Field label="Giant word behind the product" hint="Optional, short">
                  <TextInput value={v.backdropWord} onChange={(e) => set("backdropWord", e.target.value)} placeholder="P.U.S.H" />
                </Field>
              ) : (
                <Field label="Supporting line" hint="Optional">
                  <TextInput value={v.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="Worn by the crew. Made for the street." />
                </Field>
              )}
              <Field label="Product / look name" hint="Optional">
                <TextInput value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="The Camo Jersey — No. 08" />
              </Field>
              <Field label="Spinning badge text" hint="Optional, e.g. New drop · ">
                <TextInput value={v.badge} onChange={(e) => set("badge", e.target.value)} />
              </Field>
              <Field label="Button text">
                <TextInput value={v.ctaLabel} onChange={(e) => set("ctaLabel", e.target.value)} required />
              </Field>
              <Field label="Button goes to" hint="A page on this site, e.g. /products/p-u-s-h-tee">
                <TextInput value={v.ctaHref} onChange={(e) => set("ctaHref", e.target.value)} required />
              </Field>
            </div>
          </Panel>
        </div>
        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <Panel title="Design">
            <div className="space-y-5">
              <Field label="Layout" hint={v.layout === "campaign" ? "A lifestyle photo, framed, over a blurred copy of itself" : "A cut-out product (transparent PNG/WebP) with a giant word behind it"}>
                <Select value={v.layout} onChange={(e) => set("layout", e.target.value as "campaign" | "product")}>
                  <option value="campaign">Campaign photo</option>
                  <option value="product">Product cut-out</option>
                </Select>
              </Field>
              <Field label="Background">
                <Select value={v.tone} onChange={(e) => set("tone", e.target.value as "dark" | "light")}>
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </Select>
              </Field>
              <div>
                <span className="eyebrow mb-2 block text-[0.62rem] text-stone">Image</span>
                {v.image ? (
                  <div className="relative aspect-[4/3] border border-line bg-bone">
                    <Image src={v.image} alt="" fill sizes="320px" className="object-contain" />
                    <button type="button" onClick={() => input.current?.click()} className="absolute right-2 bottom-2 bg-paper px-2 py-1 text-xs hover:bg-ink hover:text-paper">
                      Replace
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => input.current?.click()} className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 border border-dashed border-ink/25 hover:border-ink">
                    {uploading ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" strokeWidth={1.25} />}
                    <span className="eyebrow">{uploading ? "Uploading" : "Add image"}</span>
                  </button>
                )}
                <input ref={input} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
              </div>
              <Field label="Image description" hint="For screen readers">
                <TextInput value={v.alt} onChange={(e) => set("alt", e.target.value)} />
              </Field>
              <div className="-my-3">
                <Toggle label="Show on homepage" checked={v.isActive} onChange={(x) => set("isActive", x)} />
              </div>
            </div>
          </Panel>
          <div className="flex gap-3">
            <button disabled={pending || uploading} className={buttonClasses("solid", "md")}>
              {pending && <Loader2 className="size-4 animate-spin" />} Save slide
            </button>
            <Link href="/admin/editorial" className={buttonClasses("ghost", "md")}>
              Cancel
            </Link>
          </div>
          {v.id && (
            <button
              type="button"
              onClick={() =>
                confirm("Delete this slide?") &&
                start(async () => {
                  await deleteSlide(v.id!);
                  router.push("/admin/editorial");
                  router.refresh();
                })
              }
              className="eyebrow flex items-center gap-2 text-accent hover:underline"
            >
              <Trash2 className="size-3.5" /> Delete slide
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
