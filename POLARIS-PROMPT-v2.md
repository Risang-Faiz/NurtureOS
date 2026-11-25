⚠️ BIG NOTE — MODIFIED COMMAND ⚠️
This brief REPLACES every earlier Polaris brief or prompt (POLARIS-START-PROMPT.md, older CLAUDE.md, docs/design-brief.md, prd.md). Where anything conflicts, this message wins. Rewrite those files to match it.

# Polaris — my personal portfolio website

## Goal
A personal website where I show my portfolio and make people go "woah".
It must be beautiful, over-crafted and full of motion, but NOT random: everything belongs to one world and one story.

## The vibe
Inspired by the *feeling* of Porter Robinson's album **Nurture**: nature and technology living together.
- Endless green grass, big blue sky, sunlight, wind, soft clouds.
- Earnest, hopeful, warm, a bit nostalgic. It should feel handmade and human, not corporate.
- Technology appears *inside* nature: small pixel/dither artifacts, glitches, scan lines, digital particles in the grass and sky, like the world is softly rendered by a computer.
- Do NOT recreate the album artwork, and don't use the album name, song titles, lyrics or the artist's name anywhere on the site. Capture the mood only.

## The concept: "One day on a hill"
The whole site is ONE journey. Visitors arrive in the sky, fall through the clouds, land on a green hill where my work is displayed, and leave at sunset.
**Scrolling moves time forward:** morning → noon → afternoon → sunset → (night = secret page).
The sky color, light direction and shadows change smoothly with scroll position.

## Design references (folder "Design References/")
Look at every image. Extract a few frames from each video too. Each reference has ONE job. If an element has no job below, it doesn't go on the site.

| Ref | Job | Where |
|---|---|---|
| 1. Sun | FOUNDATION: sky gradient (deep blue → pale haze), thin sun-arc line, calm tiny type | Whole site |
| 2. Focal Point | TRANSITIONS: clouds sliced into vertical strips that shift between sections; small ✦ sparkles; vertical labels | Hero + every section change |
| 10. Next-level digital | LAYOUT: rounded white/frosted cards floating over green rolling hills | About, Work |
| 14. two different | TONE: playful, hand-drawn marks and scribbles, casual friendly copy, "Contents :)" record index, "Thanks for watching" ending | Copywriting + accents everywhere |
| 12. advertisement words | SPECIAL MOMENTS ONLY: an image assembling from dither/pixel particles; grotesk headline with one serif-italic word | My portrait, project covers, secret page (max 3 places) |
| 3. TwelveLabs / 5. Главная | UI DETAIL: one iridescent "thread" that winds down the page connecting my projects; small iridescent ring indicators | Work section only |

All other references (4, 6, 7, 8, 9, 11, 13, 15) are NOT used.

## Visual language
- **Palette:** sky blues (cobalt → pale haze), grass greens (fresh spring green → deep meadow), cloud white, warm sunlight yellow; sunset adds peach and pink; night is deep navy-green.
- **Texture:** soft film grain everywhere; dither/pixel used as the "technology layer" on top of nature.
- **Type:** clean grotesk for headlines and body; tiny wide-tracked meta labels; one serif italic for emphasis; hand-drawn scribbles/arrows as accents.
- **Shape:** rounded cards, soft shadows, a lot of air.
- **Sound (optional):** a soft ambient wind/birds loop, OFF by default, with a small toggle. Royalty-free or my own audio only.

## Site structure

```
PUBLIC
/ Home — one long scroll page, scroll = time of day
  0. Opening   — sky opens, sun arc draws itself; live greeting "Good morning/afternoon/evening from Jakarta"
  1. Hero      — my name huge in the sky, clouds slice apart (ref 2), wind moves the grass at the bottom
  2. Contents  — a spinning record used as a table of contents (ref 14); click a chapter to jump there
  3. About     — floating cards over the hill (ref 10): portrait assembling from dither particles (ref 12),
                 short bio, skills/stack, a "currently" status line
  4. Work      — 3–6 featured projects as floating cards on the hill, linked by the iridescent thread (ref 3/5);
                 hover = card lifts and the grass bends around it; click = project page
  5. Ending    — sunset, "Thanks for watching :)" (ref 14), contact + socials, the Polaris star appears in the sky

/work/[slug] — project detail page, one shared template:
  dither cover reveal (ref 12) → the problem → my role → process (images) → result → links → "next project"
  page transitions use the cloud-slice effect (ref 2)

/[secret] — night version of the same hill: star particles, dither, Polaris shining (ref 12).
  Unlocked by an easter egg: clicking the sun 7 times, or typing "polaris" anywhere on the home page.

PRIVATE (me only)
/login → /admin
```

## How people use it
- **Visitor in a hurry (HR, client):** "woah" within 5 seconds from the hero; sees my best work within 30 seconds via Contents or scrolling; can reach contact in one click from anywhere.
- **Curious visitor:** reads project stories, plays with the effects, finds the secret page.
- **Me:** I update the portfolio from /admin without touching code:
  - Projects: create / edit / reorder / publish-unpublish / mark as featured; upload cover + gallery images; write the story in markdown with live preview.
  - About: bio, skills, portrait, "currently" status, social links, contact email.
  - Site settings: turn the secret page and the sound toggle on/off.

## Data model (starting point; propose improvements)
- **Project:** slug, title, year, role, tags[], summary, cover image, gallery images[], story (markdown), links[], featured, sort order, published.
- **Profile:** name, headline, bio, skills[], portrait image, current status, socials[], contact email.
- **SiteSettings:** secret page enabled, sound enabled by default.
Seed it with clearly fake placeholder projects so the site looks complete; I'll replace them in /admin. Components must read from the data layer, never hard-code content.

## Tech
- Next.js (App Router) + TypeScript + Tailwind CSS, deployed on Vercel.
- Motion: GSAP + ScrollTrigger, Lenis smooth scroll.
- Graphics: WebGL (React Three Fiber or custom shaders) for the sky, clouds, wind-blown grass and dither particles.
- Data: Postgres (Neon or Supabase) with an ORM (Drizzle or Prisma). Images in Supabase Storage or Vercel Blob.
- Auth: single user. Every /admin page and every write API checks the session on the server. Secrets in environment variables only.
- No Google Apps Script / Google Sheets.

## Quality bar
- 60fps on a mid-range laptop. Pause offscreen canvases. Lazy-load heavy scenes.
- Respect prefers-reduced-motion with a calm static version.
- Desktop first, but phones must still feel good (lighter effects are fine).
- Readable text contrast over the sky; keyboard focus states; alt text for images.
- SEO basics + a nice share image (OG) for each page.
- Each effect lives in its own component in src/effects/ with a short header comment explaining how it works.

## How to work with me
I review everything. Small inspectable steps, never wholesale rewrites. Commit after each working step.

**Step 0 — do this first, no code:**
1. Look at all references, then explain back in simple words: the concept, what each page and section does, which reference drives it, and how you'd build each effect technically.
2. Point out anything risky, too heavy, or unclear, and suggest a better option where you have one.
3. Write CLAUDE.md (short working rules + stack) and docs/brief.md (this brief, cleaned up).
4. Wait for my OK.

**Then build in phases, stopping for my review after each step:**
- **Phase 1 — Foundation:** scaffold Next.js in this folder (keep "Design References/" untouched), folder structure, typed content layer with seed data, design tokens shown on a /tokens preview page, Lenis + GSAP setup, reduced-motion handling, and the "sky engine": the sky that changes time of day with scroll, plus a dev-only slider to scrub it.
- **Phase 2 — Home:** Opening + Hero → Contents → About → Work → Ending, one section at a time.
- **Phase 3 — Project page:** the /work/[slug] template + cloud-slice page transitions.
- **Phase 4 — Backstage:** database, image storage, auth, /admin.
- **Phase 5 — Secret + polish + launch:** secret night page, sound toggle, performance pass, mobile pass, SEO/OG, deploy to Vercel.

Start with Step 0 now.
