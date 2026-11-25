/**
 * Splits a project's markdown story into chapters at each "## Heading", so the
 * page can lay them out as numbered blocks (problem → role → process → result)
 * and drop the gallery in right after the process chapter.
 * Headings inside fenced code blocks are ignored.
 */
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
