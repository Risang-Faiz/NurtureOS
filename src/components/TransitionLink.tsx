"use client";
/**
 * A Next <Link> that travels through the cloud-slice transition.
 * Still a real link: prefetching, middle-click, Ctrl/⌘-click and "open in new
 * tab" behave as usual; only a plain left click goes through the clouds.
 */
import Link from "next/link";
import type { ComponentProps } from "react";
import { usePageTransition } from "@/effects/CloudSliceTransition";

type Props = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  /** Shown on the cloud while travelling, e.g. the project's name. */
  transitionLabel?: string;
  /** Selector (inside the link) of a picture that flies to the next page's [data-flight-target]. */
  flyFrom?: string;
};

export function TransitionLink({ href, transitionLabel, flyFrom, onClick, ...rest }: Props) {
  const { go } = usePageTransition();
  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (rest.target && rest.target !== "_self") return;
        e.preventDefault();
        go(href, transitionLabel, flyFrom ? e.currentTarget.querySelector<HTMLElement>(flyFrom) : null);
      }}
    />
  );
}
