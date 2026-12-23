# Polaris — working rules

Personal portfolio site. Full brief: **docs/brief.md** (single source of truth; it replaces any older
brief, prd.md, design-brief.md or start prompt). If this file and the brief disagree, the brief wins.

## How we work
- Talk to the owner in **Bahasa Indonesia**, plain words, no unexplained jargon.
- Small, inspectable steps. Never wholesale rewrites. Commit each working step; stop for the owner's review after each phase.
- Plan → wait for OK → build → self-check (typecheck, lint, build) → report what changed and where to look.
- Don't start a dev server or browser test without asking first.
- Be honest: flag risks, heavy effects and conflicts instead of silently complying.
- Current phase: **Phase 6 + the "woah" pass built (brief 10.14–10.17). Production migrations now run automatically on Vercel deploys (scripts/migrate-on-deploy.mjs). Next: owner pushes, then real content.**
- ZettBOT.md (workflow plugin switch) is present: its plan → approval → execute flow applies, but
  docs/brief.md replaces its prd.md, and its Google Apps Script / Sheets rules do not apply here.

## Hard rules
- `Design References/` is read-only. Never edit, move or delete anything in it.
- Never use the album name, song titles, lyrics, artist name, or album artwork. Mood only.
  The package / project name is `polaris`.
- Only references 1, 2, 3/5, 10, 12, 13, 14 are used, each for its one job (see brief). Refs 4, 6, 7, 8, 9, 11, 15 are not used.
- Ref 13 (owner's decision, 2026-11-27) is used for ONE job only: the liquid cursor ripple, on the About portrait,
  the night page picture and the Opening sky (clear sky; ripples only while the button is held). Motion only, in
  the site's own colours (not its thermal palette).
- Dither/pixel-assembly (ref 12) appears in at most 3 places: portrait, project covers, secret page.
- No hard-coded content in components. Everything reads from the content layer (`src/content/`), which
  starts with clearly fake seed data and later switches to the database without touching components.
- Secrets only in environment variables. Every `/admin` page and every write action checks the session on the server.
- No Google Apps Script / Google Sheets.

## Stack
- Next.js (App Router) + TypeScript (strict) + Tailwind CSS, deployed on Vercel.
- Motion: GSAP + ScrollTrigger, Lenis smooth scroll (native scroll on touch devices).
- Graphics: React Three Fiber + custom GLSL shaders. **One** shared, fixed WebGL canvas for the world
  (sky, sun, clouds, hill, grass); small extra canvases only for dither moments, lazy-loaded and paused offscreen.
- Data: Postgres + Drizzle. Local = PGlite in `.data/` (auto-migrated + seeded); production =
  `DATABASE_URL` (Supabase/Neon). Images: Vercel Blob in production, `.data/uploads` locally.
- Auth: single owner, own JWT cookie (`src/lib/auth/`). Every admin page/action calls the DAL
  (`requireOwner` / `assertOwner`); the Proxy is only the first gate. Env names in `.env.example`.
- Public content functions in `src/content/index.ts` are `use cache` + tag `content`;
  admin actions call `updateTag("content")`.

## Structure (planned)
```
src/
  app/            routes: / , /work/[slug], secret route, /login, /admin, /tokens (dev preview)
  components/     UI pieces (cards, record index, nav, scribbles)
  effects/        one effect per file, each with a short header comment explaining how it works
  engine/         time-of-day "sky engine": one value 0..1 driven by scroll -> shaders + CSS variables
  content/        typed content layer: types, seed data, repository functions
  lib/            helpers (motion setup, reduced-motion, db, auth)
  styles/         design tokens
```

## Quality bar
- 60fps on a mid-range laptop. Pause offscreen canvases. Lazy-load heavy scenes.
- First paint never waits for JavaScript or WebGL: it is a wall of CSS clouds (`data-arriving`). The site
  behind it opens once it is truly ready, after 1 s at the least and 5 s at the most (brief 10.19). If WebGL
  is later than that, the CSS gradient sky shows and WebGL fades in over it.
- `prefers-reduced-motion` → calm static version (no grass sim, no particles, instant transitions).
- Desktop first; phones get lighter effects but must still feel good.
- Readable contrast over the sky, visible keyboard focus, alt text on every image, SEO + OG image per page.

## Commands
- `npm run dev`: dev server on http://localhost:3000 (dev-only extras: /tokens page + sky time slider)
- `npm run build`: production build (must pass before every commit)
- `npm run lint`: ESLint. `npx tsc --noEmit` works after a build/dev run (route types are generated).
- `npm run hash-password` / `npm run gen-secret`: values for OWNER_PASSWORD_HASH / SESSION_SECRET.
- `npm run db:generate` after schema changes (commit the new drizzle/ files). Production applies them
  automatically on the next Vercel production build; `npm run db:migrate` is the manual fallback.
- Local dev login: see the comment at the top of `.env.local` (gitignored, test-only values).

## Next.js 16 notes
- Read `node_modules/next/dist/docs/` before using an API (see AGENTS.md); this version has breaking changes.
- `cacheComponents` + `partialPrefetching` are on. Content functions get `'use cache'` + `cacheTag` in Phase 4.
- Hidden routes stay mounted inside `<Activity>` (effects clean up, DOM may remain), so the sky engine
  registers sections from effects, never from DOM queries.
