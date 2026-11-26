"use client";
/**
 * Create / edit one project. All fields go to saveProject as one JSON payload.
 *
 * - The same zod schema the server uses runs here first, so mistakes show up
 *   instantly (the server still checks everything again).
 * - On an error the page jumps to the field it is about.
 * - Unsaved changes: leaving the page (closing the tab or clicking a link)
 *   asks first. Ctrl/⌘+S saves.
 * - Saving sends the version the form was loaded with; if another tab saved in
 *   between, the server refuses instead of overwriting.
 */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Field, GalleryEditor, ImageField, LinksEditor, ListInput, MarkdownEditor, SaveBar, Section, Toggle } from "@/components/admin/fields";
import { IconExternal, IconTrash } from "@/components/admin/icons";
import { firstIssue, issueField, projectSchema, type ProjectInput } from "@/lib/validation";
import { deleteProject, duplicateProject, saveProject } from "../actions";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const STORY_PARTS = [
  { key: "problem", label: "The problem", hint: "What was broken, who it hurt, why it mattered." },
  { key: "contribution", label: "My role", hint: "What you did, who you worked with, how long it took." },
  { key: "process", label: "Process", hint: "Sketches, wrong turns, the moment it clicked. The gallery shows right after this part." },
  { key: "result", label: "Result", hint: "What changed after it shipped. Numbers, quotes, what you learned." },
] as const;

/** Moves focus and the view to the part of the form an error is about. */
function jumpTo(field: string | undefined) {
  if (!field) return;
  const el = document.querySelector<HTMLElement>(`[data-field="${field}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.querySelector<HTMLElement>("input:not(.sr-only), textarea, button")?.focus({ preventScroll: true });
}

export function ProjectForm({
  id,
  initial,
  updatedAt,
  liveSlug,
}: {
  id: number | null;
  initial: ProjectInput;
  /** updatedAt (ISO) of the row the form was loaded from. */
  updatedAt?: string;
  /** Saved slug, when the project is published (for "View live"). */
  liveSlug?: string | null;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [p, setP] = useState<ProjectInput>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const base = useRef(updatedAt);
  const [slugTouched, setSlugTouched] = useState(id !== null);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(
    params.get("saved") ? "Created. Keep going :)" : params.get("copied") ? "Copied as a new draft. Give it its own title and slug." : null,
  );
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(p) !== saved;
  const formRef = useRef<HTMLFormElement>(null);

  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => {
    setP((prev) => ({ ...prev, [k]: v }));
    setMessage(null);
  };

  // Ask before leaving with unsaved changes: closing/reloading the tab, or any link on the page.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || a.getAttribute("target") === "_blank" || e.metaKey || e.ctrlKey) return;
      if (!window.confirm("You have unsaved changes. Leave without saving?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  // Ctrl/⌘+S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submit = () => {
    setError(null);
    const check = projectSchema.safeParse(p);
    if (!check.success) {
      setError(firstIssue(check.error));
      jumpTo(issueField(check.error));
      return;
    }
    start(async () => {
      const snapshot = JSON.stringify(p);
      const res = await saveProject(id, snapshot, base.current);
      if (res?.error) {
        setError(res.error);
        jumpTo(res.field);
        return;
      }
      base.current = res?.updatedAt ?? base.current;
      setSaved(snapshot);
      setMessage(p.published ? "Saved. The public site is updated." : "Saved as a draft. Only you can see it.");
      router.refresh();
    });
  };

  return (
    <form
      ref={formRef}
      className="space-y-5 pb-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin" className="text-sm text-ink-soft hover:text-ink">
            ← All projects
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{id === null ? "New project" : p.title || "Untitled"}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {id !== null && (
            <button
              type="button"
              className="admin-btn"
              disabled={pending}
              onClick={() => {
                if (dirty && !window.confirm("Copy the last saved version? Unsaved changes here are not copied.")) return;
                start(async () => {
                  const res = await duplicateProject(id);
                  if (res?.error) setError(res.error);
                });
              }}
            >
              Duplicate
            </button>
          )}
          {id !== null && (
            <Link
              href={`/preview/${id}`}
              target="_blank"
              className="admin-btn"
              title={dirty ? "Shows the last saved version. Save first to see your latest changes." : "See it exactly as visitors will"}
            >
              Preview{dirty ? " (last save)" : ""} <IconExternal width={15} height={15} />
            </Link>
          )}
          {liveSlug && (
            <Link href={`/work/${liveSlug}`} target="_blank" className="admin-btn">
              View live <IconExternal width={15} height={15} />
            </Link>
          )}
        </div>
      </div>

      <Section title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" field="title">
            <input
              className="admin-input"
              value={p.title}
              onChange={(e) => {
                set("title", e.target.value);
                if (!slugTouched) set("slug", slugify(e.target.value));
              }}
            />
          </Field>
          <Field
            label="Slug"
            field="slug"
            hint={`Address: /work/${p.slug || "…"}${id !== null && liveSlug && liveSlug !== p.slug ? ` (the old address /work/${liveSlug} will redirect here)` : ""}`}
          >
            <input
              className="admin-input"
              value={p.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", slugify(e.target.value));
              }}
            />
          </Field>
          <Field label="Year" field="year">
            <input
              className="admin-input"
              type="number"
              inputMode="numeric"
              min={1990}
              max={2100}
              value={Number.isFinite(p.year) && p.year !== 0 ? p.year : ""}
              onChange={(e) => set("year", e.target.value === "" ? 0 : Number(e.target.value))}
            />
          </Field>
          <Field label="My role" field="role" hint='e.g. "Design & front-end"'>
            <input className="admin-input" value={p.role} onChange={(e) => set("role", e.target.value)} />
          </Field>
          <Field label="Client" field="client" hint="Optional. Leave empty for personal projects.">
            <input className="admin-input" value={p.client} onChange={(e) => set("client", e.target.value)} />
          </Field>
          <Field label="Timeline" field="timeline" hint='Optional, e.g. "6 weeks, spring 2026"'>
            <input className="admin-input" value={p.timeline} onChange={(e) => set("timeline", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Team" field="team" hint='Optional, e.g. "with Dita (PM) and Raka (backend)"'>
              <input className="admin-input" value={p.team} onChange={(e) => set("team", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Tags" field="tags" hint="Separate with commas.">
              <ListInput value={p.tags} onChange={(v) => set("tags", v)} placeholder="web, branding, webgl" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Summary" field="summary" hint={`One or two sentences for the card on the home page. ${p.summary.length}/400`}>
              <textarea className="admin-input min-h-24" value={p.summary} onChange={(e) => set("summary", e.target.value)} />
            </Field>
          </div>
        </div>
        <div className="flex flex-wrap gap-6 pt-1">
          <Toggle
            checked={p.published}
            onChange={(v) => set("published", v)}
            label="Published"
            hint="Visible on the public site after you save. Needs a real cover, alt text on every image and a summary."
          />
          <Toggle checked={p.featured} onChange={(v) => set("featured", v)} label="Featured" hint="Shown on the home page hill (max 6)." />
        </div>
      </Section>

      <Section title="Cover" field="cover">
        <ImageField value={p.cover} onChange={(v) => set("cover", v)} folder="projects" />
      </Section>

      <Section title="The story" field="story">
        <p className="-mt-2 text-sm text-ink-soft">
          Markdown: <code>**bold**</code>, <code>*italic*</code>, <code>[link](https://…)</code>, <code>- list</code>. Empty parts are
          skipped on the page.
        </p>
        {STORY_PARTS.map((part) => (
          <div key={part.key} className="space-y-2" data-field={part.key}>
            <div>
              <h3 className="text-sm font-medium">{part.label}</h3>
              <p className="text-xs text-ink-soft">{part.hint}</p>
            </div>
            <MarkdownEditor tall={false} label={part.label} value={p[part.key]} onChange={(v) => set(part.key, v)} />
          </div>
        ))}
        <div className="space-y-2 border-t border-black/5 pt-4">
          <div>
            <h3 className="text-sm font-medium">More chapters (optional)</h3>
            <p className="text-xs text-ink-soft">
              Anything after Result. Start each chapter with <code>## Heading</code>.
            </p>
          </div>
          <MarkdownEditor tall={false} label="More chapters" value={p.story} onChange={(v) => set("story", v)} placeholder="## What's next" />
        </div>
      </Section>

      <Section title="Gallery (process images)" field="gallery">
        <p className="-mt-2 text-sm text-ink-soft">Pick several at once. Shown after the Process part. Alt text is needed before publishing.</p>
        <GalleryEditor
          value={p.gallery}
          onChange={(v) => set("gallery", v)}
          onAdd={(img) => {
            setP((prev) => ({ ...prev, gallery: [...prev.gallery, img] }));
            setMessage(null);
          }}
        />
      </Section>

      <Section title="Links & SEO" field="links">
        <LinksEditor value={p.links} onChange={(v) => set("links", v)} />
        <Field
          label="Search description"
          field="seoDescription"
          hint={`Optional. Shown in Google and link previews; the summary is used when empty. ${(p.seoDescription ?? "").length}/300`}
        >
          <textarea
            className="admin-input min-h-20"
            value={p.seoDescription ?? ""}
            onChange={(e) => set("seoDescription", e.target.value || undefined)}
          />
        </Field>
      </Section>

      {id !== null && (
        <Section title="Danger zone">
          <button
            type="button"
            className="admin-btn border-red-200 text-red-700 hover:border-red-400"
            disabled={pending}
            onClick={() => {
              if (window.confirm(`Move "${p.title}" to the Trash? It disappears from the site; you can restore it from the Trash.`))
                start(() => deleteProject(id));
            }}
          >
            <IconTrash width={16} height={16} /> Move to Trash
          </button>
        </Section>
      )}

      <SaveBar pending={pending} message={message} error={error} dirty={dirty} />
    </form>
  );
}
