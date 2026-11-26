/**
 * The friendly 404 on the hill: afternoon sky, a short note and one way back.
 * Used for unknown projects and for any other address that doesn't exist.
 */
import { Emphasis } from "@/components/Emphasis";
import { TransitionLink } from "@/components/TransitionLink";
import { PROJECT_WORLD } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";

export function HillNotFound({ title, lead, href, label }: { title: string; lead: string; href: string; label: string }) {
  return (
    <main>
      <SkySection
        world={PROJECT_WORLD.top}
        aria-labelledby="nf-title"
        className="flex min-h-[100svh] flex-col items-start justify-center px-6 text-[var(--on-sky)] md:px-12"
      >
        <p className="meta-label opacity-85">404</p>
        <h1 id="nf-title" className="text-headline mt-3 max-w-4xl font-semibold drop-shadow-[0_2px_30px_rgb(10_42_143/0.3)]">
          <Emphasis text={title} />
        </h1>
        <p className="mt-4 max-w-md text-lg leading-snug">{lead}</p>
        <TransitionLink
          href={href}
          transitionLabel={label}
          className="mt-8 inline-flex items-center gap-2 rounded-pill bg-white/85 px-5 py-2.5 font-semibold text-ink shadow-card backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white"
        >
          ← {label}
        </TransitionLink>
      </SkySection>
    </main>
  );
}
