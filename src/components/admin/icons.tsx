/** Minimal line icons for /admin (one consistent 1.6px stroke style). */
import type { SVGProps } from "react";

const base = (props: SVGProps<SVGSVGElement>) => ({
  viewBox: "0 0 20 20",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  width: 18,
  height: 18,
  ...props,
});

export const IconUp = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M10 15V5M5.5 9.5 10 5l4.5 4.5" />
  </svg>
);
export const IconDown = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M10 5v10M5.5 10.5 10 15l4.5-4.5" />
  </svg>
);
export const IconStar = ({ filled, ...p }: SVGProps<SVGSVGElement> & { filled?: boolean }) => (
  <svg {...base(p)}>
    <path
      d="M10 2.8 12.2 7.3l4.9.7-3.6 3.5.9 4.9L10 14.1l-4.4 2.3.9-4.9L2.9 8l4.9-.7Z"
      fill={filled ? "currentColor" : "none"}
    />
  </svg>
);
export const IconEye = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M1.8 10S4.7 4.5 10 4.5 18.2 10 18.2 10 15.3 15.5 10 15.5 1.8 10 1.8 10Z" />
    <circle cx="10" cy="10" r="2.5" />
  </svg>
);
export const IconEyeOff = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3 3l14 14M8.2 5a8.6 8.6 0 0 1 1.8-.2C15.3 4.8 18.2 10 18.2 10a14 14 0 0 1-2.4 3M12 12.2A2.5 2.5 0 0 1 7.8 8M5 6.3C2.9 7.8 1.8 10 1.8 10s2.9 5.5 8.2 5.5c1.5 0 2.8-.4 3.9-1" />
  </svg>
);
export const IconPlus = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M10 4v12M4 10h12" />
  </svg>
);
export const IconTrash = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3.5 5.5h13M8 5.5V3.8h4v1.7M5 5.5l.8 10.7h8.4L15 5.5" />
  </svg>
);
export const IconExternal = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M11 3.5h5.5V9M16.5 3.5 9 11M14 11.5v5H3.5V6h5" />
  </svg>
);
export const IconUpload = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M10 13V3.5M6 7.5l4-4 4 4M3.5 13v3.5h13V13" />
  </svg>
);
export const IconPencil = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M13.5 3.5l3 3L7 16H4v-3Z" />
  </svg>
);
