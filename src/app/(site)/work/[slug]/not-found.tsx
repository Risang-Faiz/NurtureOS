import { Emphasis } from "@/components/Emphasis";
import { TransitionLink } from "@/components/TransitionLink";
import { copy } from "@/content/copy";
import { PROJECT_WORLD } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";

/** A project slug that doesn't exist (or isn't published). */
export default function ProjectNotFound() {
  return (
    <main>
      <SkySection
        world={PROJECT_WORLD.top}
        aria-labelledby="nf-title"
        className="flex min-h-[100svh] flex-col items-start justify-center px-6 text-[var(--on-sky)] md:px-12"
      >
        <p className="meta-label opacity-85">404</p>
        <h1 id="nf-title" className="text-headline mt-3 max-w-4xl font-semibold drop-shadow-[0_2px_30px_rgb(10_42_143/0.3)]">
          <Emphasis text={copy.project.notFoundTitle} />
        </h1>
        <p className="mt-4 max-w-md text-lg leading-snug">{copy.project.notFoundLead}</p>
        <TransitionLink
          href="/#work"
          transitionLabel={copy.project.back}
          className="mt-8 inline-flex items-center gap-2 rounded-pill bg-white/85 px-5 py-2.5 font-semibold text-ink shadow-card backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white"
        >
          ← {copy.project.back}
        </TransitionLink>
      </SkySection>
    </main>
  );
}
