/**
 * Emphasis — renders text where *one word* (between asterisks) is set in the
 * serif italic (ref 12: grotesk headline with one serif-italic word).
 * Lets the owner pick the emphasised word from /admin by typing *word*.
 */
import { Fragment } from "react";

export function Emphasis({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("*") && part.endsWith("*") ? (
          <span key={i} className="serif-accent">
            {part.slice(1, -1)}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** Plain-text version (for aria-labels, meta tags). */
export const stripEmphasis = (text: string) => text.replace(/\*([^*]+)\*/g, "$1");
