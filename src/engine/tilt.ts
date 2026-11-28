"use client";
/**
 * Phone tilt — tilting the phone moves the hill a little against the sky
 * (parallax), read by CameraRig.
 *
 * How it works:
 * - Listens to `deviceorientation` (gamma = left/right, beta = forward/back)
 *   on touch screens only. The first reading becomes "level", so however the
 *   phone is held, that is the rest position.
 * - The tilt away from rest is clamped to ±20° and turned into -1…1; the
 *   camera eases towards it, so it never shakes.
 * - iPhone asks for permission first. The request is tied to the visitor's
 *   first tap anywhere (browsers only allow it after a gesture), so nothing
 *   pops up on arrival; if they say no, nothing happens.
 * - Off with reduced motion and on desktops.
 */

const tilt = { x: 0, y: 0 };
let users = 0;
let detach: (() => void) | null = null;

type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

function attach() {
  if (!window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return () => {};
  }
  let rest: { b: number; g: number } | null = null;
  const clamp = (v: number) => Math.max(-1, Math.min(1, v / 20));
  const onTilt = (e: DeviceOrientationEvent) => {
    if (e.beta === null || e.gamma === null) return;
    if (!rest) rest = { b: e.beta, g: e.gamma };
    tilt.x = clamp(e.gamma - rest.g);
    tilt.y = clamp(e.beta - rest.b);
  };
  const listen = () => window.addEventListener("deviceorientation", onTilt);
  const Ctor = (typeof DeviceOrientationEvent !== "undefined" ? DeviceOrientationEvent : undefined) as OrientationCtor | undefined;
  let onFirstTap: (() => void) | null = null;
  if (Ctor?.requestPermission) {
    onFirstTap = () => {
      Ctor.requestPermission?.()
        .then((r) => r === "granted" && listen())
        .catch(() => {});
    };
    window.addEventListener("touchend", onFirstTap, { once: true });
  } else if (Ctor) {
    listen();
  }
  return () => {
    window.removeEventListener("deviceorientation", onTilt);
    if (onFirstTap) window.removeEventListener("touchend", onFirstTap);
    tilt.x = tilt.y = 0;
  };
}

export const phoneTilt = {
  /** Start listening (ref-counted); returns the stop function. */
  start() {
    if (users++ === 0) detach = attach();
    return () => {
      if (--users === 0) {
        detach?.();
        detach = null;
      }
    };
  },
  /** -1…1 each: x = tilted right, y = tilted forward (away from you). */
  get: (): Readonly<{ x: number; y: number }> => tilt,
};
