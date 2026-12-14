"use client";
/**
 * next/image that fades in (--dur-slow) once its pixels have arrived, instead
 * of popping in over the empty frame on a slow connection. Same props as
 * next/image. If the picture is already cached, next/image reports the load
 * straight after hydration, so it simply appears.
 */
import Image, { type ImageProps } from "next/image";

export function FadeImage({ className = "", onLoad, alt, ...props }: ImageProps) {
  return (
    <Image
      {...props}
      alt={alt}
      onLoad={(e) => {
        e.currentTarget.dataset.loaded = "";
        onLoad?.(e);
      }}
      className={`opacity-0 data-loaded:opacity-100 ${className}`}
    />
  );
}
