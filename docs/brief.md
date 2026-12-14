# Polaris — project brief

> Source: POLARIS-PROMPT-v2.md (cleaned up). This file replaces every earlier Polaris brief
> (POLARIS-START-PROMPT.md, older CLAUDE.md, docs/design-brief.md, prd.md).
> Section 10 holds the Step 0 decisions, approved by the owner on 2026-11-25.

---

## 1. Goal
A personal portfolio website that makes people go "woah".
Beautiful, over-crafted and full of motion, but never random: everything belongs to one world and one story.

## 2. Vibe
Nature and technology living together (inspired by the *feeling* of a certain album; mood only).
- Endless green grass, big blue sky, sunlight, wind, soft clouds.
- Earnest, hopeful, warm, a little nostalgic. Handmade and human, not corporate.
- Technology lives *inside* nature: small pixel/dither artifacts, glitches, scan lines, digital particles
  in the grass and sky, as if the world is softly rendered by a computer.
- **Never** use the album name, song titles, lyrics, artist name, or recreate the album artwork.

## 3. Concept: "One day on a hill"
The whole site is one journey: arrive in the sky → fall through the clouds → land on a green hill where
the work is shown → leave at sunset.
**Scrolling moves time forward:** morning → noon → afternoon → sunset → (night = secret page).
Sky color, light direction and shadows change smoothly with scroll position.

## 4. Design references (`Design References/`, read-only)
Each reference has exactly one job. If an element has no job here, it does not go on the site.

| Ref | Job | Where |
|---|---|---|
| 1. Sun | FOUNDATION: sky gradient (deep blue → pale haze), thin sun-arc line, calm tiny type | Whole site |
| 2. Focal Point | TRANSITIONS: clouds sliced into vertical strips that shift between sections; small ✦ sparkles; vertical labels | Hero + every section change |
| 10. Next-level digital | LAYOUT: rounded white/frosted cards floating over green rolling hills | About, Work |
| 14. two different | TONE: playful hand-drawn marks and scribbles, casual friendly copy, "Contents :)" record index, "Thanks for watching" ending | Copy + accents everywhere |
| 12. advertisement words | SPECIAL MOMENTS ONLY: image assembling from dither/pixel particles; grotesk headline with one serif-italic word | Portrait, project covers, secret page (max 3 places) |
| 3. TwelveLabs / 5. Главная | UI DETAIL: one iridescent "thread" winding down the page connecting projects; small iridescent ring indicators | Work section only |
| 13. Hero Cursor | LIQUID CURSOR: the cursor stirs the picture like liquid (ripples spread, the cells are dragged along, then everything settles); motion only, site colours, not its thermal palette | About portrait + night picture (inside existing dither moments) + the Opening sky (water ripples, not dither) |

Not used: 4, 6, 7, 8, 9, 11, 15. (Ref 13 added by the owner on 2026-11-27, see 10.14.)

## 5. Visual language
- **Palette:** sky blues (cobalt → pale haze), grass greens (fresh spring → deep meadow), cloud white,
  warm sunlight yellow; sunset adds peach and pink; night is deep navy-green.
- **Texture:** soft film grain everywhere; dither/pixel as the "technology layer" on top of nature.
- **Type:** clean grotesk for headlines and body; tiny wide-tracked meta labels; one serif italic for
  emphasis; hand-drawn scribbles/arrows as accents.
- **Shape:** rounded cards, soft shadows, lots of air.
- **Sound (optional):** soft ambient wind/birds loop, OFF by default, small toggle. Royalty-free or own audio only.

## 6. Site structure

### Public
**`/` Home** — one long scroll, scroll = time of day
0. **Opening** — sky opens, sun arc draws itself; live greeting "Good morning/afternoon/evening from Jakarta".
1. **Hero** — name huge in the sky, clouds slice apart (ref 2), wind moves the grass at the bottom.
2. **Contents** — spinning record as table of contents (ref 14); click a chapter to jump there.
3. **About** — floating cards over the hill (ref 10): portrait assembling from dither particles (ref 12),
   short bio, skills/stack, a "currently" status line.
4. **Work** — 3–6 featured projects as floating cards on the hill, linked by the iridescent thread (ref 3/5).
   Hover = card lifts and the grass bends around it; click = project page.
5. **Ending** — sunset, "Thanks for watching :)" (ref 14), contact + socials, the Polaris star appears.

**`/work/[slug]`** — project detail, one shared template:
dither cover reveal (ref 12) → the problem → my role → process (images) → result → links → "next project".
Page transitions use the cloud-slice effect (ref 2).

**Secret page** — night version of the same hill: star particles, dither, Polaris shining (ref 12).
Unlocked by an easter egg: clicking the sun 7 times, or typing "polaris" anywhere on the home page.

### Private (owner only)
`/login` → `/admin`

## 7. How people use it
- **Visitor in a hurry (HR, client):** "woah" within 5 s from the hero; sees best work within 30 s via
  Contents or scrolling; contact is one click away from anywhere.
- **Curious visitor:** reads project stories, plays with the effects, finds the secret page.
- **Owner:** updates everything from /admin without touching code:
  - Projects: create / edit / reorder / publish-unpublish / mark featured; upload cover + gallery;
    write the story in markdown with live preview.
  - About: bio, skills, portrait, "currently" status, social links, contact email.
  - Site settings: secret page on/off, sound toggle on/off.

## 8. Data model (starting point)
- **Project:** slug, title, year, role, tags[], summary, cover image, gallery images[], story (markdown),
  links[], featured, sort order, published.
- **Profile:** name, headline, bio, skills[], portrait image, current status, socials[], contact email.
- **SiteSettings:** secret page enabled, sound enabled by default.

Seed with clearly fake placeholder projects so the site looks complete. Components read from the data
layer and never hard-code content.

## 9. Tech & quality
- Next.js (App Router) + TypeScript + Tailwind CSS on Vercel.
- GSAP + ScrollTrigger, Lenis smooth scroll.
- WebGL (React Three Fiber / custom shaders) for sky, clouds, wind-blown grass, dither particles.
- Postgres (Neon or Supabase) + ORM (Drizzle or Prisma); images in Supabase Storage or Vercel Blob.
- Single-user auth; every /admin page and write API checks the session on the server; secrets in env vars.
- No Google Apps Script / Google Sheets.
- 60fps on a mid-range laptop; pause offscreen canvases; lazy-load heavy scenes.
- `prefers-reduced-motion` → calm static version.
- Desktop first; phones still feel good (lighter effects OK).
- Readable contrast over the sky; keyboard focus states; alt text.
- SEO basics + OG share image per page.
- Each effect in its own component in `src/effects/` with a short header comment on how it works.

### Phases (stop for review after each step)
- **Phase 1 — Foundation:** scaffold Next.js here (leave `Design References/` untouched), folders, typed
  content layer + seed data, design tokens on a `/tokens` preview page, Lenis + GSAP, reduced-motion
  handling, the sky engine (sky changes time of day with scroll) + dev-only time slider.
- **Phase 2 — Home:** Opening + Hero → Contents → About → Work → Ending, one section at a time.
- **Phase 3 — Project page:** `/work/[slug]` template + cloud-slice page transitions.
- **Phase 4 — Backstage:** database, image storage, auth, /admin.
- **Phase 5 — Secret + polish + launch:** secret night page, sound toggle, performance pass, mobile pass,
  SEO/OG, deploy to Vercel.

---

## 10. Step 0 decisions (approved 2026-11-25)

### 10.1 Architecture
- **One world canvas.** A single fixed R3F canvas behind the page renders sky, sun, clouds, hill and grass.
  DOM content scrolls on top. Extra canvases only for the dither moments, lazy-loaded, paused offscreen.
- **Sky engine.** One number `t` (0 = morning … 0.8 = sunset, 1 = night) mapped from scroll position by
  ScrollTrigger. Shaders read it as a uniform; the DOM reads it as CSS variables (`--sky-top`,
  `--sun-x`, `--shadow-x/y`, `--text-on-sky`), so card shadows follow the sun.
- **CSS sky first.** A plain CSS gradient sky renders instantly; WebGL fades in when ready (protects the
  5-second "woah" and Core Web Vitals).
- **Content layer as a repository** (`getProfile()`, `getProjects()`, `getProject(slug)`, `getSettings()`):
  seed implementation now, Supabase implementation in Phase 4, components unchanged.
- **Static public pages** with on-demand revalidation when /admin saves.
- **Backstage:** Supabase for Postgres + Storage + Auth (one account, one dashboard) with Drizzle ORM.
  Login allowed for one email only; checked in middleware and again in every server action.

### 10.2 Effects plan
| Effect | Ref | How |
|---|---|---|
| Sky gradient + sun arc | 1 | Fragment shader gradient driven by `t`; sun arc as an SVG path drawn with stroke-dashoffset; tiny meta type in DOM |
| Clouds | 2 | Shader clouds (fbm noise) so they can turn peach at sunset; photo-cloud texture as an option |
| Cloud-slice transition | 2 | Same cloud layer cut into N vertical strips in the shader (`floor(uv.x*N)` → per-strip Y offset) animated by GSAP between sections; for route changes a full-screen overlay closes, the route changes, then it opens |
| ✦ sparkles + vertical labels | 2 | SVG sparkles that twinkle; `writing-mode: vertical-rl` labels |
| Grass + wind | — | Instanced blades, vertex shader bends them with noise-based wind; blade count scales with device (≈ 40k desktop, ≈ 8k phone, none on reduced motion) |
| Grass bends around hovered card | 10 | Hovered card's screen position → uniform → blades within a radius lean away |
| Floating frosted cards | 10 | DOM cards, `backdrop-filter` blur, soft shadow following the sun; GSAP lift on hover |
| Spinning record index | 14 | SVG record, chapter names on circular text paths, slow rotation; click → Lenis `scrollTo`; plus an accessible plain list for keyboard/screen readers |
| Scribbles | 14 | Hand-drawn SVG paths drawn in with stroke animation when they enter view |
| Dither assembly | 12 | Sample the image on a grid (canvas `getImageData`), one point per cell; points fly in from scatter to grid in a points shader; ordered-dither look in the fragment shader |
| Iridescent thread + rings | 3/5 | SVG path through the project cards, recomputed on resize, drawn with scroll; animated hue-shifting gradient + soft glow; small conic-gradient rings as indicators (WebGL ribbon as a later upgrade) |
| Film grain | — | Fixed CSS overlay with a small noise texture, stepped animation, `pointer-events: none` |
| Polaris star | — | Shader glow + cross flare in the world canvas, appears near the end of scroll |

### 10.3 Data model additions
- Project: `coverAlt`, gallery items `{ url, alt, caption, width, height }`, links `{ label, url }`,
  `seoDescription`, `createdAt`, `updatedAt`, `publishedAt`.
- Profile: `location` ("Jakarta"), `timezone` ("Asia/Jakarta") for the live greeting,
  socials `{ label, url }`, `resumeUrl` (optional).
- SiteSettings: `secretEnabled`, `soundDefaultOn`, `secretPath`.

### 10.4 Defaults in use until the owner says otherwise
- Live greeting uses Jakarta's real time; the sky still always starts at morning (part of the story).
- Secret page at a fixed path (`/night`, stored in `SiteSettings.secretPath`), switchable from /admin.
- Database: Supabase + Drizzle.
- Portrait, audio, scribbles: placeholders until the owner provides real ones.
- Fonts: Instrument Sans (grotesk) + Instrument Serif Italic (accent), via next/font.
- Domain: not decided yet.
- `Design References/` is git-ignored (third-party images, not ours to publish).

### 10.5 Phase 1 as built
- Sky time per home chapter (`src/engine/schedule.ts`): Opening 0, Hello 0.08, Contents 0.25,
  About 0.42, Work 0.6, Thanks 0.8. Night (1.0) is reserved for the secret page.
- Sky keyframes (`src/engine/palette.ts`): Morning 0, Noon 0.25, Afternoon 0.5, Golden hour 0.65,
  Sunset 0.8, Night 1.
- Reduced motion: Lenis is off (native scroll); the sky still follows scroll because the visitor drives it.

### 10.6 Phase 2 as built so far
- The engine now blends a whole **world state** per section, not only time: `t`, `horizon`
  (screen-y of the horizon), `eye` (camera height), `cloudBase/cloudHeight/cloudAlpha`, `slice`
  (0 whole bank → 1 sliced strips → >1 strips drift away), `arc` and `labels` (overlay opacities).
  Values per chapter live in `src/engine/schedule.ts`.
- Story of the first two chapters: Opening = above a sea of clouds looking up, sun rising, sun arc
  draws itself, greeting with Jakarta's real time. Hello = the bank slices into strips (ref 2) with
  skills as vertical serif-italic labels and ✦ sparkles, the camera drops to the grass, the name rises.
  Scrolling on, the strips float away and the meadow opens up.
- Sun path is a smooth arc derived from the hill clock (sunrise 06.00, sunset 18.36), shared by the
  WebGL sun and the SVG arc (`src/engine/projection.ts`).
- Microcopy lives in `src/content/copy.ts`.
- Contents (noon): "*Contents :)" + intro + numbered chapter list on the left, spinning record on
  the right (`src/effects/RecordIndex.tsx`). Each chapter is a groove with its name on a circular
  text path; hovering a groove or list item swings the tonearm onto that groove and slows the
  record; clicking jumps there (Lenis). The record spins faster while the page scrolls and only
  animates while on screen. The list is the keyboard/screen-reader path; the SVG is aria-hidden.
  Bottom meta row: name · Portfolio · N projects · year range (from content).
- About (afternoon, on the hill): floating cards over the meadow (ref 10). Dark portrait card where
  the photo assembles from dithered "+" crosses and scatters under the cursor
  (`src/effects/DitherPortrait.tsx`, 2D canvas, runs only while moving). White bio card
  "Hi, I'm *Name*", meadow-tinted glass cards for skills and "Currently" (pulsing dot), white
  "Based in" card with live local time. Cards rise from the grass once, then drift gently.
- Text fields support `*word*` to set one word in serif italic (`src/components/Emphasis.tsx`);
  the seed headline uses it. Owner can do the same from /admin later.
- Work (golden hour): "Things I *made*" + featured projects (max 6) as frosted cards zig-zagging
  down the hill (stacked on phones). One iridescent thread (`src/effects/IridescentThread.tsx`)
  is drawn through the cards as you scroll, shimmering lime → pink → lilac → sky; a ring at each
  card fills as the thread reaches it. Hover/focus lifts the card and bends the WebGL grass away
  from its bottom edge (`src/engine/grass-push.ts` → Meadow shader). Cards link to
  `/work/[slug]` (built in Phase 3, see 10.8).
- Work cards (revised): a "print" pinned to the hill. Cover framed inside a warm paper card,
  card tilted ±1.3–1.5° (hand-placed, ref 14) and straightening on hover, meta row
  "01 — 2026" on the cover, big title, round arrow that turns on hover, tags in serif italic
  separated by ✦. Placeholder covers are small generated landscapes (5 times of day).
- Thanks (sunset): "Thanks for watching :)", lead line, contact card (mailto + copy), socials,
  "Watch the day again" (scrolls to morning), footer. The Polaris star (sky shader, world
  channel `star`) fades in from golden hour and shines at sunset, top-right.
- A "Say hi" pill appears top-right after the Opening (hidden at the Thanks section), so
  contact is one click away from anywhere on the page.

### 10.7 Backstage: how content gets in, and who can change it (built, moved ahead of Phase 3)
- **Changed from 10.1:** no Supabase Auth. A self-contained single-owner login is simpler and needs
  no third-party account: `OWNER_EMAIL` + `OWNER_PASSWORD_HASH` (scrypt, `npm run hash-password`)
  + `SESSION_SECRET`. Session = signed JWT (HS256) in an httpOnly, SameSite=Lax cookie, 7 days.
- **Database:** Postgres via Drizzle (`src/db/schema.ts`, migrations in `drizzle/`). Locally an
  embedded Postgres (PGlite, `.data/pglite`) starts itself and is seeded with the fake content.
  Production: any Postgres (`DATABASE_URL`, Supabase or Neon) + `npm run db:migrate`.
  Without a database the site serves the read-only seed and /admin says so.
- **Images:** production on Vercel Blob (`BLOB_READ_WRITE_TOKEN`), locally in `.data/uploads`.
  Server checks type (JPG/PNG/WebP/AVIF/GIF), size (≤10 MB) and real dimensions.
- `/admin` (Projects / About / Settings): create, edit, delete, reorder, publish/unpublish,
  feature, cover + gallery upload with alt text and captions, markdown story with live preview,
  links, SEO description; About fields, portrait, skills, socials; secret page + sound settings.
- Public pages read through cached functions (`use cache`, tag `content`); every save calls
  `updateTag("content")` so the site updates on the next visit.
- Protection in layers: (1) Proxy redirects `/admin*` without a valid session; (2) the admin
  layout re-checks the owner on the server; (3) every Server Action calls `assertOwner()` and
  validates input with zod; (4) Next's Server Action origin check blocks cross-site posts;
  (5) login: generic error, max 5 failures per 15 min per client (hashed key in DB);
  (6) RLS enabled on every table with no policies, so nothing but the server's own DB role can
  read or write (matters on Supabase, whose REST API is public); (7) secrets only in env vars.

### 10.8 Phase 3 as built: project page + cloud-slice transitions
- `/work/[slug]` (`src/components/project/ProjectView.tsx`), one template for every project:
  back pill + "Project 02 / 05" → meta (year — role), huge title, summary, Year/Role/Tags card →
  **dither cover reveal** (`src/effects/DitherCover.tsx`: the cover assembles from pixel crosses on
  a dark frame, then the real photo fades in; reduced motion shows the photo straight away) →
  the story on a paper sheet over the grass → links → "Next up" with a peek of the next cover →
  "All work" + "Liked this one? Say hi" (mailto).
- The story is the project's markdown split at each `## Heading` into numbered chapters
  (`src/components/project/story.ts`), heading on the left (sticky on desktop), text on the right.
  The gallery ("From the sketchbook") goes right after the chapter whose heading mentions
  process / making / sketch, otherwise after the whole story. Raw HTML in markdown is never
  rendered; external links open in a new tab.
- Sky on a project page (`PROJECT_WORLD` in `src/engine/schedule.ts`): afternoon with the title in
  open sky → the story over the grass → golden hour at "Next up".
- Published projects are prerendered at build; a project added later from /admin renders on its
  first visit, then is cached. Unknown or unpublished slugs show a friendly "wanders off the hill"
  page (marked `noindex`). Each page has its own title, description and share image (the cover).
  `SITE_URL` (optional on Vercel) makes share-image links absolute.
- **Cloud-slice page transitions** (`src/effects/CloudSliceTransition.tsx` +
  `src/components/TransitionLink.tsx`): 8 vertical strips of one cloud picture (tinted by the live
  sky) slide in from above and below until the screen is covered, the destination's name shows on
  the cloud, the route changes underneath, the page jumps to the top or to `#work`, then the
  strips slide away. Ctrl/⌘/middle-click still open new tabs; reduced motion = plain navigation.
  Used by the Work cards, "Back to the hill", "Next up" and "All work".
- Coming back to the home page no longer replays the opening veil and greeting animation
  (`<html data-opened>` after the first route change).

### 10.9 Phase 5a as built: the secret night page
- **Address:** `/<secretPath>` (`/night` by default), route `src/app/(site)/[secret]/page.tsx`. Switched
  off in /admin → Settings, or any other one-segment address, gives a real 404 (the hill 404,
  `src/components/HillNotFound.tsx`). The page is `noindex`. Changing the address in /admin works
  without a redeploy (the new one renders on its first visit). Addresses the site already uses
  (work, admin, login, tokens, …) are refused by validation.
- **Finding it** (`src/effects/SecretEgg.tsx`, home page only): click the sun 7 times (each click
  within 1.6 s of the last), or type "polaris" anywhere outside a form field. The sun lives in
  WebGL, so the click is matched against the sun's projected position (same maths as the shader);
  the cursor turns into a pointer over it and every click sends out a soft ring that grows. Leaves
  through the cloud-slice transition, labelled "After hours".
- **The page** (`src/components/night/NightView.tsx`, world `NIGHT_WORLD` in `schedule.ts`): the
  same hill at t = 1, clouds gone, a twinkling star field in the sky shader
  (`src/effects/glsl/stars.ts`, fades in past t 0.84 so the home page never shows it), Polaris at
  full shine, and "Polaris, up close" assembling from dithered pixel crosses (the third and last
  dither moment), sampled from `public/night/polaris.svg`. Note + sign-off with the owner's name,
  one way out: "Back to the morning". Words live in `copy.night`.
- Night light on the grass is cool moonlight now (palette Night `sun` = `#9fc8c4`), so blade
  tips no longer glow orange after dark.

### 10.10 Phase 5b as built: ambient sound
- A small "Sound off / Sound on" pill bottom-left on every public page (`src/components/SoundToggle.tsx`,
  rendered from `src/app/(site)/layout.tsx`). Off by default; "Ambient sound on by default" in
  /admin → Settings turns it on for new visitors, but browsers only allow sound after a click or
  key press, so it starts at the visitor's first interaction. The visitor's own choice is
  remembered in their browser (localStorage `polaris-sound`).
- The sound is generated live in the browser (`src/effects/ambience.ts`, Web Audio), so there are no
  audio files and nothing to license: looping brown-noise wind with slow gusts, occasional soft
  bird phrases by day (thinning out at sunset), short cricket trills at night (secret page).
  Day/night follows the sky engine's `t`. Fades in and out; pauses while the tab is hidden.
- If the owner later records real ambience, it can replace the generated layers in `ambience.ts`.
- Dev only: the Next.js badge moved to top-left so it doesn't cover the pill.

### 10.11 Phase 5c as built: SEO + share pictures
- **Share pictures (Open Graph, 1200×630)** drawn with next/og (`src/lib/og.tsx`): the hill at a time
  of day — sky gradient from the palette, sun, rolling green hill — with the words on top.
  Home (`src/app/(site)/opengraph-image.tsx`): morning sky, name, headline. Each project
  (`src/app/(site)/work/[slug]/opengraph-image.tsx`): afternoon sky, "Project · year · role", title,
  summary, plus the cover when it is a remote JPG/PNG (Vercel Blob). Prerendered at build, rebuilt
  when content changes. Uses next/og's built-in font for now; the site's Instrument fonts need .ttf
  files in the repo (follow-up).
- **Metadata:** home title "Name · headline", description from the bio; project title/description
  without `*emphasis*` marks; canonical URLs; `og:site_name` (`SITE_NAME` in `src/lib/site-url.ts`),
  Twitter large-image cards. Home carries schema.org `Person` data (name, headline, socials).
  Share text lives in `copy.og`; `plain()` / `clip()` in `src/lib/text.ts`.
- **sitemap.xml** (`src/app/sitemap.ts`): home + published projects with their last update.
  **robots.txt** (`src/app/robots.ts`): blocks /admin, /login, /tokens. The secret page is
  deliberately not listed (that would reveal it); it has its own `noindex`.

### 10.12 Phase 5d as built: performance + mobile pass
- **Adaptive quality** (`src/engine/quality.ts` + `src/effects/AdaptiveQuality.tsx`): the world
  canvas measures real frame times in 2-second windows; below ~42 fps it steps down once per
  window — first pixel density to 1×, then half the grass blades. Never steps back up within a
  visit; ignores the first 3 s and hidden tabs; off in reduced motion (that canvas only draws on
  scroll anyway).
- **Grass budget:** 60k blades on desktop (≥1200 px), 28k tablet, 8k phone (as in 10.2).
- **Dev panel** shows live fps of the WebGL world and the quality level (q2 full … q0 lightest),
  so the owner can check on their own laptop and phone (`npm run dev`, open on the phone via the
  laptop's network address).
- **Reduced motion:** every effect already had a calm path; CSS animation/transition delays are now
  zeroed too, so the opening text no longer waits ~2 s to appear.
- **Mobile:** no horizontal overflow on home, project, night and 404 at 375 px. Tap targets raised
  to ≥44 px for the contact email (Thanks) and the project page footer links.
- Project title gets a soft blue text shadow so it stays readable where the afternoon sun sits
  behind it on narrow screens.
- Not measured here: real fps numbers (the in-app browser runs the page as a background tab, which
  throttles animation). To check on the real devices with the dev panel.

### 10.13 Phase 5e: launch preparation
- **Deploy guide for the owner:** `docs/deploy.md` (Bahasa Indonesia): secrets → GitHub (private repo)
  → Vercel project with the three login env vars → Neon Postgres from Vercel Storage (Production
  only) → `npm run db:migrate` once from the laptop → Vercel Blob → Redeploy → fill content in
  /admin → optional domain + `SITE_URL`. Includes a troubleshooting table and how later updates
  work. Account creation, passwords and secrets are done by the owner.
- **Upload fix for Vercel:** Vercel refuses request bodies over 4.5 MB, so /admin now shrinks big
  photos in the browser before sending (`src/lib/shrink-image.ts`: max 2560 px long side, WebP
  0.86, JPEG fallback). GIFs are sent as they are, max 4 MB. The server still checks every file.
- Production starts with an empty database: until About is saved the site shows the placeholder
  profile, and Work stays empty until projects are published. Preview deployments have no
  database and show the read-only seed.

### 10.14 Phase 6 decisions (approved by the owner 2026-11-27)
- **Ref 13 is now used**, for one job only: the liquid cursor on the About portrait and the night
  picture (cursor sends ripples through the pixel cells and drags them along; everything settles
  back). Motion only, in the site's own colours; its thermal colour palette is not used. It lives
  inside the existing dither moments, so dither still appears in max 3 places.
- **Project story as four fields:** `problem`, `contribution` (my role), `process`, `result`, each
  markdown, shown in that order with the gallery after Process. The old `story` field stays as
  optional "more chapters" after Result (and is still split at `## Heading`).
- **New project fields:** `client`, `timeline`, `team` (optional, shown with Year/Role/Tags);
  `previousSlugs` (old addresses redirect to the current one); `deletedAt` (Trash: deleted projects
  can be restored; emptying the Trash deletes for good, including the uploaded images).
- **No schema change needed:** alt text required on every image before publishing; edits from two
  tabs can't silently overwrite each other (checked against `updatedAt`); old failed-login records
  are cleaned up. No category field (tags cover it; no filter UI on the site).
- **Admin look:** the same sky + hill world behind /admin (lighter: fewer blades, slower, paused when
  the tab is hidden), panels and buttons as liquid glass with readable text and visible focus.
- **Draft preview:** `/preview/<id>`, owner-only, `noindex`.

### 10.15 Phase 6 as built
- **Migration** `drizzle/0002_project_story_trash.sql`: adds columns only (all with defaults or
  nullable).
- **Migrations run automatically on deploy:** `npm run build` first runs
  `scripts/migrate-on-deploy.mjs`, which applies pending migrations only on Vercel production builds
  (`VERCEL_ENV=production`, unpooled URL preferred). Local and Preview builds skip it. A failed
  migration fails the build, so the previous version stays live. `npm run db:migrate` stays
  available for manual use.
- **Project form** (`src/app/admin/projects/ProjectForm.tsx`): Basics (+ client, timeline, team),
  Cover, The story (four markdown parts + "more chapters"), Gallery (multi-upload, one by one, with
  progress and a message per failed file), Links & SEO. The zod schema runs in the browser and on the
  server; errors name the field in plain words and the page jumps to it. Publishing (form or the
  quick button in the list) needs a real cover, alt text on every image and a summary. Unsaved
  changes are guarded; Ctrl/⌘+S saves; a save never overwrites a newer version from another tab.
  Duplicate makes a draft copy. Covers and the portrait are always stored as JPEG/PNG so share
  pictures can draw them.
- **Preview:** `/preview/<id>` (`src/app/(site)/preview/[id]/page.tsx`), last saved version.
- **Trash:** `/admin/trash`. Restore = back as a draft. Delete for good also removes the uploaded
  images that nothing else uses (`deleteImages` in `src/lib/storage.ts`).
- **Backstage look:** `src/components/admin/BackstageWorld.tsx` (world in lite mode, world state
  `BACKSTAGE_WORLD`), glass styles under `.backstage` in `globals.css`.
- **Liquid cursor:** `src/effects/liquid.ts`, used by `DitherPortrait` with `liquid` (About portrait,
  night picture). Measured ~0.04 ms per simulation step; settles in ~4 s and stops drawing.
- Other fixes: résumé link in the Thanks card; Work shows a friendly card when nothing is featured;
  admin warns when more than 6 projects are featured; old failed-login records are cleaned up.

### 10.16 Opening + Contents changes (owner's decisions 2026-11-27)
- **Opening greeting set much larger** ("from <location>" in the serif italic).
- **Opening sky: cursor ripples only.** The sky stays clear and bends like water where it is touched
  (`src/effects/glsl/ripple.ts` in SkyDome, world channel `ripple`, 1 on the Opening and 0 from Hello).
  Reduced motion: off. *Updated 2026-11-28, see 10.17: only a held press touches the water.*
- A full crystal-glass sky (facets, waves, a shockwave from the sun) was built, seen live and
  **removed at the owner's request** ("jelek kacanya, bikin klear lagi"); only its cursor ripples were
  kept. Do not bring the glass back without asking.
- **Contents texts editable** from /admin → Settings (title, intro, one line per chapter); empty fields
  fall back to the defaults in `copy.ts`.

### 10.17 The "woah" pass (owner's decisions 2026-11-28)
The owner approved the whole recommendation list ("OKE TERAPKAN"). Built, one commit each:
- **Opening water is calm.** A cursor just passing leaves the sky still. Rings appear only while the
  button is held: holding charges the lens, dragging while holding leaves soft rings, and letting go
  splashes. Rings ease in and there are fewer, wider ones. A touch that turns into a scroll makes no
  splash.
- **Secret hint.** In the sky between 04 Work and 05 Thanks (t about 0.72–0.79), a hand-drawn note
  with an arrow follows the sun: "psst… press the sun 7×". It counts the clicks ("3 / 7"), and screen
  readers get the typing route instead. Only shown when the secret page is on (`SecretEgg.tsx`).
- **Spin the record = spin the time.** Dragging the Contents record with a mouse or pen turns the
  day forward or back (`worldStore.setScrub`, clamped to daylight so the night stays secret). The day
  eases back on release, and clicks on the rings still jump. Touch keeps normal scrolling.
- **Visitor stars.** The Thanks card has a "Leave a star ✦" button: the next click in the sky hangs
  a star there, and every star shines (warm pixel crosses) on the secret night page with a count.
  - Data: table `wish_stars` (migration 0004, RLS on), plus the `stars_enabled` setting.
  - Limits: one star per visitor per day, keyed by a hash of IP, day and a secret; no IP and no text
    is stored, and at most 2000 stars are kept.
  - Admin → Settings has an on/off toggle, the count, and "Clear all stars".
  - The public action is in `src/app/(site)/actions.ts`.
- **Card flies onto the cover.** Clicking a Work card lifts its picture above the closing cloud
  strips, and the picture lands on the project's cover as they open. It then fades into the dither
  assembly. The cloud-slice transition is kept, and only Work cards fly.
- **Wind from the cursor** (`engine/wind.ts`):
  - A fast mouse stroke over the hill becomes a gust that bends the grass and blows a few pixel
    motes off it (`Motes.tsx`).
  - The motes are the brief's "digital particles in the grass"; they are not a dither place.
  - Off on touch, with reduced motion, behind /admin, and on the Opening.
  - Clouds are not pushed, to keep the Opening calm.
- **Sound:** the ambient wind gets a louder, brighter rush while the page scrolls fast.
- **Small details** (`components/TabMood.tsx`):
  - The tab icon follows the time of day.
  - While the visitor is on another tab, its title says what the hill is doing; the real title
    comes back when they return.
  - A short hello appears in the browser console.
  - Card shadows already followed the sun (`--light-x/y`), so nothing was added there.
- **Phone tilt** (`engine/tilt.ts`): tilting the phone slides the camera a little, so the hill moves
  against the sky.
  - iPhone asks permission on the first tap.
  - Off with reduced motion.
- **Already present, so not rebuilt:** falling through the clouds (Opening → Hello), birds by day and
  crickets at night, and the lost-on-the-hill 404.
- **Not built:** real Jakarta weather (rain on the Opening). It is optional and waits for the
  owner's yes, because it is a new element and rain fights the sunny mood.

### 10.18 Craft pass + liquid glass material (owner's decisions 2026-12-15)
The owner asked for a craft pass (no new features or effects) with ONE exception: liquid glass
becomes the site's official material. Built on branch `craft-pass` (on top of the Glisse/lula
experiment branch, which it relies on for the bent edge of small pills).
- **Motion tokens.** Five durations (`--dur-press` 120ms, `--dur-quick` 220ms, `--dur-base` 450ms,
  `--dur-slow` 800ms, `--dur-scene` 1200ms) and three easings (`--ease-soft` arriving, `--ease-drift`
  travelling, `--ease-press` pressing). Same values in `src/lib/motion/tokens.ts`; GSAP uses them as
  the eases "soft" and "drift". A bare `transition` class uses the tokens. New motion must use them.
- **Glass is a material, not an effect.** One material in `globals.css`:
  - `.glass-thin` (chips, pills, small buttons), `.glass` (cards floating over sky/hill),
    `.glass-thick` (panels and forms in /admin and /login); `.glass-dark` for white text (tint from
    the grass colour), `.glass-night` (tint from the night sky).
  - Blur + saturate(1.8); tint = white mixed with the live `--sky-horizon`; a 1px rim brightest on
    the side facing the sun (`--rim-angle`, `--rim-strength` from the sky engine, dimmer at night);
    inner glow + the sun-following shadow; hover brightens, press scales to 0.97.
  - The bent edge (refraction) only on Chromium: Glisse on the small public pills (fine pointer only,
    never on phones) and the SVG filter on admin panels. Safari/Firefox get everything but the bend.
  - **Glass:** pills, the Opening clock, About text cards, the Thanks contact card, the project
    facts card, night and 404 pills, admin/login panels and bars.
  - **Solid:** project photos and covers, the project article, Work cards (a "photo print"), the dark
    portrait card, and anything sitting ON glass (chips, buttons: `btn-soft`). Never glass on glass.
  - Not glass (yet): the Contents record. It is large (backdrop blur over WebGL is costly) and its
    look is ref 1 line art.
- **Readability.** White text straight on the sky uses `sky-halo` (a soft shadow in the live zenith
  colour). The Contents meta row sits in the bright haze, so it is cobalt ink.
