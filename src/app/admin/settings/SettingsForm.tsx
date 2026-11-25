"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Field, SaveBar, Section, Toggle } from "@/components/admin/fields";
import type { SettingsInput } from "@/lib/validation";
import { saveSettings } from "../actions";

export function SettingsForm({ initial }: { initial: SettingsInput }) {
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
