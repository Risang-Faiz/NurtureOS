"use client";
/**
 * Grass push — lets a DOM element (a hovered project card) bend the WebGL
 * grass around it. The card registers itself on hover/focus; the Meadow reads
 * the element's on-screen box every frame (so it stays right while scrolling)
 * and eases the push strength in and out.
 */
let target: HTMLElement | null = null;

export const grassPush = {
  set(el: HTMLElement | null) {
    target = el;
  },
  clear(el: HTMLElement) {
    if (target === el) target = null;
  },
  get: () => target,
};
