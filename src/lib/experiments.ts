/**
 * Experiment switches (branch try/glisse-lula, see docs/experiments.md).
 *
 * Each experiment reads its own switch. `false` = the site looks and behaves
 * exactly as before the experiment: the old code path is kept, not deleted.
 * To drop one experiment for good, `git revert` its `exp(...)` commit.
 */
export const experiments: Record<
  | "glassAdmin"
  | "glassPills"
  | "signalGlitch"
  | "contentsPeek"
  | "nightCrt"
  | "nightGrid"
  | "recordMusic"
  | "recordMusicSparkle",
  boolean
> = {
  /** A1: /admin top bar + its buttons are Glisse liquid glass. */
  glassAdmin: true,
  /** A2: the small public pills (Say hi, Sound, Back) are Glisse liquid glass. */
  glassPills: true,
  /** B1: a short "signal shake" (RGB split + scanlines) on very fast scroll and as the clouds close. */
  signalGlitch: true,
  /** B2: hovering / focusing a Contents chapter lets the sky peek at that chapter's hour. */
  contentsPeek: true,
  /** B3: the night page switches on like an old tube TV (once per visit). */
  nightCrt: true,
  /** B4: a faint wireframe grid on the night hill. */
  nightGrid: true,
  /** Music (branch try/record-music): the Contents record plays music (files in public/music). */
  recordMusic: true,
  /** Music, optional: little ✦ fly off the record on the beat. */
  recordMusicSparkle: false,
};
