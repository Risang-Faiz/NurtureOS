/**
 * /tokens — design token preview (development only; 404 in production).
 * Shows every static token from globals.css, the sky keyframes from the
 * palette, the live time-of-day variables, type, shape and shadow.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SKY_KEYFRAMES, sunFromHour } from "@/engine/palette";
import { SkyStill } from "@/engine/SkySection";
import { COLOR_GROUPS, LIVE_VARS } from "@/styles/tokens";
import { LiveVar, Swatch } from "./Swatch";

export const metadata: Metadata = { title: "Tokens", robots: { index: false, follow: false } };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="frost-card p-6 md:p-8">
      <h2 className="meta-label mb-5 text-ink-soft">{title}</h2>
      {children}
    </section>
  );
}

export default function TokensPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-12 md:px-8">
      <SkyStill world={{ t: 0.25, horizon: -0.2, cloudAlpha: 0 }} />

      <header className="pb-4 text-[var(--on-sky)]">
        <p className="meta-label opacity-80">Polaris · design tokens</p>
        <h1 className="text-headline mt-3 font-medium">
          One day on a <span className="serif-accent">hill</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm opacity-80">
          Drag the dev slider (bottom right) to see the live variables and card shadows follow the sun.
        </p>
      </header>

      <Section title="Colour">
        <div className="space-y-6">
          {COLOR_GROUPS.map((g) => (
            <div key={g.title}>
              <h3 className="mb-3 text-sm font-medium">{g.title}</h3>
              <div className="flex flex-wrap gap-4">
                {g.names.map((n) => (
                  <Swatch key={n} name={n} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Sky keyframes · src/engine/palette.ts">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
          {SKY_KEYFRAMES.map((k) => (
            <figure key={k.t}>
              <div
                className="relative h-40 overflow-hidden rounded-2xl"
                style={{ background: `linear-gradient(to bottom, ${k.zenith}, ${k.mid} 55%, ${k.horizon})` }}
              >
                {sunFromHour(k.hour).sunY > -0.1 && (
                  <span
                    className="absolute size-3 -translate-x-1/2 rounded-full"
                    style={{
                      left: `${sunFromHour(k.hour).sunX * 100}%`,
                      bottom: `${(0.12 + Math.max(0, sunFromHour(k.hour).sunY) * 0.74) * 100}%`,
                      background: k.sun,
                      boxShadow: `0 0 18px 6px ${k.sun}`,
                    }}
                  />
                )}
                <span className="absolute inset-x-0 bottom-0 h-5" style={{ background: k.grass }} />
              </div>
              <figcaption className="mt-2 text-xs">
                <div className="font-medium">{k.label}</div>
                <div className="font-mono text-ink-soft">t = {k.t}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section title="Live time-of-day variables · written by the sky engine">
        <div className="grid gap-2 md:grid-cols-2">
          {LIVE_VARS.map((v) => (
            <LiveVar key={v} name={v} />
          ))}
        </div>
      </Section>

      <Section title="Type">
        <div className="space-y-6">
          <div>
            <p className="meta-label text-ink-soft">display · Instrument Sans</p>
            <p className="text-display font-medium">Polaris</p>
          </div>
          <div>
            <p className="meta-label text-ink-soft">headline + one serif-italic word</p>
            <p className="text-headline font-medium">
              Made by hand, <span className="serif-accent">softly</span> rendered.
            </p>
          </div>
          <div className="max-w-xl">
            <p className="meta-label text-ink-soft">body</p>
            <p className="mt-1 text-lg leading-relaxed">
              Body text sits calm and readable. Placeholder copy: a short paragraph about a project, a
              process, a small win. Nothing shouts.
            </p>
          </div>
          <div>
            <p className="meta-label text-ink-soft">meta label</p>
            <p className="meta-label mt-1">Today · 07.42 · Jakarta</p>
          </div>
        </div>
      </Section>

      <Section title="Shape · shadow · motion">
        <div className="flex flex-wrap items-end gap-6">
          <div className="frost-card w-56 p-5">
            <p className="text-sm font-medium">Frost card</p>
            <p className="text-xs text-ink-soft">radius-card · shadow-card (follows the sun)</p>
          </div>
          <div className="w-56 rounded-card bg-white p-5 shadow-lift">
            <p className="text-sm font-medium">Lifted card</p>
            <p className="text-xs text-ink-soft">shadow-lift (hover state)</p>
          </div>
          <button
            type="button"
            className="rounded-pill bg-ink px-5 py-2.5 text-sm text-white transition duration-300 ease-soft hover:-translate-y-0.5"
          >
            Pill button
          </button>
          <div className="text-xs text-ink-soft">
            <p>ease-soft: cubic-bezier(0.22, 1, 0.36, 1)</p>
            <p>ease-drift: cubic-bezier(0.45, 0, 0.2, 1)</p>
          </div>
        </div>
      </Section>
    </main>
  );
}
