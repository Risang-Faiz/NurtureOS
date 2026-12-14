/**
 * Seed content — CLEARLY FAKE placeholders so the site looks complete.
 * Everything here gets replaced from /admin once Phase 4 lands.
 * Images point at /placeholder/* which renders a generated stand-in.
 */
import type { Profile, Project, SiteSettings, Track } from "./types";

const placeholder = (label: string, width = 1600, height = 1000) => ({
  url: `/placeholder/${encodeURIComponent(label)}?v=2&w=${width}&h=${height}`,
  alt: `Placeholder image: ${label}`,
  width,
  height,
});

const storyParts = (title: string) => ({
  problem: `*Placeholder.* This is where the story of **${title}** goes: what was broken, who it hurt, why it mattered.`,
  contribution: "*Placeholder.* What I did, who I worked with, how long it took.",
  process: "*Placeholder.* Sketches, wrong turns, the moment it clicked.",
  result: "*Placeholder.* What changed after it shipped.",
  story: "",
});

export const seedProfile: Profile = {
  name: "Polaris",
  headline: "Placeholder headline — designer & developer who likes making things *move*",
  bio: "Placeholder bio. Two or three honest sentences about who I am, what I make and why. Replace me in /admin.",
  skills: ["Placeholder skill A", "Placeholder skill B", "Placeholder skill C", "Placeholder skill D"],
  portrait: placeholder("Portrait", 900, 1200),
  currentStatus: "Placeholder status — currently building this website :)",
  socials: [
    { label: "GitHub", url: "https://example.com/github-placeholder" },
    { label: "LinkedIn", url: "https://example.com/linkedin-placeholder" },
    { label: "Instagram", url: "https://example.com/instagram-placeholder" },
  ],
  contactEmail: "hello@example.com",
  location: "Jakarta",
  timezone: "Asia/Jakarta",
};

const base = {
  gallery: [] as Project["gallery"],
  links: [{ label: "Placeholder link", url: "https://example.com" }],
  client: "Placeholder client",
  timeline: "Placeholder · 6 weeks",
  team: "",
  previousSlugs: [] as string[],
  published: true,
  createdAt: "2026-11-25T00:00:00.000Z",
  updatedAt: "2026-11-25T00:00:00.000Z",
  publishedAt: "2026-11-25T00:00:00.000Z",
};

const titles = [
  ["sample-project-one", "Sample Project One", 2026, "Placeholder role — design & build", ["placeholder", "web"]],
  ["sample-project-two", "Sample Project Two", 2025, "Placeholder role — product design", ["placeholder", "app"]],
  ["sample-project-three", "Sample Project Three", 2025, "Placeholder role — branding", ["placeholder", "identity"]],
  ["sample-project-four", "Sample Project Four", 2024, "Placeholder role — creative dev", ["placeholder", "webgl"]],
  ["sample-project-five", "Sample Project Five", 2024, "Placeholder role — illustration", ["placeholder", "art"]],
] as const;

export const seedProjects: Project[] = titles.map(([slug, title, year, role, tags], i) => ({
  ...base,
  slug,
  title,
  year,
  role,
  tags: [...tags],
  summary: `Placeholder summary for ${title}. One sentence on what it is and why it's worth a look.`,
  cover: placeholder(title),
  gallery: [placeholder(`${title} — process 1`), placeholder(`${title} — process 2`)],
  ...storyParts(title),
  featured: i < 4,
  sortOrder: i,
}));

export const seedSettings: SiteSettings = {
  secretEnabled: true,
  soundDefaultOn: false,
  secretPath: "night",
  contents: {},
  starsEnabled: true,
};

/**
 * Records for the Contents turntable (experiment recordMusic). The one entry
 * is a PLACEHOLDER made by scripts/make-placeholder-music.mjs; replace it with
 * the owner's own music (or royalty-free music licensed for the web).
 */
export const seedTracks: Track[] = [
  {
    id: "placeholder-loop",
    title: "Placeholder loop",
    credit: "placeholder, made by a script",
    license: "own work",
    src: "/music/placeholder-loop.mp3",
    durationSec: 24,
  },
];
