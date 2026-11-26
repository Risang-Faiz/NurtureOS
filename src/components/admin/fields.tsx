"use client";
/**
 * Form building blocks for /admin. They only hold state in the browser; the
 * Server Actions validate everything again before saving.
 */
import Image from "next/image";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { uploadImage } from "@/app/admin/actions";
import type { ImageAsset, LinkItem } from "@/content/types";
import { SEND_LIMIT_BYTES, shrinkForUpload } from "@/lib/shrink-image";
import { IconDown, IconPlus, IconTrash, IconUp, IconUpload } from "./icons";

const unoptimized = (url: string) =>
  url.startsWith("/placeholder/") || url.startsWith("/uploads/") || url.endsWith(".svg");

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-ink-soft">{hint}</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="admin-card space-y-4 p-5 md:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className={`mt-0.5 inline-flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition peer-focus-visible:ring-2 peer-focus-visible:ring-sky-700 ${
          checked ? "bg-grass-500" : "bg-black/15"
        }`}
      >
        <span className={`size-5 rounded-full bg-white shadow transition ${checked ? "translate-x-4" : ""}`} />
      </span>
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-ink-soft">{hint}</span>}
      </span>
    </label>
  );
}

/** Comma-separated list ↔ string[]. */
export function ListInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState(value.join(", "));
  return (
    <input
      className="admin-input"
      value={draft}
      placeholder={placeholder}
      onChange={(e) => {
        setDraft(e.target.value);
        onChange(
          e.target.value
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}

export function LinksEditor({ value, onChange }: { value: LinkItem[]; onChange: (v: LinkItem[]) => void }) {
  const set = (i: number, patch: Partial<LinkItem>) => onChange(value.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-2">
      {value.map((l, i) => (
        <div key={i} className="flex flex-wrap gap-2 sm:flex-nowrap">
          <input className="admin-input sm:w-40" placeholder="Label" value={l.label} onChange={(e) => set(i, { label: e.target.value })} />
          <input className="admin-input" placeholder="https://…" value={l.url} onChange={(e) => set(i, { url: e.target.value })} />
          <button type="button" className="admin-btn px-2" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label="Remove link">
            <IconTrash width={16} height={16} />
          </button>
        </div>
      ))}
      <button type="button" className="admin-btn" onClick={() => onChange([...value, { label: "", url: "" }])}>
        <IconPlus width={16} height={16} /> Add link
      </button>
    </div>
  );
}

function useUpload(folder: "projects" | "profile") {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const upload = (file: File, alt: string, done: (img: ImageAsset) => void) => {
    setError(null);
    start(async () => {
      // Big photos are shrunk first: Vercel refuses requests over 4.5 MB.
      const ready = await shrinkForUpload(file);
      if (ready.size > SEND_LIMIT_BYTES) {
        setError("This image is too large to send (max 4 MB; GIFs aren't shrunk automatically).");
        return;
      }
      const fd = new FormData();
      fd.set("file", ready);
      fd.set("folder", folder);
      fd.set("alt", alt);
      const res = await uploadImage(fd);
      if (res.error || !res.image) setError(res.error ?? "Upload failed.");
      else done(res.image);
    });
  };
  return { pending, error, upload };
}

/** One image: preview, replace by upload, edit alt text. */
export function ImageField({
  value,
  onChange,
  folder,
  aspect = "aspect-[16/10]",
}: {
  value: ImageAsset;
  onChange: (v: ImageAsset) => void;
  folder: "projects" | "profile";
  aspect?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const { pending, error, upload } = useUpload(folder);

  return (
    <div className="space-y-3">
      <div className={`relative ${aspect} w-full max-w-md overflow-hidden rounded-2xl bg-black/5`}>
        <Image src={value.url} alt={value.alt} fill sizes="448px" unoptimized={unoptimized(value.url)} className="object-cover" />
        {pending && <div className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-medium">Uploading…</div>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f, value.alt, (img) => onChange(img));
            e.target.value = "";
          }}
        />
        <button type="button" className="admin-btn" disabled={pending} onClick={() => inputRef.current?.click()}>
          <IconUpload width={16} height={16} /> Replace image
        </button>
        <span className="text-xs text-ink-soft">
          {value.width}×{value.height} · JPG/PNG/WebP/AVIF/GIF. Big photos are shrunk to 2560 px automatically; GIFs max 4 MB.
        </span>
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <Field label="Alt text" hint="Describe the image for people who can't see it.">
        <input className="admin-input" value={value.alt} onChange={(e) => onChange({ ...value, alt: e.target.value })} />
      </Field>
    </div>
  );
}

/** Many images: add, reorder, caption, alt, remove. */
export function GalleryEditor({ value, onChange }: { value: ImageAsset[]; onChange: (v: ImageAsset[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { pending, error, upload } = useUpload("projects");
  const set = (i: number, patch: Partial<ImageAsset>) => onChange(value.map((g, k) => (k === i ? { ...g, ...patch } : g)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {value.map((g, i) => (
        <div key={`${g.url}-${i}`} className="flex flex-wrap gap-3 rounded-2xl border border-black/5 p-3 sm:flex-nowrap">
          <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl bg-black/5">
            <Image src={g.url} alt="" fill sizes="128px" unoptimized={unoptimized(g.url)} className="object-cover" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <input className="admin-input" placeholder="Alt text" value={g.alt} onChange={(e) => set(i, { alt: e.target.value })} />
            <input
              className="admin-input"
              placeholder="Caption (optional)"
              value={g.caption ?? ""}
              onChange={(e) => set(i, { caption: e.target.value || undefined })}
            />
          </div>
          <div className="flex gap-1 sm:flex-col">
            <button type="button" className="admin-btn px-2" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
              <IconUp width={16} height={16} />
            </button>
            <button type="button" className="admin-btn px-2" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down">
              <IconDown width={16} height={16} />
            </button>
            <button type="button" className="admin-btn px-2" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label="Remove image">
              <IconTrash width={16} height={16} />
            </button>
          </div>
        </div>
      ))}
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          const added: ImageAsset[] = [];
          files.forEach((f) =>
            upload(f, "", (img) => {
              added.push(img);
              onChange([...value, ...added]);
            }),
          );
          e.target.value = "";
        }}
      />
      <button type="button" className="admin-btn" disabled={pending} onClick={() => inputRef.current?.click()}>
        <IconUpload width={16} height={16} /> {pending ? "Uploading…" : "Add images"}
      </button>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

/** Markdown with a live preview, side by side on wide screens. */
export function MarkdownEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <textarea
        className="admin-input min-h-[360px] font-mono text-sm leading-relaxed"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck
      />
      <div className="prose-polaris min-h-[360px] overflow-auto rounded-xl border border-black/5 bg-[#fafbfc] p-4">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{value || "*Nothing written yet.*"}</ReactMarkdown>
      </div>
    </div>
  );
}

export function SaveBar({ pending, message, error }: { pending: boolean; message?: string | null; error?: string | null }) {
  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-black/5 bg-white/90 p-3 shadow-lg backdrop-blur">
      {error && (
        <p role="alert" className="mr-auto text-sm text-red-700">
          {error}
        </p>
      )}
      {!error && message && (
        <p role="status" className="mr-auto text-sm text-grass-700">
          {message}
        </p>
      )}
      <button type="submit" className="admin-btn-primary" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
