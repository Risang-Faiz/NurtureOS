"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { copy } from "@/content/copy";
import { Field, SaveBar, Section, Toggle } from "@/components/admin/fields";
import type { SettingsInput } from "@/lib/validation";
import { clearStars, saveSettings } from "../actions";

const CHAPTERS = [
  ["hero", "Hello"],
  ["about", "About"],
  ["work", "Work"],
  ["ending", "Thanks"],
] as const;

export function SettingsForm({ initial, starCount }: { initial: SettingsInput; starCount: number }) {
  const router = useRouter();
  const [s, setS] = useState<SettingsInput>(initial);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof SettingsInput>(k: K, v: SettingsInput[K]) => {
    setS((prev) => ({ ...prev, [k]: v }));
    setMessage(null);
  };

  return (
    <form
      className="space-y-5 pb-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await saveSettings(JSON.stringify(s));
          if (res.error) setError(res.error);
          else {
            setMessage("Saved.");
            router.refresh();
          }
        });
      }}
    >
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <Section title="Secret night page">
        <Toggle
          checked={s.secretEnabled}
          onChange={(v) => set("secretEnabled", v)}
          label="Secret page enabled"
          hint='Unlocked by clicking the sun 7 times or typing "polaris" on the home page.'
        />
        <Field label="Secret address" hint={`The page lives at /${s.secretPath || "…"}`}>
          <input className="admin-input max-w-xs" value={s.secretPath} onChange={(e) => set("secretPath", e.target.value.toLowerCase())} />
        </Field>
      </Section>
      <Section title="Visitor stars">
        <Toggle
          checked={s.starsEnabled}
          onChange={(v) => set("starsEnabled", v)}
          label="Visitors can leave a star"
          hint="At the Thanks section a visitor can hang one small star in the sky a day; they all shine on the secret night page. No names, no text, and no IP address is stored. Only shown while the secret page is on."
        />
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-ink-soft">
            {starCount} {starCount === 1 ? "star" : "stars"} so far
          </span>
          {starCount > 0 && (
            <button
              type="button"
              className="admin-btn"
              disabled={pending}
              onClick={() => {
                if (!window.confirm(`Remove all ${starCount} visitor stars? This can't be undone.`)) return;
                setError(null);
                start(async () => {
                  const res = await clearStars();
                  if (res.error) setError(res.error);
                  else {
                    setMessage("Stars cleared.");
                    router.refresh();
                  }
                });
              }}
            >
              Clear all stars
            </button>
          )}
        </div>
      </Section>
      <Section title="Contents section (02)">
        <p className="-mt-2 text-sm text-ink-soft">
          Your own words for the spinning-record chapter list. Leave a box empty to keep the default (shown in grey).
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" hint="Shown with a * before it and :) after it.">
            <input
              className="admin-input"
              placeholder={copy.contents.title}
              value={s.contents.title ?? ""}
              onChange={(e) => set("contents", { ...s.contents, title: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Intro">
              <textarea
                className="admin-input min-h-20"
                placeholder={copy.contents.intro}
                value={s.contents.intro ?? ""}
                onChange={(e) => set("contents", { ...s.contents, intro: e.target.value })}
              />
            </Field>
          </div>
          {CHAPTERS.map(([id, label]) => (
            <Field key={id} label={`Line for ${label}`}>
              <input
                className="admin-input"
                placeholder={copy.contents.chapters[id]}
                value={s.contents.chapters?.[id] ?? ""}
                onChange={(e) => set("contents", { ...s.contents, chapters: { ...s.contents.chapters, [id]: e.target.value } })}
              />
            </Field>
          ))}
        </div>
      </Section>
      <Section title="Sound">
        <Toggle
          checked={s.soundDefaultOn}
          onChange={(v) => set("soundDefaultOn", v)}
          label="Ambient sound on by default"
          hint="Recommended off: most browsers block autoplay anyway, and visitors can turn it on."
        />
      </Section>
      <SaveBar pending={pending} message={message} error={error} />
    </form>
  );
}
