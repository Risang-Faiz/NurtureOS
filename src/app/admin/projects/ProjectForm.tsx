"use client";
/** Create / edit one project. All fields go to saveProject as one JSON payload. */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Field, GalleryEditor, ImageField, LinksEditor, ListInput, MarkdownEditor, SaveBar, Section, Toggle } from "@/components/admin/fields";
import { IconExternal, IconTrash } from "@/components/admin/icons";
import type { ProjectInput } from "@/lib/validation";
import { deleteProject, saveProject } from "../actions";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export function ProjectForm({ id, initial }: { id: number | null; initial: ProjectInput }) {
  const router = useRouter();
  const params = useSearchParams();
  const [p, setP] = useState<ProjectInput>(initial);
  const [slugTouched, setSlugTouched] = useState(id !== null);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(params.get("saved") ? "Created. Keep going :)" : null);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => {
    setP((prev) => ({ ...prev, [k]: v }));
    setMessage(null);
  };

  return (
    <form
      className="space-y-5 pb-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await saveProject(id, JSON.stringify(p));
          if (res?.error) setError(res.error);
          else {
            setMessage("Saved. The public site is updated.");
            router.refresh();
          }
        });
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin" className="text-sm text-ink-soft hover:text-ink">
            ← All projects
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{id === null ? "New project" : p.title || "Untitled"}</h1>
        </div>
        {id !== null && p.published && (
          <Link href={`/work/${p.slug}`} target="_blank" className="admin-btn">
            View live <IconExternal width={15} height={15} />
          </Link>
        )}
      </div>

      <Section title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title">
            <input
              className="admin-input"
              value={p.title}
              onChange={(e) => {
                set("title", e.target.value);
                if (!slugTouched) set("slug", slugify(e.target.value));
              }}
              required
            />
          </Field>
          <Field label="Slug" hint={`Address: /work/${p.slug || "…"}`}>
            <input
              className="admin-input"
              value={p.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", slugify(e.target.value));
              }}
              required
            />
          </Field>
          <Field label="Year">
            <input
              className="admin-input"
              type="number"
              min={1990}
              max={2100}
              value={p.year}
              onChange={(e) => set("year", Number(e.target.value))}
            />
          </Field>
          <Field label="My role">
            <input className="admin-input" value={p.role} onChange={(e) => set("role", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Tags" hint="Separate with commas.">
              <ListInput value={p.tags} onChange={(v) => set("tags", v)} placeholder="web, branding, webgl" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Summary" hint="One or two sentences for the card on the home page.">
              <textarea className="admin-input min-h-24" value={p.summary} onChange={(e) => set("summary", e.target.value)} />
            </Field>
          </div>
        </div>
        <div className="flex flex-wrap gap-6 pt-1">
          <Toggle checked={p.published} onChange={(v) => set("published", v)} label="Published" hint="Visible on the public site." />
          <Toggle checked={p.featured} onChange={(v) => set("featured", v)} label="Featured" hint="Shown on the home page hill." />
        </div>
      </Section>

      <Section title="Cover">
        <ImageField value={p.cover} onChange={(v) => set("cover", v)} folder="projects" />
      </Section>

      <Section title="Story">
        <p className="-mt-2 text-sm text-ink-soft">
          Markdown. Suggested headings: <code>## The problem</code>, <code>## My role</code>, <code>## Process</code>,{" "}
          <code>## Result</code>. Use <code>*word*</code> for italics.
        </p>
        <MarkdownEditor value={p.story} onChange={(v) => set("story", v)} />
      </Section>

      <Section title="Gallery (process images)">
        <GalleryEditor
          value={p.gallery}
          onChange={(v) => set("gallery", v)}
          onAdd={(img) => {
            setP((prev) => ({ ...prev, gallery: [...prev.gallery, img] }));
            setMessage(null);
          }}
        />
      </Section>

      <Section title="Links & SEO">
        <LinksEditor value={p.links} onChange={(v) => set("links", v)} />
        <Field label="Search description" hint="Optional. Shown in Google and link previews (max 300 characters).">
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
              if (window.confirm(`Delete "${p.title}" for good? This can't be undone.`)) start(() => deleteProject(id));
            }}
          >
            <IconTrash width={16} height={16} /> Delete project
          </button>
        </Section>
      )}

      <SaveBar pending={pending} message={message} error={error} />
    </form>
  );
}
