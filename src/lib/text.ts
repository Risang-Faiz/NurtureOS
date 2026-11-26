/** "Things I *made*" → "Things I made": drops the `*word*` emphasis marks for plain-text places (titles, share text). */
export const plain = (s: string) => s.replace(/\*([^*]+)\*/g, "$1");

/** Shortens text to `n` characters with an ellipsis. */
export const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
