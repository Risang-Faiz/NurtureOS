"use client";
/**
 * Form building blocks for /admin. They only hold state in the browser; the
 * Server Actions validate everything again before saving.
 */
import Image from "next/image";
import { useId, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { uploadImage } from "@/app/admin/actions";
import type { ImageAsset, LinkItem } from "@/content/types";
import { SEND_LIMIT_BYTES, shrinkForUpload } from "@/lib/shrink-image";
import { IconDown, IconPlus, IconTrash, IconUp, IconUpload } from "./icons";

const unoptimized = (url: string) =>
  url.startsWith("/placeholder/") || url.startsWith("/uploads/") || url.endsWith(".svg");

export function Field({ label, hint, children, field }: { label: string; hint?: string; children: ReactNode; field?: string }) {
  return (
    <label className="block" data-field={field}>
      <span className="text-sm font-medium text-ink">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-ink-soft">{hint}</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export function Section({ title, children, field }: { title: string; children: ReactNode; field?: string }) {
  return (
    <section className="admin-card space-y-4 p-5 md:p-6" data-field={field}>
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

/**
 * Uploads files one after another (big photos are shrunk first: Vercel refuses
 * requests over 4.5 MB). Tracks "2 of 5" progress and keeps one readable error
 * per failed file, so a bad file never hides the others.
 */
function useUpload(folder: "projects" | "profile", { shareable = false } = {}) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const uploadMany = async (files: File[], alt: string, each: (img: ImageAsset) => void) => {
    if (!files.length) return;
    setErrors([]);
    const failed: string[] = [];
    setProgress({ done: 0, total: files.length });
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const label = files.length > 1 ? `${file.name}: ` : "";
      try {
        const ready = await shrinkForUpload(file, { shareable });
        if (ready.size > SEND_LIMIT_BYTES) {
          failed.push(`${label}too large to send (max 4 MB; GIFs aren't shrunk automatically).`);
        } else {
          const fd = new FormData();
          fd.set("file", ready);
          fd.set("folder", folder);
          fd.set("alt", alt);
          const res = await uploadImage(fd);
          if (res.error || !res.image) failed.push(`${label}${res.error ?? "upload failed."}`);
          else each(res.image);
        }
      } catch {
        failed.push(`${label}upload failed (connection lost?). Try again.`);
      }
      setProgress({ done: i + 1, total: files.length });
    }
    setErrors(failed);
    setProgress(null);
  };

  const pending = progress !== null;
  const status = progress && progress.total > 1 ? `Uploading ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : "Uploading…";
  return { pending, status, errors, uploadMany };
}

function UploadErrors({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return (
    <ul role="alert" className="space-y-1 text-sm text-red-700">
      {errors.map((e, i) => (
        <li key={i}>{e}</li>
      ))}
    </ul>
  );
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
  const { pending, status, errors, uploadMany } = useUpload(folder, { shareable: true });

  return (
    <div className="space-y-3">
      <div className={`relative ${aspect} w-full max-w-md overflow-hidden rounded-2xl bg-black/5`}>
        <Image src={value.url} alt={value.alt} fill sizes="448px" unoptimized={unoptimized(value.url)} className="object-cover" />
        {pending && <div className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-medium">{status}</div>}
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
            e.target.value = "";
            // Keep the alt text the owner already wrote for this slot.
            if (f) void uploadMany([f], value.alt, (img) => onChange({ ...img, caption: value.caption }));
          }}
        />
        <button type="button" className="admin-btn" disabled={pending} onClick={() => inputRef.current?.click()}>
          <IconUpload width={16} height={16} /> Replace image
        </button>
        <span className="text-xs text-ink-soft">
          {value.width}×{value.height} · JPG/PNG/WebP/AVIF/GIF. Big photos are shrunk to 2560 px automatically; GIFs max 4 MB.
        </span>
      </div>
      <UploadErrors errors={errors} />
      <Field label="Alt text" hint="Describe the image for people who can't see it.">
        <input className="admin-input" value={value.alt} onChange={(e) => onChange({ ...value, alt: e.target.value })} />
      </Field>
    </div>
  );
}

/** Many images: add, reorder, caption, alt, remove. */
export function GalleryEditor({
  value,
  onChange,
  onAdd,
}: {
  value: ImageAsset[];
  onChange: (v: ImageAsset[]) => void;
  /** Appends one finished upload. Must use the latest list (a functional update), not `value`. */
  onAdd: (img: ImageAsset) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { pending, status, errors, uploadMany } = useUpload("projects");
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
          e.target.value = "";
          void uploadMany(files, "", onAdd);
        }}
      />
      <button type="button" className="admin-btn" disabled={pending} onClick={() => inputRef.current?.click()}>
        <IconUpload width={16} height={16} /> {pending ? status : "Add images"}
      </button>
      <UploadErrors errors={errors} />
    </div>
  );
}

/** Markdown with a live preview, side by side on wide screens. */
export function MarkdownEditor({
  value,
  onChange,
  label,
  placeholder,
  tall = true,
}: {
  value: string;
  onChange: (v: string) => void;
  /** Accessible name of the text box. */
  label?: string;
  placeholder?: string;
  /** false = a shorter box, for the four story parts. */
  tall?: boolean;
}) {
  const h = tall ? "min-h-[360px]" : "min-h-[200px]";
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <textarea
        className={`admin-input ${h} font-mono text-sm leading-relaxed`}
        value={value}
        aria-label={label}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        spellCheck
      />
      <div className={`prose-polaris ${h} overflow-auto rounded-xl border border-black/5 bg-[#fafbfc] p-4`} aria-label={label ? `${label} preview` : undefined}>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{value || "*Nothing written yet.*"}</ReactMarkdown>
      </div>
    </div>
  );
}

export function SaveBar({
  pending,
  message,
  error,
  dirty = false,
}: {
  pending: boolean;
  message?: string | null;
  error?: string | null;
  /** Unsaved changes in the form. */
  dirty?: boolean;
}) {
  return (
    <div className="glass-bar sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-black/5 bg-white/90 p-3 shadow-lg backdrop-blur">
      {error && (
        <p role="alert" className="mr-auto text-sm text-red-700">
          {error}
        </p>
      )}
      {!error && message && !dirty && (
        <p role="status" className="mr-auto text-sm text-grass-700">
          {message}
        </p>
      )}
      {!error && dirty && (
        <p role="status" className="mr-auto text-sm text-ink-soft">
          Unsaved changes
        </p>
      )}
      <button type="submit" className="admin-btn-primary" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
