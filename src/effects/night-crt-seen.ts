/**
 * Experiment nightCrt (docs/experiments.md): a one-line script for the root
 * layout's <head>. On a full page load it marks <html data-crt-seen> before the
 * first paint when the tube-TV switch-on already played in this tab, so CSS
 * hides it and a reload of the night page never flashes it. (Client-side page
 * changes don't need it: NightCrt itself decides there.)
 */
export const NIGHT_CRT_KEY = "polaris-night-crt";

export const NIGHT_CRT_SEEN_SCRIPT = `try{sessionStorage.getItem("${NIGHT_CRT_KEY}")==="1"&&(document.documentElement.dataset.crtSeen="")}catch(e){}`;
