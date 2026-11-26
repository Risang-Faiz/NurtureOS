/**
 * Share pictures (Open Graph, 1200×630) drawn with next/og: the hill at a
 * given time of day. Sky gradient from the sky palette, the sun, a rolling
 * green hill, then the words. Used by app/(site)/opengraph-image.tsx (home)
 * and app/(site)/work/[slug]/opengraph-image.tsx (each project).
 *
 * Fonts: next/og's built-in sans for now (the site's Instrument fonts would
 * need .ttf files in the repo). `*word*` emphasis marks are stripped.
 */
import { ImageResponse } from "next/og";
import { SKY_KEYFRAMES } from "@/engine/palette";
import { clip, plain } from "@/lib/text";

export { plain };

export const OG_SIZE = { width: 1200, height: 630 };

/** Remote JPG/PNG covers (Vercel Blob) can be drawn; local placeholders can't be fetched at build. */
export function drawableCover(url: string) {
  return /^https:\/\//.test(url) && /\.(jpe?g|png)(\?|$)/i.test(url) ? url : null;
}

type Props = {
  /** Which sky keyframe to paint (index into SKY_KEYFRAMES). */
  sky: number;
  meta: string;
  title: string;
  lead?: string;
  footer: string;
  cover?: string | null;
};

export function hillCard({ sky, meta, title, lead, footer, cover }: Props) {
  const k = SKY_KEYFRAMES[Math.min(Math.max(sky, 0), SKY_KEYFRAMES.length - 1)];
  const big = cover ? 72 : 96;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: `linear-gradient(180deg, ${k.zenith} 0%, ${k.mid} 58%, ${k.horizon} 100%)`,
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        {/* sun */}
        <div
          style={{
            position: "absolute",
            right: 150,
            top: 120,
            width: 70,
            height: 70,
            borderRadius: 70,
            background: k.sun,
            boxShadow: `0 0 90px 40px ${k.sun}66`,
          }}
        />
        {/* hill */}
        <div
          style={{
            position: "absolute",
            left: -200,
            right: -200,
            bottom: -620,
            height: 760,
            borderRadius: "50%",
            background: `linear-gradient(180deg, ${k.grass} 0%, #2f5a26 60%)`,
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-start", padding: "72px 80px", flex: 1 }}>
          <div style={{ fontSize: 22, letterSpacing: 6, textTransform: "uppercase", opacity: 0.85 }}>{meta}</div>
          <div
            style={{
              marginTop: 28,
              fontSize: big,
              lineHeight: 0.95,
              fontWeight: 700,
              letterSpacing: -3,
              maxWidth: cover ? 620 : 1000,
              textShadow: "0 2px 30px rgba(10,42,143,0.35)",
            }}
          >
            {clip(plain(title), 60)}
          </div>
          {lead && (
            <div style={{ marginTop: 26, fontSize: 30, lineHeight: 1.25, maxWidth: cover ? 600 : 860, opacity: 0.95 }}>
              {clip(plain(lead), 120)}
            </div>
          )}
          <div style={{ position: "absolute", left: 80, bottom: 52, fontSize: 24, fontWeight: 600, display: "flex" }}>{footer}</div>
        </div>

        {cover && (
          // eslint-disable-next-line @next/next/no-img-element -- next/og draws plain <img>
          <img
            src={cover}
            alt=""
            width={420}
            height={420}
            style={{
              position: "absolute",
              right: 80,
              top: 105,
              width: 420,
              height: 420,
              objectFit: "cover",
              borderRadius: 36,
              border: "10px solid #fbf9f4",
            }}
          />
        )}
      </div>
    ),
    OG_SIZE,
  );
}
