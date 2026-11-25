/**
 * Site microcopy — the small words around the content (greetings, cues).
 * Lives in the content layer so components never hard-code text.
 * Tone (ref 14): casual, warm, a little playful. ":)" allowed, sparingly.
 */
export const copy = {
  greeting: {
    morning: "Good morning",
    afternoon: "Good afternoon",
    evening: "Good evening",
    /** "from Jakarta" */
    from: (place: string) => `from ${place}`,
    /** Shown before the visitor's clock is known (server render). */
    fallback: "Hello",
  },
  opening: {
    today: "Today",
    /** Pill in the top bar: "21.14 in Jakarta" */
    localTime: (time: string, place: string) => `${time} in ${place}`,
    scrollCue: "scroll to start the day :)",
    hillNote: "on this hill the day always starts in the morning",
  },
  hero: {
    chapter: "Hello",
  },
  contents: {
    title: "Contents",
    smile: ":)",
    intro: "Welcome to my little hill. Pick a chapter, or just keep scrolling and let the day happen.",
    navLabel: "Chapters",
    /** One short line per chapter, shown on the record and in the list. */
    chapters: {
      hero: "say hello",
      about: "who's behind this",
      work: "things I made",
      ending: "see you at sunset",
    },
    meta: {
      portfolio: "Portfolio",
      projects: (n: number) => `${n} ${n === 1 ? "project" : "projects"}`,
    },
  },
  about: {
    /** *word* = the one serif-italic word (ref 12). */
    title: (name: string) => `Hi, I'm *${name}*`,
    currently: "Currently",
    skills: "Things I like working with",
    basedIn: "Based in",
    localNow: (time: string) => `it's ${time} there right now :)`,
    portraitHint: "psst, try hovering",
  },
  ending: {
    title: "Thanks for watching",
    smile: ":)",
    lead: "The sun's going down on the hill. If something here made you go hm, or woah, I'd love to hear about it.",
    emailLabel: "Write to me",
    copy: "Copy",
    copied: "Copied ✦",
    elsewhere: "Elsewhere",
    again: "Watch the day again",
    starNote: "that star up there? that's Polaris.",
    footer: (years: string, name: string, place: string) => `© ${years} ${name} · made on a hill in ${place}`,
  },
  sayHi: "Say hi",
  work: {
    title: "Things I *made*",
    intro: "A few favourites, planted on the hill. Each one has a story inside.",
    view: "View project",
  },
  project: {
    back: "Back to the hill",
    /** "Project 02 / 05" */
    position: (n: number, total: number) =>
      `Project ${String(n).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
    year: "Year",
    role: "Role",
    tags: "Tags",
    story: "The story",
    process: "From the sketchbook",
    links: "Have a look",
    next: "Next up",
    allWork: "All work",
    hello: "Liked this one? Say hi",
    notFoundTitle: "This path *wanders off* the hill",
    notFoundLead: "There's no project here (yet). Maybe it moved, or was never planted.",
  },
} as const;
