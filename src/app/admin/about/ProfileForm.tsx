"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Field, ImageField, LinksEditor, ListInput, SaveBar, Section } from "@/components/admin/fields";
import type { ProfileInput } from "@/lib/validation";
import { saveProfile } from "../actions";

export function ProfileForm({ initial }: { initial: ProfileInput }) {
  const router = useRouter();
  const [p, setP] = useState<ProfileInput>(initial);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof ProfileInput>(k: K, v: ProfileInput[K]) => {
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
          const res = await saveProfile(JSON.stringify(p));
          if (res.error) setError(res.error);
          else {
            setMessage("Saved. The public site is updated.");
            router.refresh();
          }
        });
      }}
    >
      <h1 className="text-2xl font-semibold tracking-tight">About</h1>

      <Section title="You">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" hint="Shown huge in the hero.">
            <input className="admin-input" value={p.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Contact email" hint="Shown in the ending section.">
            <input className="admin-input" type="email" value={p.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Headline" hint="Under your name. Wrap one word in *asterisks* to make it serif italic.">
              <input className="admin-input" value={p.headline} onChange={(e) => set("headline", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Bio">
              <textarea className="admin-input min-h-32" value={p.bio} onChange={(e) => set("bio", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Currently" hint='e.g. "building this website :)"'>
              <input className="admin-input" value={p.currentStatus} onChange={(e) => set("currentStatus", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Skills / stack" hint="Separate with commas. Also used as the vertical labels on the clouds.">
              <ListInput value={p.skills} onChange={(v) => set("skills", v)} />
            </Field>
          </div>
          <Field label="Location">
            <input className="admin-input" value={p.location} onChange={(e) => set("location", e.target.value)} />
          </Field>
          <Field label="Time zone" hint="For the live greeting, e.g. Asia/Jakarta.">
            <input className="admin-input" value={p.timezone} onChange={(e) => set("timezone", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Résumé link" hint="Optional.">
              <input className="admin-input" value={p.resumeUrl ?? ""} onChange={(e) => set("resumeUrl", e.target.value)} />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Portrait">
        <p className="-mt-2 text-sm text-ink-soft">Rebuilt from pixel crosses on the site. A clear face on a simple background works best.</p>
        <ImageField value={p.portrait} onChange={(v) => set("portrait", v)} folder="profile" aspect="aspect-[3/4]" />
      </Section>

      <Section title="Social links">
        <LinksEditor value={p.socials} onChange={(v) => set("socials", v)} />
      </Section>

      <SaveBar pending={pending} message={message} error={error} />
    </form>
  );
}
