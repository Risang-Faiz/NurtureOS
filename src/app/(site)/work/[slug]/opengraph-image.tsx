/** Share picture for one project: its title on the hill in afternoon light (+ the cover when it can be drawn). */
import { getProfile, getProject, getProjects } from "@/content";
import { copy } from "@/content/copy";
import { drawableCover, hillCard, OG_SIZE, plain } from "@/lib/og";

export const alt = copy.og.projectAlt;
export const size = OG_SIZE;
export const contentType = "image/png";

/** Prerender one picture per published project at build. */
export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.length ? projects.map((p) => ({ slug: p.slug })) : [{ slug: "none" }];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [project, profile] = await Promise.all([getProject(slug), getProfile()]);
  if (!project) {
    return hillCard({ sky: 2, meta: copy.og.homeMeta(profile.location), title: profile.name, footer: copy.og.footer(profile.name) });
  }
  return hillCard({
    sky: 2,
    meta: copy.og.projectMeta(project.year, plain(project.role)),
    title: project.title,
    lead: project.summary,
    footer: copy.og.footer(profile.name),
    cover: drawableCover(project.cover.url),
  });
}
