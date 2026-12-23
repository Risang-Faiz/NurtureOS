/**
 * Switches for prototypes. `false` = the site looks and behaves exactly as it
 * did before the experiment. See docs/experiments-sundial.md.
 */
export const experiments = {
  /** The name stands in the meadow as giant letters whose shadow turns with the sun. */
  sundialName: true as boolean,
  /** The sun can be pulled along its arc; the page scrolls with it (mouse / pen). */
  sunDrag: true as boolean,
};
