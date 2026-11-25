/**
 * The home page's day: which chapter happens at which time.
 * Used by the home sections now, and by the Contents record in Phase 2.
 */
export const HOME_CHAPTERS = [
  { id: "opening", number: "00", title: "Opening", t: 0.0 },
  { id: "hero", number: "01", title: "Hello", t: 0.08 },
  { id: "contents", number: "02", title: "Contents", t: 0.25 },
  { id: "about", number: "03", title: "About", t: 0.42 },
  { id: "work", number: "04", title: "Work", t: 0.6 },
  { id: "ending", number: "05", title: "Thanks", t: 0.8 },
] as const;

export type ChapterId = (typeof HOME_CHAPTERS)[number]["id"];
