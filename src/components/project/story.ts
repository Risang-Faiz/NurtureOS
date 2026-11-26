/**
 * Turns a project's story into numbered chapters for the project page:
 * the four parts (problem → my role → process → result, empty ones skipped),
 * then any extra chapters from the markdown `story` field, split at each
 * "## Heading" (headings inside fenced code blocks are ignored). The gallery
 * goes right after the Process part (or, for older projects that keep their
 * whole story in markdown, after the chapter whose heading sounds like it).
 */
import { copy } from "@/content/copy";
import type { Project } from "@/content/types";

export type StoryChapter = { heading: string; body: string };

export function splitStory(markdown: string): { intro: string; chapters: StoryChapter[] } {
  const intro: string[] = [];
  const chapters: { heading: string; body: string[] }[] = [];
  let inFence = false;

  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    const heading = inFence ? null : /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      chapters.push({ heading: heading[1], body: [] });
      continue;
    }
    (chapters.at(-1)?.body ?? intro).push(line);
  }

  return {
    intro: intro.join("\n").trim(),
    chapters: chapters.map((c) => ({ heading: c.heading, body: c.body.join("\n").trim() })),
  };
}

/** Index of the chapter the gallery belongs after (-1 = after the whole story). */
export function processChapterIndex(chapters: StoryChapter[]): number {
  return chapters.findIndex((c) => /process|making|sketch|how i/i.test(c.heading));
}

const PARTS = ["problem", "contribution", "process", "result"] as const;

export function projectChapters(
  project: Pick<Project, (typeof PARTS)[number] | "story">,
): { intro: string; chapters: StoryChapter[]; processAt: number } {
  const parts: StoryChapter[] = [];
  let processAt = -1;
  for (const key of PARTS) {
    const body = project[key].trim();
    if (!body) continue;
    if (key === "process") processAt = parts.length;
    parts.push({ heading: copy.project.chapters[key], body });
  }
  const { intro, chapters: extra } = splitStory(project.story);
  const chapters = [...parts, ...extra];
  if (processAt === -1) processAt = processChapterIndex(chapters);
  return { intro, chapters, processAt };
}
