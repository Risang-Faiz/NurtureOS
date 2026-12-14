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
    /** Under the record, for mouse users: it can be spun to turn the day. */
    dragHint: "give it a spin, the day turns with it",
    /** Experiment recordMusic: the record plays music. */
    music: {
      /** Caption while the pointer is on the centre dot. */
      dropHint: "…or drop the needle ♪",
      nowPlaying: "now playing",
      side: "Side A",
      /** The keyboard / screen-reader button under the chapter list. */
      play: "put on a record",
      stop: "lift the needle",
      /** Accessible names. */
      playLabel: (title: string) => `Play ${title}`,
      pauseLabel: (title: string) => `Pause ${title}`,
      loading: "dropping the needle…",
    },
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
    resume: "Résumé",
    again: "Watch the day again",
    starNote: "that star up there? that's Polaris.",
    /** Leave a star (src/effects/LeaveStar.tsx). */
    star: {
      leave: "Leave a star ✦",
      cancel: "Never mind",
      placing: "now click anywhere in the sky",
      higher: "a little higher, up in the sky",
      done: "Your star is up there ✦",
      doneNote: "it'll still be shining after dark",
      already: "You left one today ✦",
      error: "it slipped, try again?",
    },
    footer: (years: string, name: string, place: string) => `© ${years} ${name} · made on a hill in ${place}`,
  },
  sayHi: "Say hi",
  work: {
    title: "Things I *made*",
    intro: "A few favourites, planted on the hill. Each one has a story inside.",
    view: "View project",
    /** Shown when no project is featured yet. */
    emptyTitle: "Fresh work is still *growing*",
    emptyLead: "Nothing planted here just yet. Check back soon, or say hi in the meantime.",
  },
  project: {
    back: "Back to the hill",
    /** "Project 02 / 05" */
    position: (n: number, total: number) =>
      `Project ${String(n).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
    year: "Year",
    role: "Role",
    tags: "Tags",
    client: "Client",
    timeline: "Timeline",
    team: "Team",
    /** Headings of the four story parts. */
    chapters: { problem: "The problem", contribution: "My role", process: "Process", result: "Result" },
    story: "The story",
    process: "From the sketchbook",
    links: "Have a look",
    next: "Next up",
    allWork: "All work",
    hello: "Liked this one? Say hi",
    notFoundTitle: "This path *wanders off* the hill",
    notFoundLead: "There's no project here (yet). Maybe it moved, or was never planted.",
  },
  /** Owner-only draft preview (/preview/<id>). */
  preview: {
    metaTitle: "Preview",
    bannerDraft: "Preview of a draft · only you can see this page",
    bannerLive: "Preview · this project is published",
    back: "Back to editing",
  },
  /** Share pictures (Open Graph) and search snippets. */
  og: {
    homeMeta: (location: string) => `Portfolio · ${location}`,
    homeAlt: "The portfolio's name over a green hill under the morning sky",
    projectMeta: (year: number, role: string) => `Project · ${year} · ${role}`,
    projectAlt: "The project's title over a green hill in afternoon light",
    footer: (name: string) => `${name} · Portfolio`,
  },
  /** The ambient sound pill (bottom-left). */
  sound: {
    label: "Ambient sound",
    on: "Sound on",
    off: "Sound off",
  },
  /** Any other address that doesn't exist. */
  notFound: {
    title: "This path *wanders off* the hill",
    lead: "Nothing grows here. Maybe the link is old, or it was never planted.",
    back: "Back to the hill",
  },
  /** The secret night page (sun clicked 7 times, or "polaris" typed on the home page). */
  /** The hint for the secret, in the sky between Work and Thanks. */
  secretHint: {
    text: "psst… press the sun 7×",
    count: (n: number, total: number) => `${n} / ${total}, keep going ✦`,
    sr: "Psst, there's a secret on this page: type the word polaris anywhere.",
  },
  /** Tab title while the visitor is on another tab (TabMood). */
  tab: {
    title: (line: string, site: string) => `${line} · ${site}`,
    away: {
      morning: "good morning on the hill",
      noon: "it's noon on the hill",
      afternoon: "a slow afternoon on the hill",
      golden: "golden hour on the hill",
      sunset: "the sun's going down",
      night: "the stars are out",
    },
  },
  /** For people who open DevTools (TabMood). */
  consoleHello: {
    title: "✦ hello, curious one",
    body: (email: string) =>
      `This little hill was made by hand, frame by frame.\nIf you like poking around in here, we'd get along: ${email}\n(and there's more to find after dark)`,
  },
  night: {
    metaTitle: "After hours",
    meta: "Night · after hours on the hill",
    title: "You stayed for the *night*",
    lead: "Most people head home at sunset. You clicked the sun, or typed the magic word. Either way, welcome to the quiet part of the hill.",
    note: "Polaris hardly moves all night while everything else turns around it. A good star to find your way home by.",
    signoff: (name: string) => `Thanks for looking this closely. — ${name}`,
    starAlt: "The Polaris star, drawn in glowing pixel crosses",
    starCaption: "Polaris, up close. Hover to stir it.",
    /** Under the sign-off when visitors have left stars (VisitorStars). */
    visitorStars: (n: number) =>
      n === 1
        ? "The little warm star near Polaris was left by someone passing by."
        : `The ${n} little warm stars around Polaris were left by people passing by.`,
    back: "Back to the morning",
    transition: "After hours",
  },
} as const;
