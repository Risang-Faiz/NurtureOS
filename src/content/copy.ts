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
} as const;
