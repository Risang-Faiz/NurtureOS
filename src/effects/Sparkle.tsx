/**
 * Sparkle — the small four-point ✦ star (ref 2), drawn as SVG so it is crisp at
 * any size. It twinkles with a CSS animation (scale + opacity) at its own pace;
 * reduced motion stops it (global rule in globals.css).
 */
import type { CSSProperties } from "react";

export function Sparkle({
  size = 14,
  delay = 0,
  className = "",
  style,
}: {
  size?: number;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 20 20"
      className={`sparkle ${className}`}
      style={{ animationDelay: `${delay}s`, ...style }}
    >
      <path
        d="M10 0 C10.6 6.2 13.8 9.4 20 10 C13.8 10.6 10.6 13.8 10 20 C9.4 13.8 6.2 10.6 0 10 C6.2 9.4 9.4 6.2 10 0 Z"
        fill="currentColor"
      />
    </svg>
  );
}
