/**
 * Content types — the shape of everything the site shows.
 * Components only ever see these types, never the storage behind them
 * (seed file today, Supabase in Phase 4).
 */

export type ImageAsset = {
  url: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
};

export type LinkItem = {
  label: string;
  url: string;
};

export type Project = {
  slug: string;
  title: string;
  year: number;
  role: string;
  tags: string[];
  summary: string;
  cover: ImageAsset;
  gallery: ImageAsset[];
  /** The story in four markdown parts. Any may be empty. */
  problem: string;
  contribution: string;
  process: string;
  result: string;
  /** Markdown: optional extra chapters after Result ("## Heading" splits them). */
  story: string;
  client: string;
  timeline: string;
  team: string;
  links: LinkItem[];
  featured: boolean;
  sortOrder: number;
  published: boolean;
  seoDescription?: string;
  previousSlugs: string[];
  createdAt: string; // ISO date
  updatedAt: string; // ISO date
  publishedAt?: string; // ISO date
};

export type Profile = {
  name: string;
  headline: string;
  bio: string;
  skills: string[];
  portrait: ImageAsset;
  currentStatus: string;
  socials: LinkItem[];
  contactEmail: string;
  location: string;
  /** IANA zone used for the live greeting, e.g. "Asia/Jakarta". */
  timezone: string;
  resumeUrl?: string;
};

/** Owner's own words for the Contents section (02). Empty = the default from copy.ts. */
export type ContentsText = {
  title?: string;
  intro?: string;
  chapters?: Partial<Record<"hero" | "about" | "work" | "ending", string>>;
};

export type SiteSettings = {
  secretEnabled: boolean;
  soundDefaultOn: boolean;
  /** Path of the night page, without the leading slash. */
  secretPath: string;
  contents: ContentsText;
  /** Visitors may leave a star at the Ending (shown on the night page). */
  starsEnabled: boolean;
};

/** A visitor's star: x 0…1 across the screen, y 0…1 down the sky (1 = horizon). */
export type SkyStar = { x: number; y: number };

/**
 * A record the Contents turntable can play (experiment recordMusic).
 * Only the owner's own music or royalty-free music licensed for the web.
 * Static files in public/music for now; later the same shape can come from
 * the database / Vercel Blob without touching components.
 */
export type Track = {
  id: string;
  title: string;
  /** Who made it, shown small under "now playing". */
  credit: string;
  /** Short licence note, e.g. "own work" or "CC0". */
  license: string;
  /** URL of the audio file (MP3/AAC, 128–160 kbps). */
  src: string;
  durationSec: number;
};
